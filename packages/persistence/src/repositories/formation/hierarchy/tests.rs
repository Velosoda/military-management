use super::super::tests::{formation, setup};
use super::*;
use crate::test_support::TestDatabase;

fn hierarchy() -> TestDatabase {
    let fixture = setup();
    fixture
        .database()
        .transaction(|tx| {
            for item in [
                formation("battalion", "battalion", None),
                formation("company", "company", Some("battalion")),
                formation("other-company", "company", Some("battalion")),
                formation("platoon", "platoon", Some("company")),
                formation("squad", "squad", Some("platoon")),
            ] {
                tx.insert_formation(&item)?;
            }
            let mut training = formation("training", "company", None);
            training.purpose = "training".into();
            tx.insert_formation(&training)?;
            let mut foreign = formation("foreign", "company", None);
            foreign.country_id = "other".into();
            tx.insert_formation(&foreign)
        })
        .unwrap();
    fixture
}
fn request(id: &str, previous: Option<&str>, parent: Option<&str>) -> ReparentFormation {
    ReparentFormation {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        formation_id: id.into(),
        expected_parent_id: previous.map(str::to_owned),
        parent_id: parent.map(str::to_owned),
    }
}

#[test]
fn transfer_detach_and_attach_persist_without_altering_descendants() {
    let fixture = hierarchy();
    let db = fixture.database();
    let original = db.formations("campaign", "home").unwrap();
    let change = db
        .reparent_formation(&request("platoon", Some("company"), Some("other-company")))
        .unwrap();
    assert_eq!(
        change,
        FormationParentChange {
            formation_id: "platoon".into(),
            previous_parent_id: Some("company".into()),
            parent_id: Some("other-company".into()),
            changed: true
        }
    );
    let reopened = Database::open_read_only(fixture.path()).unwrap();
    let moved = reopened.formations("campaign", "home").unwrap();
    assert!(!moved
        .iter()
        .any(|f| f.parent_id.as_deref() == Some("company")));
    assert_eq!(
        moved
            .iter()
            .filter(|f| f.parent_id.as_deref() == Some("other-company"))
            .map(|f| f.id.as_str())
            .collect::<Vec<_>>(),
        ["platoon"]
    );
    for before in original {
        let mut expected = before.clone();
        if expected.id == "platoon" {
            expected.parent_id = Some("other-company".into());
        }
        assert_eq!(
            reopened.formation("campaign", &before.id).unwrap(),
            Some(expected)
        );
    }
    drop(reopened);
    db.reparent_formation(&request("platoon", Some("other-company"), None))
        .unwrap();
    assert_eq!(
        db.formation("campaign", "squad")
            .unwrap()
            .unwrap()
            .parent_id
            .as_deref(),
        Some("platoon")
    );
    db.reparent_formation(&request("platoon", None, Some("company")))
        .unwrap();
    assert_eq!(
        db.formation("campaign", "platoon")
            .unwrap()
            .unwrap()
            .parent_id
            .as_deref(),
        Some("company")
    );
    fixture.close().unwrap();
}

#[test]
fn invalid_or_stale_edits_leave_every_relationship_unchanged() {
    let fixture = hierarchy();
    let db = fixture.database();
    let before = db.formations("campaign", "home").unwrap();
    let mut invalid = vec![
        request("platoon", Some("company"), Some("platoon")),
        request("company", Some("battalion"), Some("squad")),
        request("squad", Some("platoon"), Some("company")),
        request("platoon", Some("company"), Some("training")),
        request("platoon", Some("company"), Some("foreign")),
        request("platoon", Some("company"), Some("missing")),
        request("missing", None, None),
        request("platoon", None, Some("company")),
    ];
    let mut wrong_country = request("platoon", Some("company"), None);
    wrong_country.country_id = "other".into();
    invalid.push(wrong_country);
    let mut wrong_campaign = request("platoon", Some("company"), None);
    wrong_campaign.campaign_id = "other".into();
    invalid.push(wrong_campaign);
    for command in invalid {
        assert!(db.reparent_formation(&command).is_err(), "{command:?}");
        assert_eq!(db.formations("campaign", "home").unwrap(), before);
    }
    let cycle = db
        .reparent_formation(&request("company", Some("battalion"), Some("squad")))
        .unwrap_err();
    assert!(cycle.to_string().contains("cycle"));
    fixture.close().unwrap();
}

#[test]
fn matching_parent_is_a_no_op_but_stale_transfers_cannot_overwrite_new_state() {
    let fixture = hierarchy();
    let db = fixture.database();
    let other_connection = Database::open(fixture.path()).unwrap();
    assert!(
        !db.reparent_formation(&request("platoon", Some("company"), Some("company")))
            .unwrap()
            .changed
    );
    db.reparent_formation(&request("platoon", Some("company"), Some("other-company")))
        .unwrap();
    assert!(other_connection
        .reparent_formation(&request("platoon", Some("company"), None))
        .is_err());
    assert_eq!(
        db.formation("campaign", "platoon")
            .unwrap()
            .unwrap()
            .parent_id
            .as_deref(),
        Some("other-company")
    );
    drop(other_connection);
    fixture.close().unwrap();
}

#[test]
fn enclosing_failure_rolls_back_transfer_and_other_repository_work() {
    let fixture = hierarchy();
    let db = fixture.database();
    let before = db.formations("campaign", "home").unwrap();
    let result = db.transaction::<()>(|tx| {
        tx.reparent_formation(&request("platoon", Some("company"), Some("other-company")))?;
        tx.insert_formation(&formation("new-squad", "squad", Some("platoon")))?;
        assert_eq!(
            tx.formation("campaign", "platoon")?
                .unwrap()
                .parent_id
                .as_deref(),
            Some("other-company")
        );
        Err("forced later failure".into())
    });
    assert!(result.is_err());
    assert_eq!(db.formations("campaign", "home").unwrap(), before);
    // A failed statement cannot leave the child temporarily detached, even if caught.
    db.transaction(|tx| {
        assert!(tx
            .reparent_formation(&request("platoon", Some("company"), Some("training")))
            .is_err());
        assert_eq!(
            tx.formation("campaign", "platoon")?
                .unwrap()
                .parent_id
                .as_deref(),
            Some("company")
        );
        Ok(())
    })
    .unwrap();
    fixture.close().unwrap();
}
