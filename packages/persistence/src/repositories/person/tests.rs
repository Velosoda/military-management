use super::*;
use crate::{campaign::CampaignRecord, country::CountryRecord, test_support::TestDatabase};
pub(super) fn setup() -> TestDatabase {
    let fixture = TestDatabase::new().unwrap();
    fixture
        .database()
        .transaction(|tx| {
            tx.insert_campaign(&CampaignRecord {
                id: "campaign".into(),
                name: "Test".into(),
                seed: 1,
                game_time_minutes: 18408960,
                schema_version: crate::migrations::latest_version(),
                simulation_version: "simulation-v1".into(),
                status: "active".into(),
            })?;
            for id in ["serving", "citizenship"] {
                tx.insert_country(&CountryRecord {
                    id: id.into(),
                    campaign_id: "campaign".into(),
                    name: id.into(),
                    controller: "ai".into(),
                    government_id: None,
                    procurement_balance_minor: 0,
                })?;
            }
            Ok(())
        })
        .unwrap();
    fixture
}
pub(super) fn person() -> PersonRecord {
    PersonRecord {
        id: "person".into(),
        campaign_id: "campaign".into(),
        citizenship_country_id: "citizenship".into(),
        name: "Alex".into(),
        birth_day: 5000,
        health_status: "recovering".into(),
        military_service: Some(MilitaryServiceRecord {
            country_id: "serving".into(),
            rank_id: "recruit".into(),
            career_track: "officer".into(),
            training_stage: "recruit".into(),
            joined_at: 18408960,
            separation_reason: None,
        }),
        wound_severity: Some("major".into()),
        marksmanship: 4,
        fieldcraft: 3,
        fitness: 20,
        discipline: 2,
        technical: 0,
        leadership: 10,
        experience: 0,
        created_at: 18408960,
        updated_at: 18408960,
        death_at: None,
    }
}
#[test]
fn person_survives_reopen_with_distinct_citizenship_and_training_state() {
    let fixture = setup();
    let expected = person();
    fixture
        .database()
        .transaction(|tx| tx.insert_person(&expected))
        .unwrap();
    let reopened = Database::open_read_only(fixture.path()).unwrap();
    assert_eq!(
        reopened.person("campaign", "person").unwrap(),
        Some(expected)
    );
    assert_eq!(reopened.person("other", "person").unwrap(), None);
    drop(reopened);
    fixture.close().unwrap();
}
#[test]
fn constraints_reject_invalid_people_and_roll_back_the_entire_transaction() {
    let fixture = setup();
    let db = fixture.database();
    for mutation in [
        "UPDATE person SET fitness = 101",
        "UPDATE person SET discipline = -1",
        "UPDATE person SET leadership = 1.5",
        "UPDATE person SET experience = -1",
        "UPDATE military_service SET career_track = 'civilian'",
        "UPDATE person SET health_status = 'invalid'",
        "UPDATE military_service SET training_stage = 'invalid'",
        "UPDATE person SET wound_severity = NULL",
        "UPDATE person SET health_status = 'healthy'",
        "UPDATE person SET wound_severity = 'invalid'",
        "UPDATE military_service SET country_id = 'missing'",
        "UPDATE person SET citizenship_country_id = 'missing'",
        "UPDATE person SET updated_at = 0",
        "UPDATE person SET id = 'changed'",
        "UPDATE person SET birth_day = 6000",
        "DELETE FROM person",
    ] {
        let result: PersistenceResult<()> = db.transaction(|tx| {
            tx.insert_person(&person())?;
            tx.connection().execute_batch(mutation)?;
            Ok(())
        });
        assert!(result.is_err(), "{mutation}");
        assert!(db.person("campaign", "person").unwrap().is_none());
    }
    for change in [0, 1, 2] {
        let mut invalid = person();
        match change {
            0 => invalid.birth_day = 99999999,
            1 => invalid.campaign_id = "wrong".into(),
            _ => invalid.name = "\t".into(),
        }
        assert!(db.transaction(|tx| tx.insert_person(&invalid)).is_err());
    }
    fixture.close().unwrap();
}
#[test]
fn retired_discharged_and_killed_people_remain_readable_without_active_wounds() {
    let fixture = setup();
    for status in ["available", "retired", "discharged", "killed"] {
        let mut record = person();
        record.id = status.into();
        record.health_status = if status == "killed" {
            "dead"
        } else {
            "healthy"
        }
        .into();
        record.military_service.as_mut().unwrap().separation_reason =
            matches!(status, "retired" | "discharged").then(|| status.into());
        record.wound_severity = None;
        record.military_service.as_mut().unwrap().training_stage = "qualified".into();
        fixture
            .database()
            .transaction(|tx| tx.insert_person(&record))
            .unwrap();
        assert_eq!(
            fixture.database().person("campaign", status).unwrap(),
            Some(record)
        );
    }
    fixture.close().unwrap();
}

#[test]
fn recorded_death_survives_reopen_and_rejects_inconsistent_dates() {
    let fixture = setup();
    let mut expected = person();
    expected.health_status = "dead".into();
    expected.wound_severity = None;
    expected.death_at = Some(expected.military_service.as_ref().unwrap().joined_at);
    fixture
        .database()
        .transaction(|tx| tx.insert_person(&expected))
        .unwrap();
    let reopened = Database::open_read_only(fixture.path()).unwrap();
    assert_eq!(
        reopened.person("campaign", "person").unwrap(),
        Some(expected)
    );
    drop(reopened);
    for mutation in [
        "UPDATE person SET death_at = (SELECT joined_at FROM military_service WHERE person_id = person.id) - 1",
        "UPDATE person SET death_at = updated_at + 1",
        "UPDATE person SET death_at = 1.5",
        "UPDATE person SET health_status = 'healthy'",
    ] {
        assert!(fixture
            .database()
            .transaction(|tx| {
                tx.connection().execute_batch(mutation)?;
                Ok(())
            })
            .is_err());
    }
    fixture.close().unwrap();
}

#[test]
fn civilian_identity_round_trips_without_service_and_can_later_enter_service() {
    let fixture = setup();
    let mut civilian = person();
    civilian.military_service = None;
    fixture
        .database()
        .transaction(|tx| tx.insert_person(&civilian))
        .unwrap();
    let reopened = Database::open_read_only(fixture.path()).unwrap();
    assert_eq!(
        reopened.person("campaign", "person").unwrap(),
        Some(civilian.clone())
    );
    drop(reopened);
    fixture.database().transaction(|tx| {
        tx.connection().execute_batch("UPDATE person SET updated_at = updated_at + 1440;
            INSERT INTO military_service VALUES ('person', 'campaign', 'serving', 'recruit', 'officer', 'recruit', 18410400, NULL);")?;
        Ok(())
    }).unwrap();
    let enlisted = fixture
        .database()
        .person("campaign", "person")
        .unwrap()
        .unwrap();
    assert_eq!(enlisted.birth_day, civilian.birth_day);
    assert_eq!(enlisted.fitness, civilian.fitness);
    assert_eq!(enlisted.created_at, civilian.created_at);
    assert_eq!(enlisted.military_service.unwrap().joined_at, 18410400);
    fixture.close().unwrap();
}
#[test]
fn failed_service_insert_does_not_leave_half_a_person_when_error_is_caught() {
    let fixture = setup();
    let mut invalid = person();
    invalid.military_service.as_mut().unwrap().country_id = "missing".into();
    fixture
        .database()
        .transaction(|tx| {
            assert!(tx.insert_person(&invalid).is_err());
            let mut good = person();
            good.id = "kept".into();
            tx.insert_person(&good)
        })
        .unwrap();
    assert!(fixture
        .database()
        .person("campaign", "person")
        .unwrap()
        .is_none());
    assert!(fixture
        .database()
        .person("campaign", "kept")
        .unwrap()
        .is_some());
    fixture.close().unwrap();
}
#[test]
fn retained_service_protects_identity_campaign_and_life_dates() {
    let fixture = setup();
    fixture
        .database()
        .transaction(|tx| tx.insert_person(&person()))
        .unwrap();
    for sql in [
        "DELETE FROM military_service",
        "UPDATE military_service SET person_id = 'missing'",
        "UPDATE military_service SET campaign_id = 'other'",
        "UPDATE military_service SET joined_at = 0",
        "UPDATE military_service SET joined_at = 18408961",
        "UPDATE military_service SET separation_reason = 'invalid'",
    ] {
        assert!(
            fixture
                .database()
                .transaction(|tx| {
                    tx.connection().execute_batch(sql)?;
                    Ok(())
                })
                .is_err(),
            "{sql}"
        );
    }
    fixture
        .database()
        .transaction(|tx| {
            tx.connection().execute_batch(
                "UPDATE military_service SET separation_reason = 'retired';
            UPDATE person SET health_status = 'wounded';",
            )?;
            Ok(())
        })
        .unwrap();
    let former = fixture
        .database()
        .person("campaign", "person")
        .unwrap()
        .unwrap();
    assert_eq!(former.health_status, "wounded");
    assert_eq!(
        former
            .military_service
            .unwrap()
            .separation_reason
            .as_deref(),
        Some("retired")
    );
    fixture.close().unwrap();
}
