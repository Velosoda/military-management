use super::*;
use crate::{
    formation::{tests::setup, CreateFormationTree},
    person::{PersonFilter, PersonRecord, PersonSearch},
};

#[derive(Default)]
struct MockQualifications {
    certificates: Vec<(String, String, String, bool)>,
    command: bool,
}
impl MockQualifications {
    fn trained() -> Self {
        Self {
            certificates: vec![(
                "campaign".into(),
                "leader".into(),
                "basic_training".into(),
                true,
            )],
            command: true,
        }
    }
}
impl AssignmentQualifications for MockQualifications {
    fn has_completed_certificate(
        &self,
        person: &PersonRecord,
        certificate: &str,
    ) -> PersistenceResult<bool> {
        Ok(self.certificates.contains(&(
            person.campaign_id.clone(),
            person.id.clone(),
            certificate.into(),
            true,
        )))
    }
    fn eligible_command_rank(
        &self,
        person: &PersonRecord,
        category: CommandCategory,
    ) -> PersistenceResult<bool> {
        let rank = person.military_service.as_ref().map(|s| s.rank_id.as_str());
        let expected = match category {
            CommandCategory::Nco => "sergeant",
            CommandCategory::Officer => "second_lieutenant",
        };
        Ok(self.command && rank == Some(expected))
    }
}
fn tree(db: &Database, id: &str, template: &str) {
    db.create_formation_tree(&CreateFormationTree {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        root_id: id.into(),
        name: id.into(),
        template_id: template.into(),
        revision: 1,
    })
    .unwrap();
}
fn request(from: Option<&str>, to: Option<&str>) -> AssignPerson {
    AssignPerson {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        person_id: "leader".into(),
        expected_billet_id: from.map(str::to_owned),
        billet_id: to.map(str::to_owned),
        reason: "Fill vacancy".into(),
    }
}
fn history(db: &Database) -> i64 {
    db.connection
        .lock()
        .unwrap()
        .query_row(
            "SELECT count(*) FROM personnel_assignment_history",
            [],
            |r| r.get(0),
        )
        .unwrap()
}

#[test]
fn assignment_transfer_release_and_command_projection_survive_reopen() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    let q = MockQualifications::trained();
    let first = "squad/child/0/billet/0";
    let second = "squad/child/1/billet/0";
    let original = db.person("campaign", "leader").unwrap();
    db.assign_person(&request(None, Some(first)), &q).unwrap();
    assert_eq!(
        db.formation("campaign", "squad/child/0")
            .unwrap()
            .unwrap()
            .leader_id
            .as_deref(),
        Some("leader")
    );
    db.assign_person(&request(Some(first), Some(second)), &q)
        .unwrap();
    assert!(db
        .formation("campaign", "squad/child/0")
        .unwrap()
        .unwrap()
        .leader_id
        .is_none());
    assert_eq!(
        db.formation("campaign", "squad/child/1")
            .unwrap()
            .unwrap()
            .leader_id
            .as_deref(),
        Some("leader")
    );
    let reopened = Database::open(fixture.path()).unwrap();
    assert_eq!(
        reopened
            .person_assignment("campaign", "leader")
            .unwrap()
            .as_deref(),
        Some(second)
    );
    assert!(reopened
        .person_assignment("elsewhere", "leader")
        .unwrap()
        .is_none());
    assert!(
        !db.assign_person(&request(Some(second), Some(second)), &q)
            .unwrap()
            .changed
    );
    assert_eq!(history(db), 2);
    db.assign_person(&request(Some(second), None), &MockQualifications::default())
        .unwrap();
    assert!(db
        .person_assignment("campaign", "leader")
        .unwrap()
        .is_none());
    assert_eq!(history(db), 3);
    assert_eq!(db.person("campaign", "leader").unwrap(), original);
}

#[test]
fn certificates_are_explicit_and_legacy_training_stage_never_qualifies() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    let target = request(None, Some("squad/child/0/billet/3"));
    assert!(db
        .assign_person(&target, &MockQualifications::default())
        .unwrap_err()
        .to_string()
        .contains("certificate"));
    let mut q = MockQualifications::trained();
    q.certificates[0].3 = false; // Enrollment or partial progress is not completion.
    assert!(db.assign_person(&target, &q).is_err());
    q.certificates[0].3 = true;
    q.certificates[0].0 = "wrong campaign".into();
    assert!(db.assign_person(&target, &q).is_err());
    db.connection
        .lock()
        .unwrap()
        .execute("UPDATE military_service SET training_stage='recruit'", [])
        .unwrap();
    db.assign_person(&target, &MockQualifications::trained())
        .unwrap();
    assert_eq!(history(db), 1);
}

#[test]
fn rejected_transfer_and_caught_write_failure_preserve_assignment_and_history() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    let q = MockQualifications::trained();
    let first = "squad/child/0/billet/0";
    let second = "squad/child/1/billet/0";
    db.assign_person(&request(None, Some(first)), &q).unwrap();
    assert!(db.assign_person(&request(None, Some(second)), &q).is_err());
    assert!(db
        .assign_person(
            &request(Some(first), Some(second)),
            &MockQualifications::default()
        )
        .is_err());
    db.connection.lock().unwrap().execute_batch("CREATE TRIGGER reject_history BEFORE INSERT ON personnel_assignment_history BEGIN SELECT RAISE(ABORT, 'injected failure'); END;").unwrap();
    db.transaction(|tx| {
        assert!(tx
            .assign_person(&request(Some(first), Some(second)), &q)
            .is_err());
        Ok(())
    })
    .unwrap();
    assert_eq!(
        db.person_assignment("campaign", "leader")
            .unwrap()
            .as_deref(),
        Some(first)
    );
    assert_eq!(
        db.formation("campaign", "squad/child/0")
            .unwrap()
            .unwrap()
            .leader_id
            .as_deref(),
        Some("leader")
    );
    assert!(db
        .formation("campaign", "squad/child/1")
        .unwrap()
        .unwrap()
        .leader_id
        .is_none());
    assert_eq!(history(db), 1);
}

#[test]
fn training_accepts_uncertified_recruits_and_search_tracks_direct_assignment() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "recruits", "infantry-recruit-squad");
    db.connection
        .lock()
        .unwrap()
        .execute(
            "UPDATE military_service SET training_stage='recruit', career_track='officer'",
            [],
        )
        .unwrap();
    let q = MockQualifications::default();
    db.assign_person(&request(None, Some("recruits/billet/0")), &q)
        .unwrap();
    let query = PersonSearch {
        filters: vec![PersonFilter::AssignedTo {
            formation_id: "recruits".into(),
        }],
        ..Default::default()
    };
    assert_eq!(
        db.search_people("campaign", &query).unwrap().people.len(),
        1
    );
    assert!(db.search_people("other", &query).unwrap().people.is_empty());
    let unassigned = PersonSearch {
        filters: vec![PersonFilter::Unassigned],
        ..Default::default()
    };
    assert!(db
        .search_people("campaign", &unassigned)
        .unwrap()
        .people
        .is_empty());
    db.assign_person(&request(Some("recruits/billet/0"), None), &q)
        .unwrap();
    assert_eq!(
        db.search_people("campaign", &unassigned)
            .unwrap()
            .people
            .len(),
        1
    );
}

#[test]
fn unavailable_foreign_occupied_and_rank_incompatible_assignments_are_rejected() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    let q = MockQualifications::trained();
    let mut wrong_country = request(None, Some("squad/billet/0"));
    wrong_country.country_id = "other".into();
    assert!(db.assign_person(&wrong_country, &q).is_err());
    let mut no_rank = MockQualifications::trained();
    no_rank.command = false;
    assert!(db
        .assign_person(&request(None, Some("squad/billet/0")), &no_rank)
        .is_err());
    db.connection
        .lock()
        .unwrap()
        .execute(
            "UPDATE person SET health_status='recovering', wound_severity='minor'",
            [],
        )
        .unwrap();
    assert!(db
        .assign_person(&request(None, Some("squad/child/0/billet/3")), &q)
        .is_err());
    db.connection
        .lock()
        .unwrap()
        .execute(
            "UPDATE person SET health_status='healthy', wound_severity=NULL",
            [],
        )
        .unwrap();
    db.assign_person(&request(None, Some("squad/billet/0")), &q)
        .unwrap();
    let mut other = db.person("campaign", "leader").unwrap().unwrap();
    other.id = "other-person".into();
    db.transaction(|tx| tx.insert_person(&other)).unwrap();
    let mut evidence = MockQualifications::trained();
    evidence.certificates.push((
        "campaign".into(),
        "other-person".into(),
        "basic_training".into(),
        true,
    ));
    let mut occupied = request(None, Some("squad/billet/0"));
    occupied.person_id = other.id;
    assert!(db
        .assign_person(&occupied, &evidence)
        .unwrap_err()
        .to_string()
        .contains("occupied"));
    assert_eq!(history(db), 1);
}

#[test]
fn outer_rollback_and_direct_database_guards_prevent_inconsistent_state() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    let q = MockQualifications::trained();
    let result: PersistenceResult<()> = db.transaction(|tx| {
        tx.assign_person(&request(None, Some("squad/billet/0")), &q)?;
        Err("rollback".into())
    });
    assert!(result.is_err());
    assert_eq!(history(db), 0);
    db.assign_person(&request(None, Some("squad/billet/0")), &q)
        .unwrap();
    let conn = db.connection.lock().unwrap();
    assert!(conn
        .execute(
            "UPDATE person SET health_status='dead' WHERE id='leader'",
            []
        )
        .is_err());
    assert!(conn
        .execute(
            "UPDATE military_service SET country_id='other' WHERE person_id='leader'",
            []
        )
        .is_err());
    assert!(conn
        .execute("UPDATE formation SET leader_id=NULL WHERE id='squad'", [])
        .is_err());
    assert!(conn
        .execute("DELETE FROM personnel_assignment_history", [])
        .is_err());
}

#[test]
fn policy_checks_tracks_availability_scope_and_each_required_certificate() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    let formation = db.formation("campaign", "squad/child/0").unwrap().unwrap();
    let billet = db
        .formation_billets("campaign", &formation.id)
        .unwrap()
        .into_iter()
        .find(|b| b.specification.role == "rifleman")
        .unwrap();
    let person = db.person("campaign", "leader").unwrap().unwrap();
    let q = MockQualifications::trained();
    for health in ["wounded", "recovering", "dead", "unknown"] {
        let mut candidate = person.clone();
        candidate.health_status = health.into();
        assert!(
            validate_assignment_eligibility(&candidate, &formation, &billet.specification, &q)
                .is_err()
        );
    }
    for separation in ["retired", "discharged"] {
        let mut candidate = person.clone();
        candidate
            .military_service
            .as_mut()
            .unwrap()
            .separation_reason = Some(separation.into());
        assert!(
            validate_assignment_eligibility(&candidate, &formation, &billet.specification, &q)
                .is_err()
        );
    }
    let mut candidate = person.clone();
    candidate.military_service = None;
    assert!(
        validate_assignment_eligibility(&candidate, &formation, &billet.specification, &q).is_err()
    );
    candidate = person.clone();
    candidate.campaign_id = "elsewhere".into();
    assert!(
        validate_assignment_eligibility(&candidate, &formation, &billet.specification, &q).is_err()
    );
    candidate = person.clone();
    candidate.military_service.as_mut().unwrap().country_id = "other".into();
    assert!(
        validate_assignment_eligibility(&candidate, &formation, &billet.specification, &q).is_err()
    );
    candidate = person.clone();
    candidate.military_service.as_mut().unwrap().career_track = "officer".into();
    assert!(
        validate_assignment_eligibility(&candidate, &formation, &billet.specification, &q).is_err()
    );
    let mut command = billet.specification.clone();
    command.eligibility = "officer".into();
    candidate.military_service.as_mut().unwrap().rank_id = "second_lieutenant".into();
    assert!(validate_assignment_eligibility(&candidate, &formation, &command, &q).is_ok());
    assert!(validate_assignment_eligibility(&person, &formation, &command, &q).is_err());
    let mut extra = billet.specification.clone();
    extra.certificates.push("recon".into());
    assert!(validate_assignment_eligibility(&person, &formation, &extra, &q).is_err());
    extra.eligibility = "recruit".into();
    assert!(validate_assignment_eligibility(&person, &formation, &extra, &q).is_err());
}

#[test]
fn history_is_scoped_bounded_and_records_authoritative_time() {
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    let q = MockQualifications::trained();
    db.assign_person(&request(None, Some("squad/billet/0")), &q)
        .unwrap();
    db.assign_person(&request(Some("squad/billet/0"), None), &q)
        .unwrap();
    let first = db.assignment_history("campaign", "leader", 0, 1).unwrap();
    assert_eq!(first.len(), 1);
    assert_eq!(first[0].occurred_at, 18408960);
    assert_eq!(first[0].reason, "Fill vacancy");
    let next = db
        .assignment_history("campaign", "leader", first[0].sequence, 1)
        .unwrap();
    assert_eq!(next.len(), 1);
    assert!(next[0].billet_id.is_none());
    assert!(db
        .assignment_history("other", "leader", 0, 100)
        .unwrap()
        .is_empty());
    assert!(db
        .assignment_history("campaign", "other", 0, 100)
        .unwrap()
        .is_empty());
    assert!(db.assignment_history("campaign", "leader", -1, 1).is_err());
    assert!(db.assignment_history("campaign", "leader", 0, 0).is_err());
    assert!(db.assignment_history("campaign", "leader", 0, 201).is_err());
}

#[test]
fn invalid_requests_and_unavailable_evidence_never_write() {
    struct Offline;
    impl AssignmentQualifications for Offline {
        fn has_completed_certificate(&self, _: &PersonRecord, _: &str) -> PersistenceResult<bool> {
            Err("Certificate provider unavailable".into())
        }
        fn eligible_command_rank(
            &self,
            _: &PersonRecord,
            _: CommandCategory,
        ) -> PersistenceResult<bool> {
            Err("Rank provider unavailable".into())
        }
    }
    let fixture = setup();
    let db = fixture.database();
    tree(db, "squad", "infantry-rifle-squad");
    for billet in [
        "squad/billet/0",
        "squad/child/0/billet/3",
        "missing",
        "",
        "bad\0id",
    ] {
        assert!(db
            .assign_person(&request(None, Some(billet)), &Offline)
            .is_err());
    }
    let mut bad = request(None, Some("squad/billet/0"));
    bad.person_id = "missing".into();
    assert!(db
        .assign_person(&bad, &MockQualifications::trained())
        .is_err());
    bad = request(None, Some("squad/billet/0"));
    bad.reason = " ".into();
    assert!(db
        .assign_person(&bad, &MockQualifications::trained())
        .is_err());
    assert_eq!(history(db), 0);
    let query = PersonSearch {
        filters: vec![PersonFilter::AssignedTo {
            formation_id: "' OR 1=1 --".into(),
        }],
        ..Default::default()
    };
    assert!(db
        .search_people("campaign", &query)
        .unwrap()
        .people
        .is_empty());
}

#[test]
fn ready_soldier_fixtures_fill_a_squad_without_running_training() {
    let fixture = setup();
    let db = fixture.database();
    let tree = db
        .create_formation_tree(&CreateFormationTree {
            campaign_id: "campaign".into(),
            country_id: "home".into(),
            root_id: "squad".into(),
            name: "Squad".into(),
            template_id: "infantry-rifle-squad".into(),
            revision: 1,
        })
        .unwrap();
    let prototype = db.person("campaign", "leader").unwrap().unwrap();
    let mut evidence = MockQualifications::trained();
    db.transaction(|tx| {
        for (index, billet) in tree.billets.iter().enumerate() {
            let mut soldier = prototype.clone();
            soldier.id = format!("ready-{index}");
            soldier.name = format!("Ready soldier {index}");
            // Explicit test values, not new production generation/balance policy.
            soldier.marksmanship = 60;
            soldier.fieldcraft = 60;
            soldier.fitness = 70;
            soldier.discipline = 60;
            soldier.technical = 50;
            soldier.leadership = 55;
            soldier.military_service.as_mut().unwrap().rank_id =
                match billet.specification.eligibility.as_str() {
                    "nco" => "sergeant",
                    _ => "private",
                }
                .into();
            tx.insert_person(&soldier)?;
            evidence.certificates.push((
                "campaign".into(),
                soldier.id.clone(),
                "basic_training".into(),
                true,
            ));
            let mut command = request(None, Some(&billet.id));
            command.person_id = soldier.id;
            tx.assign_person(&command, &evidence)?;
        }
        Ok(())
    })
    .unwrap();
    assert_eq!(history(db), 9);
    for formation in tree.formations {
        let query = PersonSearch {
            filters: vec![PersonFilter::AssignedTo {
                formation_id: formation.id,
            }],
            ..Default::default()
        };
        assert_eq!(
            db.search_people("campaign", &query).unwrap().people.len(),
            formation.target_personnel.unwrap() as usize
        );
    }
}
