use super::*;
use crate::{
    campaign_files,
    person::{MilitaryServiceRecord, PersonRecord},
};

fn plan() -> ScenarioPlan {
    let countries = vec![
        CountrySetup {
            id: "blue".into(),
            name: "Blue Republic".into(),
            controller: "player".into(),
            battalions: 1,
            enlisted: 2,
            officers: 1,
            recruits: 1,
            procurement_balance_minor: "-123".into(),
        },
        CountrySetup {
            id: "red".into(),
            name: "Red Republic".into(),
            controller: "ai".into(),
            battalions: 1,
            enlisted: 2,
            officers: 1,
            recruits: 1,
            procurement_balance_minor: "500".into(),
        },
    ];
    let mut people = Vec::new();
    for country in &countries {
        for index in 0..4 {
            let recruit = index == 3;
            people.push(StartingPerson {
                purpose: if recruit { "training" } else { "operational" }.into(),
                certificates: if recruit {
                    vec![]
                } else {
                    vec!["basic_training".into()]
                },
                person: PersonRecord {
                    id: format!("{}-{index}", country.id),
                    campaign_id: "scenario:peaceful-small-army".into(),
                    citizenship_country_id: country.id.clone(),
                    name: format!("{} person {index}", country.id),
                    birth_day: 5000,
                    health_status: "healthy".into(),
                    wound_severity: None,
                    marksmanship: 50,
                    fieldcraft: 45,
                    fitness: 75,
                    discipline: 50,
                    technical: 30,
                    leadership: 40,
                    experience: 0,
                    created_at: 18400000,
                    updated_at: 18408960,
                    death_at: None,
                    military_service: Some(MilitaryServiceRecord {
                        country_id: country.id.clone(),
                        rank_id: if index == 2 {
                            "second_lieutenant"
                        } else {
                            "private"
                        }
                        .into(),
                        career_track: if index == 2 { "officer" } else { "enlisted" }.into(),
                        training_stage: if recruit { "recruit" } else { "qualified" }.into(),
                        joined_at: 18400000,
                        separation_reason: None,
                    }),
                },
            });
        }
    }
    ScenarioPlan {
        scenario_id: "peaceful-small-army".into(),
        version: 1,
        seed: "42".into(),
        campaign_id: "scenario:peaceful-small-army".into(),
        game_time_minutes: 18408960,
        config: Configuration { countries },
        supported_systems: plan::SUPPORTED.iter().map(|s| s.to_string()).collect(),
        unsupported_systems: plan::UNSUPPORTED.iter().map(|s| s.to_string()).collect(),
        people,
    }
}

#[test]
fn exported_armies_use_real_certificates_assignments_geography_and_retained_origin() {
    let dir = tempfile::tempdir().unwrap();
    let metadata = create(dir.path(), "campaign-first.sqlite", "first", &plan()).unwrap();
    assert_eq!(
        campaign_files::load(dir.path(), "campaign-first.sqlite", "simulation-v1").unwrap(),
        metadata
    );
    let db = Database::open_read_only(&dir.path().join("campaign-first.sqlite")).unwrap();
    for country in ["blue", "red"] {
        let geo = db.country_geography("first", country).unwrap().unwrap();
        assert_eq!((geo.regions.len(), geo.sectors.len()), (4, 36));
        for index in [0, 1, 3] {
            let id = format!("{country}-{index}");
            assert!(db.person_assignment("first", &id).unwrap().is_some());
            assert_eq!(db.assignment_history("first", &id, 0, 10).unwrap().len(), 1);
        }
        assert!(db
            .person_assignment("first", &format!("{country}-2"))
            .unwrap()
            .is_none());
        assert_eq!(
            db.earned_certificates("first", &format!("{country}-0"))
                .unwrap()
                .len(),
            1
        );
        assert!(db
            .earned_certificates("first", &format!("{country}-3"))
            .unwrap()
            .is_empty());
    }
    let origin = db.scenario_origin("first").unwrap().unwrap();
    assert_eq!(origin.seed, "42");
    assert_eq!(
        origin.configuration["countries"][0]["procurementBalanceMinor"],
        "-123"
    );
    assert_eq!(origin.version, 1);
    assert!(db.scenario_origin("other").unwrap().is_none());
    let before = std::fs::read(dir.path().join("campaign-first.sqlite")).unwrap();
    assert!(create(dir.path(), "campaign-first.sqlite", "replacement", &plan()).is_err());
    assert_eq!(
        std::fs::read(dir.path().join("campaign-first.sqlite")).unwrap(),
        before
    );
    create(dir.path(), "campaign-second.sqlite", "second", &plan()).unwrap();
    let second = Database::open_read_only(&dir.path().join("campaign-second.sqlite")).unwrap();
    assert_eq!(second.scenario_origin("second").unwrap().unwrap(), origin);
    assert_eq!(
        second.person_assignment("second", "blue-0").unwrap(),
        db.person_assignment("first", "blue-0").unwrap()
    );
}

#[test]
fn invalid_or_partial_generation_cannot_publish_a_loadable_save() {
    let dir = tempfile::tempdir().unwrap();
    let mut invalid = plan();
    invalid.people.last_mut().unwrap().person.marksmanship = 101; // Fails after earlier countries/assignments were inserted.
    assert!(create(dir.path(), "campaign-invalid.sqlite", "invalid", &invalid).is_err());
    assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 0);
    let mut variants = Vec::new();
    let mut missing = plan();
    missing.people.pop();
    variants.push(missing);
    let mut incompatible = plan();
    incompatible.version = 2;
    variants.push(incompatible);
    let mut mock = plan();
    mock.people[0].certificates.clear();
    variants.push(mock);
    let mut duplicate = plan();
    duplicate.people[1] = duplicate.people[0].clone();
    variants.push(duplicate);
    let mut foreign = plan();
    foreign.people[0].person.campaign_id = "wrong".into();
    variants.push(foreign);
    let mut future = plan();
    future.supported_systems.push("combat".into());
    variants.push(future);
    for invalid in variants {
        assert!(create(dir.path(), "campaign-invalid.sqlite", "invalid", &invalid).is_err());
    }
    assert_eq!(std::fs::read_dir(dir.path()).unwrap().count(), 0);
    create(dir.path(), "campaign-invalid.sqlite", "valid", &plan()).unwrap();
}

#[test]
fn countries_without_operational_positions_keep_graduates_unassigned() {
    let dir = tempfile::tempdir().unwrap();
    let mut definition = plan();
    for country in &mut definition.config.countries {
        country.battalions = 0;
    }
    create(dir.path(), "campaign-empty.sqlite", "empty", &definition).unwrap();
    let db = Database::open_read_only(&dir.path().join("campaign-empty.sqlite")).unwrap();
    assert!(db.person_assignment("empty", "blue-0").unwrap().is_none());
    assert!(db
        .assignment_history("empty", "blue-0", 0, 10)
        .unwrap()
        .is_empty());
    assert!(db.person_assignment("empty", "blue-3").unwrap().is_some());
}
