use super::*;
use crate::{
    campaign::CampaignRecord,
    country::CountryRecord,
    person::{MilitaryServiceRecord, PersonRecord},
    test_support::TestDatabase,
};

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
            for id in ["home", "other"] {
                tx.insert_country(&CountryRecord {
                    id: id.into(),
                    campaign_id: "campaign".into(),
                    name: id.into(),
                    controller: "ai".into(),
                    government_id: None,
                    procurement_balance_minor: 0,
                })?;
            }
            tx.insert_person(&leader())
        })
        .unwrap();
    fixture
}

fn leader() -> PersonRecord {
    PersonRecord {
        id: "leader".into(),
        campaign_id: "campaign".into(),
        citizenship_country_id: "other".into(),
        name: "Alex".into(),
        birth_day: 5000,
        health_status: "healthy".into(),
        wound_severity: None,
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
        military_service: Some(MilitaryServiceRecord {
            country_id: "home".into(),
            rank_id: "sergeant".into(),
            career_track: "enlisted".into(),
            training_stage: "qualified".into(),
            joined_at: 18408960,
            separation_reason: None,
        }),
    }
}

pub(super) fn formation(id: &str, kind: &str, parent: Option<&str>) -> FormationRecord {
    FormationRecord {
        id: id.into(),
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        name: id.into(),
        kind: FormationKind::try_from(kind).unwrap(),
        purpose: "operational".into(),
        parent_id: parent.map(str::to_owned),
        leader_id: None,
        location_cell_id: None,
        target_personnel: (kind == "squad").then_some(9),
        target_children: match kind {
            "squad" => 0,
            "platoon" => 4,
            _ => 3,
        },
    }
}

#[test]
fn empty_hierarchies_and_leaders_survive_reopen_with_stable_scoped_reads() {
    let fixture = setup();
    let db = fixture.database();
    let mut expected = Vec::new();
    for purpose in ["training", "operational"] {
        let mut parent = None;
        for kind in ["battalion", "company", "platoon", "squad"] {
            let id = format!("{purpose}-{kind}");
            let mut item = formation(&id, kind, parent.as_deref());
            item.purpose = purpose.into();
            if kind == "squad" && purpose == "operational" {
                item.leader_id = Some("leader".into());
            }
            parent = Some(id);
            expected.push(item);
        }
    }
    db.transaction(|tx| {
        for item in &expected {
            tx.insert_formation(item)?;
        }
        assert_eq!(tx.formations("campaign", "home")?.len(), 8);
        assert_eq!(
            tx.formation("campaign", "operational-squad")?,
            expected.last().cloned()
        );
        Ok(())
    })
    .unwrap();
    let reopened = Database::open_read_only(fixture.path()).unwrap();
    expected.sort_by(|a, b| a.id.cmp(&b.id));
    assert_eq!(reopened.formations("campaign", "home").unwrap(), expected);
    assert!(reopened.formations("campaign", "other").unwrap().is_empty());
    assert!(reopened.formations("foreign", "home").unwrap().is_empty());
    assert!(reopened
        .formation("foreign", "operational-squad")
        .unwrap()
        .is_none());
    for item in expected {
        assert_eq!(
            reopened.formation("campaign", &item.id).unwrap(),
            Some(item)
        );
    }
    drop(reopened);
    fixture.close().unwrap();
}

#[test]
fn only_adjacent_levels_link_and_every_level_can_stand_alone() {
    let fixture = setup();
    let db = fixture.database();
    let kinds = ["squad", "platoon", "company", "battalion"];
    for (index, kind) in kinds.iter().enumerate() {
        db.transaction(|tx| tx.insert_formation(&formation(kind, kind, None)))
            .unwrap();
        for (parent_index, parent_kind) in kinds.iter().enumerate() {
            let parent_id = format!("parent-{kind}-{parent_kind}");
            let child_id = format!("child-{kind}-{parent_kind}");
            let result = db.transaction(|tx| {
                tx.insert_formation(&formation(&parent_id, parent_kind, None))?;
                tx.insert_formation(&formation(&child_id, kind, Some(&parent_id)))
            });
            assert_eq!(result.is_ok(), parent_index == index + 1);
            assert_eq!(
                db.formation("campaign", &parent_id).unwrap().is_some(),
                result.is_ok(),
                "failed child must roll back parent"
            );
        }
    }
    fixture.close().unwrap();
}

#[test]
fn invalid_formation_fields_scope_and_references_are_rejected() {
    let fixture = setup();
    let db = fixture.database();
    db.transaction(|tx| tx.insert_formation(&formation("parent", "platoon", None)))
        .unwrap();
    let base = formation("squad", "squad", Some("parent"));
    let mut invalid = Vec::new();
    for (field, value) in [
        ("id", ""),
        ("name", " \t"),
        ("name", "a\0b"),
        ("purpose", "training"),
        ("purpose", "mixed"),
        ("country", "other"),
        ("country", "missing"),
        ("campaign", "foreign"),
        ("parent", "missing"),
        ("parent", "squad"),
        ("leader", "missing"),
        ("location", "cell"),
    ] {
        let mut item = base.clone();
        match field {
            "id" => item.id = value.into(),
            "name" => item.name = value.into(),
            "purpose" => item.purpose = value.into(),
            "country" => item.country_id = value.into(),
            "campaign" => item.campaign_id = value.into(),
            "parent" => item.parent_id = Some(value.into()),
            "leader" => item.leader_id = Some(value.into()),
            "location" => item.location_cell_id = Some(value.into()),
            _ => unreachable!(),
        }
        invalid.push(item);
    }
    let mut child_target = base.clone();
    child_target.target_children = 1;
    child_target.kind = FormationKind::Team;
    invalid.push(child_target);
    for item in invalid {
        assert!(
            db.transaction(|tx| tx.insert_formation(&item)).is_err(),
            "{item:?}"
        );
    }
    db.transaction(|tx| tx.insert_formation(&base)).unwrap();
    assert!(db.transaction(|tx| tx.insert_formation(&base)).is_err());
    assert_eq!(db.formations("campaign", "home").unwrap().len(), 2);
    fixture.close().unwrap();
}

#[test]
fn direct_sql_cannot_break_hierarchy_or_rewrite_identity_and_targets_are_not_capacity() {
    let fixture = setup();
    let db = fixture.database();
    db.transaction(|tx| {
        let mut parent = formation("parent", "platoon", None);
        parent.target_children = 0;
        tx.insert_formation(&parent)?;
        tx.insert_formation(&formation("squad", "squad", Some("parent")))
    })
    .unwrap();
    for sql in [
        "UPDATE formation SET kind = 'brigade' WHERE id = 'parent'",
        "UPDATE formation SET kind = 'company' WHERE id = 'parent'",
        "UPDATE formation SET purpose = 'training' WHERE id = 'parent'",
        "UPDATE formation SET parent_id = 'squad' WHERE id = 'parent'",
        "UPDATE formation SET parent_id = 'missing' WHERE id = 'squad'",
        "UPDATE formation SET country_id = 'other' WHERE id = 'parent'",
        "UPDATE formation SET id = 'new' WHERE id = 'parent'",
        "UPDATE formation SET campaign_id = 'foreign' WHERE id = 'parent'",
        "UPDATE formation SET target_personnel = -1",
        "UPDATE formation SET target_personnel = 4294967296",
        "UPDATE formation SET target_children = 1.5",
        "UPDATE formation SET location_cell_id = 'missing'",
        "DELETE FROM formation WHERE id = 'parent'",
    ] {
        assert!(
            db.transaction(|tx| {
                tx.connection().execute_batch(sql)?;
                Ok(())
            })
            .is_err(),
            "{sql}"
        );
    }
    assert_eq!(
        db.formation("campaign", "parent").unwrap().unwrap().kind,
        FormationKind::Platoon
    );
    fixture.close().unwrap();
}

#[test]
fn leaders_must_remain_available_and_serve_the_formations_country() {
    let fixture = setup();
    let db = fixture.database();
    let mut squad = formation("squad", "squad", None);
    squad.leader_id = Some("leader".into());
    for mutation in [
        "UPDATE person SET health_status = 'unknown' WHERE id = 'leader'",
        "UPDATE person SET health_status = 'dead' WHERE id = 'leader'",
        "UPDATE person SET health_status = 'recovering', wound_severity = 'minor' WHERE id = 'leader'",
        "UPDATE military_service SET separation_reason = 'retired' WHERE person_id = 'leader'",
        "UPDATE military_service SET country_id = 'other' WHERE person_id = 'leader'"
    ] {
        // Initial reference rejects unavailable personnel and rolls back the earlier mutation.
        assert!(db.transaction(|tx| { tx.connection().execute_batch(mutation)?; tx.insert_formation(&squad) }).is_err());
    }
    db.transaction(|tx| tx.insert_formation(&squad)).unwrap();
    for mutation in [
        "UPDATE person SET health_status = 'unknown' WHERE id = 'leader'",
        "UPDATE military_service SET separation_reason = 'discharged' WHERE person_id = 'leader'",
        "UPDATE military_service SET country_id = 'other' WHERE person_id = 'leader'",
        "UPDATE formation SET leader_id = 'missing' WHERE id = 'squad'",
    ] {
        assert!(db
            .transaction(|tx| {
                tx.connection().execute_batch(mutation)?;
                Ok(())
            })
            .is_err());
    }
    db.transaction(|tx| {
        tx.connection().execute_batch("UPDATE formation SET leader_id = NULL WHERE id = 'squad'; UPDATE military_service SET separation_reason = 'retired' WHERE person_id = 'leader'")?;
        Ok(())
    }).unwrap();
    assert!(db
        .formation("campaign", "squad")
        .unwrap()
        .unwrap()
        .leader_id
        .is_none());
    fixture.close().unwrap();
}
