use super::*;
use crate::{
    development_personnel,
    formation::{assignment::AssignPerson, CreateFormationTree},
};

fn fixture() -> (tempfile::TempDir, Database) {
    let directory = tempfile::tempdir().unwrap();
    development_personnel::create(directory.path(), "campaign-certificates.sqlite").unwrap();
    let db = Database::open(&directory.path().join("campaign-certificates.sqlite")).unwrap();
    (directory, db)
}
fn certificate() -> EarnedCertificate {
    EarnedCertificate {
        id: "certificate-basic".into(),
        campaign_id: "personnel-fixture".into(),
        person_id: "person-000".into(),
        course_id: "basic_training".into(),
        earned_at: 18408000,
        provenance: "Authored completed Basic Training in development scenario".into(),
    }
}

#[test]
fn earned_evidence_round_trips_and_is_scoped_and_immutable() {
    let (directory, db) = fixture();
    let award = certificate();
    db.transaction(|tx| tx.award_certificate(&award)).unwrap();
    assert_eq!(
        db.earned_certificates(&award.campaign_id, &award.person_id)
            .unwrap(),
        vec![award.clone()]
    );
    assert!(db
        .earned_certificates("other", &award.person_id)
        .unwrap()
        .is_empty());
    assert!(db
        .earned_certificates(&award.campaign_id, "person-006")
        .unwrap()
        .is_empty());
    assert!(db
        .transaction(|tx| tx.award_certificate(&EarnedCertificate {
            id: "duplicate-course".into(),
            ..award.clone()
        }))
        .is_err());
    assert!(db
        .transaction(|tx| tx.award_certificate(&EarnedCertificate {
            course_id: "recon".into(),
            ..award.clone()
        }))
        .is_err());
    let connection = db.connection.lock().unwrap();
    assert!(connection
        .execute("UPDATE training_certificate SET provenance='rewritten'", [])
        .is_err());
    assert!(connection
        .execute("DELETE FROM training_certificate", [])
        .is_err());
    drop(connection);
    drop(db);
    let reopened = Database::open(&directory.path().join("campaign-certificates.sqlite")).unwrap();
    assert_eq!(
        reopened
            .earned_certificates(&award.campaign_id, &award.person_id)
            .unwrap(),
        vec![award]
    );
}

#[test]
fn invalid_awards_and_failed_transactions_leave_no_evidence() {
    let (_directory, db) = fixture();
    let award = certificate();
    for invalid in [
        EarnedCertificate {
            campaign_id: "foreign-campaign".into(),
            ..award.clone()
        },
        EarnedCertificate {
            person_id: "missing".into(),
            ..award.clone()
        },
        EarnedCertificate {
            earned_at: 18408961,
            ..award.clone()
        },
        EarnedCertificate {
            earned_at: 4000 * 1440 - 1,
            ..award.clone()
        },
        EarnedCertificate {
            course_id: " ".into(),
            ..award.clone()
        },
        EarnedCertificate {
            provenance: "\0".into(),
            ..award.clone()
        },
    ] {
        assert!(db.transaction(|tx| tx.award_certificate(&invalid)).is_err());
    }
    let result: PersistenceResult<()> = db.transaction(|tx| {
        tx.award_certificate(&award)?;
        Err("Later workflow failed".into())
    });
    assert!(result.is_err());
    assert!(db
        .earned_certificates(&award.campaign_id, &award.person_id)
        .unwrap()
        .is_empty());
}

#[test]
fn operational_assignment_consumes_real_evidence_in_the_same_transaction() {
    let (_directory, db) = fixture();
    let award = certificate();
    let person = db
        .person(&award.campaign_id, &award.person_id)
        .unwrap()
        .unwrap();
    assert_eq!(
        person.military_service.as_ref().unwrap().training_stage,
        "qualified"
    );
    let tree = db
        .create_formation_tree(&CreateFormationTree {
            campaign_id: award.campaign_id.clone(),
            country_id: "home".into(),
            root_id: "team".into(),
            name: "Team A".into(),
            template_id: "infantry-rifle-squad".into(),
            revision: 1,
        })
        .unwrap();
    let billet = tree
        .billets
        .iter()
        .find(|b| b.specification.role == "rifleman")
        .unwrap();
    let request = AssignPerson {
        campaign_id: award.campaign_id.clone(),
        country_id: "home".into(),
        person_id: award.person_id.clone(),
        expected_billet_id: None,
        billet_id: Some(billet.id.clone()),
        reason: "Fill team vacancy".into(),
    };
    db.transaction(|tx| {
        let evidence = tx.certificate_qualifications();
        assert!(!evidence.has_completed_certificate(&person, "basic_training")?);
        assert!(tx.assign_person(&request, &evidence).is_err());
        tx.award_certificate(&award)?;
        assert!(evidence.has_completed_certificate(&person, "basic_training")?);
        assert!(!evidence.has_completed_certificate(
            &PersonRecord {
                campaign_id: "other-campaign".into(),
                ..person.clone()
            },
            "basic_training"
        )?);
        assert!(!evidence.has_completed_certificate(
            &PersonRecord {
                id: "person-006".into(),
                ..person.clone()
            },
            "basic_training"
        )?);
        assert!(!evidence.has_completed_certificate(&person, "recon")?);
        assert!(!evidence.eligible_command_rank(&person, CommandCategory::Nco)?);
        tx.assign_person(&request, &evidence)?;
        Ok(())
    })
    .unwrap();
    assert_eq!(
        db.person_assignment(&award.campaign_id, &award.person_id)
            .unwrap(),
        Some(billet.id.clone())
    );
    let unavailable = EarnedCertificate {
        id: "wounded-cert".into(),
        person_id: "person-001".into(),
        ..award.clone()
    };
    db.transaction(|tx| {
        tx.award_certificate(&unavailable)?;
        let destination = tree
            .billets
            .iter()
            .find(|b| b.specification.role == "grenadier")
            .unwrap();
        assert!(tx
            .assign_person(
                &AssignPerson {
                    person_id: unavailable.person_id.clone(),
                    billet_id: Some(destination.id.clone()),
                    ..request.clone()
                },
                &tx.certificate_qualifications()
            )
            .is_err());
        Ok(())
    })
    .unwrap();
}
