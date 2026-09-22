use super::*;
use crate::{campaign_files, military, Database};

fn campaign(id: &str) -> CampaignRecord {
    CampaignRecord {
        id: id.into(),
        name: "Starting army".into(),
        seed: 42,
        game_time_minutes: 18408960,
        schema_version: campaign_save::schema_version(),
        simulation_version: "simulation-v1".into(),
        status: "active".into(),
    }
}

#[test]
fn new_campaign_fills_compatible_positions_and_load_preserves_later_changes() {
    let dir = tempfile::tempdir().unwrap();
    let metadata = campaign("first");
    let file = "campaign-first.sqlite";
    assert_eq!(create(dir.path(), file, &metadata).unwrap(), metadata);
    let organization = military::read(dir.path(), file, "first", "simulation-v1").unwrap();
    assert_eq!(organization.people.len(), 109);
    assert_eq!(
        organization
            .people
            .iter()
            .filter(|p| p.formation_id.is_none())
            .count(),
        20
    );
    assert!(organization
        .people
        .iter()
        .filter(|p| p.career == "officer")
        .all(|p| p.formation_id.is_none()));
    assert_eq!(
        organization
            .formations
            .iter()
            .find(|f| f.id == "fixture-battalion")
            .unwrap()
            .assigned,
        80
    );
    assert!(organization
        .formations
        .iter()
        .all(|f| f.leader_id.is_none()));
    let db = Database::open(&dir.path().join(file)).unwrap();
    for person in &organization.people {
        if person.id.starts_with("person-") {
            assert_eq!(
                db.earned_certificates("first", &person.id).unwrap().len(),
                1
            );
        }
    }
    assert_eq!(
        db.assignment_history("first", "person-000", 0, 10)
            .unwrap()
            .len(),
        1
    );
    let billet = db.person_assignment("first", "person-000").unwrap();
    db.transaction(|tx| {
        tx.assign_person(
            &AssignPerson {
                campaign_id: "first".into(),
                country_id: "home".into(),
                person_id: "person-000".into(),
                expected_billet_id: billet,
                billet_id: None,
                reason: "Release for reassignment".into(),
            },
            &tx.certificate_qualifications(),
        )
    })
    .unwrap();
    drop(db);
    let before = std::fs::read(dir.path().join(file)).unwrap();
    assert_eq!(
        campaign_files::load(dir.path(), file, "simulation-v1").unwrap(),
        metadata
    );
    let reopened = Database::open_read_only(&dir.path().join(file)).unwrap();
    assert_eq!(
        reopened.person_assignment("first", "person-000").unwrap(),
        None
    );
    assert_eq!(
        reopened
            .assignment_history("first", "person-000", 0, 10)
            .unwrap()
            .len(),
        2
    );
    assert!(create(dir.path(), file, &campaign("replacement")).is_err());
    assert_eq!(std::fs::read(dir.path().join(file)).unwrap(), before);
}

#[test]
fn starting_roster_is_repeatable_scoped_and_uses_the_campaign_calendar() {
    let dir = tempfile::tempdir().unwrap();
    let first = campaign("first");
    let second = CampaignRecord {
        game_time_minutes: first.game_time_minutes - 1440 * 365,
        ..campaign("second")
    };
    create(dir.path(), "campaign-first.sqlite", &first).unwrap();
    create(dir.path(), "campaign-second.sqlite", &second).unwrap();
    let a = military::read(
        dir.path(),
        "campaign-first.sqlite",
        "first",
        "simulation-v1",
    )
    .unwrap();
    let b = military::read(
        dir.path(),
        "campaign-second.sqlite",
        "second",
        "simulation-v1",
    )
    .unwrap();
    assert_eq!(
        serde_json::to_value(a).unwrap(),
        serde_json::to_value(b).unwrap()
    );
    let db = Database::open_read_only(&dir.path().join("campaign-second.sqlite")).unwrap();
    let person = db.person("second", "person-000").unwrap().unwrap();
    assert_eq!(person.created_at, second.game_time_minutes);
    assert_eq!(person.birth_day, second.game_time_minutes / 1440 - 7305);
    assert_eq!(
        db.earned_certificates("second", &person.id).unwrap()[0].earned_at,
        second.game_time_minutes
    );
    assert!(db.person("first", &person.id).unwrap().is_none());
}

#[test]
fn initialization_failure_removes_partial_save_and_allows_retry() {
    let dir = tempfile::tempdir().unwrap();
    let metadata = campaign("first");
    let result =
        campaign_save::create_initialized(dir.path(), "campaign-first.sqlite", &metadata, |tx| {
            populate(tx, &metadata, StartingAssignments::FillVacancies)?;
            Err("Simulated setup failure after assignments".into())
        });
    assert!(result
        .unwrap_err()
        .to_string()
        .contains("Simulated setup failure"));
    assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 0);
    create(dir.path(), "campaign-first.sqlite", &metadata).unwrap();
}

#[test]
fn additional_people_remain_unassigned_when_eligible_positions_are_full() {
    let dir = tempfile::tempdir().unwrap();
    let metadata = campaign("first");
    create(dir.path(), "campaign-first.sqlite", &metadata).unwrap();
    let db = Database::open(&dir.path().join("campaign-first.sqlite")).unwrap();
    db.transaction(|tx| {
        // The catalog provides 162 non-command team positions; 80 are already filled.
        for index in 0..83 {
            let mut person = roster::soldier(&metadata, 0);
            person.id = format!("replacement-{index:03}");
            tx.insert_person(&person)?;
            tx.award_certificate(&EarnedCertificate {
                id: format!("replacement-basic-{index}"),
                campaign_id: metadata.id.clone(),
                person_id: person.id.clone(),
                course_id: "basic_training".into(),
                earned_at: metadata.game_time_minutes,
                provenance: "Authored capacity test".into(),
            })?;
            fill_available_position(tx, &metadata, &person.id)?;
        }
        Ok(())
    })
    .unwrap();
    assert!(db
        .person_assignment("first", "replacement-081")
        .unwrap()
        .is_some());
    assert!(db
        .person_assignment("first", "replacement-082")
        .unwrap()
        .is_none());
    assert!(db
        .assignment_history("first", "replacement-082", 0, 10)
        .unwrap()
        .is_empty());
}
