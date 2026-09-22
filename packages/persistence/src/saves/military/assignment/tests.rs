use super::*;
use crate::{
    development::military,
    formation::{
        templates::{parse_formation_catalog, BUILTIN_CATALOG},
        CreateFormationTree,
    },
};
const CAMPAIGN: &str = "personnel-fixture";
const SIM: &str = "simulation-v1";
const FILE: &str = "campaign-assignment.sqlite";
fn setup() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    military::create_unassigned(dir.path(), FILE).unwrap();
    dir
}
fn single_vacancy(db: &Database, country: &str, id: &str) {
    let mut catalog = parse_formation_catalog(BUILTIN_CATALOG).unwrap();
    for template in &mut catalog {
        template.id = format!("single-{}", template.id);
        template
            .billets
            .retain(|billet| template.kind == "team" && billet.role == "rifleman");
        for child in &mut template.children {
            child.count = 1;
            child.template_id = format!("single-{}", child.template_id);
        }
        for child in &mut template.compatible_children {
            child.template_id = format!("single-{}", child.template_id);
        }
    }
    db.transaction(|tx| {
        tx.create_formation_tree_from_catalog(
            &CreateFormationTree {
                campaign_id: CAMPAIGN.into(),
                country_id: country.into(),
                root_id: id.into(),
                name: id.into(),
                template_id: "single-infantry-rifle-battalion".into(),
                revision: 1,
            },
            &serde_json::to_string(&catalog)?,
        )
    })
    .unwrap();
}

#[test]
fn choices_are_read_only_and_assignment_persists_the_next_eligible_team_billet() {
    let dir = setup();
    let before = std::fs::read(dir.path().join(FILE)).unwrap();
    let options = choices(dir.path(), FILE, CAMPAIGN, SIM, "person-000").unwrap();
    assert_eq!(options.len(), 1);
    assert!(options[0].vacancies > 0);
    assert_eq!(std::fs::read(dir.path().join(FILE)).unwrap(), before);
    let expected = options[0].billet_id.clone();
    let result = assign(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        "person-000",
        &options[0].id,
    )
    .unwrap();
    assert_eq!(result.battalion_name, "1st Infantry Battalion");
    let reopened = Database::open(&dir.path().join(FILE)).unwrap();
    assert_eq!(
        reopened.person_assignment(CAMPAIGN, "person-000").unwrap(),
        Some(expected)
    );
    assert_eq!(
        reopened.campaign().unwrap().unwrap().game_time_minutes,
        18408960
    );
    let history = reopened
        .assignment_history(CAMPAIGN, "person-000", 0, 20)
        .unwrap();
    assert_eq!(history.len(), 1);
    assert!(history[0].reason.contains("1st Infantry Battalion"));
    assert!(assign(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        "person-000",
        &options[0].id
    )
    .is_err());
    assert_eq!(
        reopened
            .assignment_history(CAMPAIGN, "person-000", 0, 20)
            .unwrap(),
        history
    );
    let organization = crate::military::read(dir.path(), FILE, CAMPAIGN, SIM).unwrap();
    assert!(organization
        .people
        .iter()
        .find(|p| p.id == "person-000")
        .unwrap()
        .formation_id
        .is_some());
    assert_eq!(
        organization
            .formations
            .iter()
            .find(|f| f.id == options[0].id)
            .unwrap()
            .assigned,
        1
    );
}

#[test]
fn choices_exclude_unqualified_unavailable_and_foreign_people_and_reject_unsafe_saves() {
    let dir = setup();
    let db = Database::open(&dir.path().join(FILE)).unwrap();
    let mut person = db.person(CAMPAIGN, "person-000").unwrap().unwrap();
    person.id = "uncertified".into();
    db.transaction(|tx| tx.insert_person(&person)).unwrap();
    for (id, health, separation) in [
        ("wounded", "wounded", None),
        ("recovering", "recovering", None),
        ("retired", "healthy", Some("retired")),
        ("killed", "dead", None),
    ] {
        let mut unavailable = person.clone();
        unavailable.id = id.into();
        unavailable.health_status = health.into();
        unavailable.wound_severity =
            matches!(health, "wounded" | "recovering").then(|| "major".into());
        unavailable.death_at = (health == "dead").then_some(18408960);
        unavailable
            .military_service
            .as_mut()
            .unwrap()
            .separation_reason = separation.map(str::to_owned);
        db.transaction(|tx| {
            tx.insert_person(&unavailable)?;
            tx.award_certificate(&crate::training::EarnedCertificate {
                id: format!("basic-{id}"),
                campaign_id: CAMPAIGN.into(),
                person_id: id.into(),
                course_id: "basic_training".into(),
                earned_at: 18408960,
                provenance: "Assignment eligibility test".into(),
            })
        })
        .unwrap();
    }
    for id in [
        "uncertified",
        "wounded",
        "recovering",
        "retired",
        "killed",
        "person-001",
    ] {
        assert!(choices(dir.path(), FILE, CAMPAIGN, SIM, id)
            .unwrap()
            .is_empty());
        assert!(assign(dir.path(), FILE, CAMPAIGN, SIM, id, "fixture-battalion").is_err());
    }
    let mut foreign = person.clone();
    foreign.id = "foreign-person".into();
    foreign.military_service.as_mut().unwrap().country_id = "foreign".into();
    db.transaction(|tx| tx.insert_person(&foreign)).unwrap();
    single_vacancy(&db, "foreign", "foreign-battalion");
    assert!(choices(dir.path(), FILE, CAMPAIGN, SIM, "foreign-person").is_err());
    assert!(assign(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        "person-000",
        "foreign-battalion"
    )
    .is_err());
    assert!(assign(
        dir.path(),
        FILE,
        "wrong",
        SIM,
        "person-000",
        "fixture-battalion"
    )
    .is_err());
    for file in ["missing.sqlite", "../outside.sqlite"] {
        assert!(assign(
            dir.path(),
            file,
            CAMPAIGN,
            SIM,
            "person-000",
            "fixture-battalion"
        )
        .is_err());
    }
    assert!(!dir.path().join("missing.sqlite").exists());
    assert_eq!(db.person_assignment(CAMPAIGN, "person-000").unwrap(), None);
}

#[test]
fn concurrent_submissions_cannot_take_the_same_last_vacancy() {
    let dir = setup();
    let db = Database::open(&dir.path().join(FILE)).unwrap();
    single_vacancy(&db, "home", "last-vacancy");
    let results = std::thread::scope(|scope| {
        let workers: Vec<_> = ["person-000", "person-002"]
            .into_iter()
            .map(|person| {
                let directory = dir.path();
                scope.spawn(move || {
                    assign(directory, FILE, CAMPAIGN, SIM, person, "last-vacancy").is_ok()
                })
            })
            .collect();
        workers
            .into_iter()
            .map(|worker| worker.join().unwrap())
            .collect::<Vec<_>>()
    });
    assert_eq!(results.iter().filter(|success| **success).count(), 1);
    let loser = if results[0] {
        "person-002"
    } else {
        "person-000"
    };
    assert!(!choices(dir.path(), FILE, CAMPAIGN, SIM, loser)
        .unwrap()
        .iter()
        .any(|choice| choice.id == "last-vacancy"));
    assert_eq!(db.person_assignment(CAMPAIGN, loser).unwrap(), None);
}
