use super::*;
const FILE: &str = "campaign-transfer.sqlite";
const CAMPAIGN: &str = "personnel-fixture";
const SIM: &str = "simulation-v1";
#[test]
fn empty_creation_and_partial_transfer_preserve_history_and_reject_stale_replays() {
    let dir = tempfile::tempdir().unwrap();
    crate::development::military::create_unassigned(dir.path(), FILE).unwrap();
    let before = super::super::read(dir.path(), FILE, CAMPAIGN, SIM).unwrap();
    let created = create(dir.path(), FILE, CAMPAIGN, SIM).unwrap();
    let after = super::super::read(dir.path(), FILE, CAMPAIGN, SIM).unwrap();
    assert_eq!(before.people.len(), after.people.len());
    assert_eq!(
        after
            .formations
            .iter()
            .find(|f| f.id == created.id)
            .unwrap()
            .assigned,
        0
    );
    let enlisted = before
        .people
        .iter()
        .find(|p| p.career == "enlisted" && p.rank == "private")
        .unwrap();
    let officer = before
        .people
        .iter()
        .find(|p| p.career == "officer")
        .unwrap();
    let ids = vec![enlisted.id.clone(), officer.id.clone()];
    let bytes = std::fs::read(dir.path().join(FILE)).unwrap();
    let planned = preview(dir.path(), FILE, CAMPAIGN, SIM, &created.id, &ids).unwrap();
    assert_eq!(std::fs::read(dir.path().join(FILE)).unwrap(), bytes);
    assert_eq!(
        planned
            .iter()
            .filter(|p| p.destination_billet_id.is_some())
            .count(),
        1
    );
    let selections: Vec<_> = planned
        .iter()
        .map(|p| Selection {
            person_id: p.person_id.clone(),
            expected_billet_id: p.expected_billet_id.clone(),
        })
        .collect();
    let moved = transfer(dir.path(), FILE, CAMPAIGN, SIM, &created.id, &selections).unwrap();
    assert_eq!(
        moved
            .iter()
            .filter(|p| p.destination_billet_id.is_some())
            .count(),
        1
    );
    let db = Database::open(&dir.path().join(FILE)).unwrap();
    let history = db
        .assignment_history(CAMPAIGN, &enlisted.id, 0, 20)
        .unwrap();
    assert_eq!(history.len(), 1);
    assert!(history[0].reason.contains("Player transfer"));
    let replay = transfer(dir.path(), FILE, CAMPAIGN, SIM, &created.id, &selections).unwrap();
    assert!(replay.iter().all(|p| p.destination_billet_id.is_none()));
    let second = create(dir.path(), FILE, CAMPAIGN, SIM).unwrap();
    let planned = preview(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        &second.id,
        std::slice::from_ref(&enlisted.id),
    )
    .unwrap();
    let expected = planned[0].expected_billet_id.clone();
    transfer(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        &second.id,
        &[Selection {
            person_id: enlisted.id.clone(),
            expected_billet_id: expected.clone(),
        }],
    )
    .unwrap();
    let history = db
        .assignment_history(CAMPAIGN, &enlisted.id, 0, 20)
        .unwrap();
    assert_eq!(history.len(), 2);
    assert!(history.iter().any(|h| h.previous_billet_id == expected));
    assert!(preview(dir.path(), FILE, "wrong", SIM, &second.id, &ids).is_err());
    assert!(preview(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        &second.id,
        &[enlisted.id.clone(), enlisted.id.clone()]
    )
    .is_err());
}

#[test]
fn unexpected_write_failure_rolls_back_every_move_and_history_entry() {
    let dir = tempfile::tempdir().unwrap();
    crate::development::military::create_unassigned(dir.path(), FILE).unwrap();
    let created = create(dir.path(), FILE, CAMPAIGN, SIM).unwrap();
    let ids = vec!["person-000".to_string(), "person-002".to_string()];
    let plan = preview(dir.path(), FILE, CAMPAIGN, SIM, &created.id, &ids).unwrap();
    assert!(plan.iter().all(|p| p.destination_billet_id.is_some()));
    assert_ne!(plan[0].destination_billet_id, plan[1].destination_billet_id);
    let db = Database::open(&dir.path().join(FILE)).unwrap();
    db.transaction(|tx| {tx.connection().execute_batch("CREATE TRIGGER fail_second_transfer BEFORE INSERT ON personnel_assignment_history WHEN NEW.person_id='person-002' BEGIN SELECT RAISE(ABORT,'test failure'); END;")?;Ok(())}).unwrap();
    let selections: Vec<_> = plan
        .iter()
        .map(|p| Selection {
            person_id: p.person_id.clone(),
            expected_billet_id: p.expected_billet_id.clone(),
        })
        .collect();
    assert!(transfer(dir.path(), FILE, CAMPAIGN, SIM, &created.id, &selections).is_err());
    for id in ids {
        assert_eq!(db.person_assignment(CAMPAIGN, &id).unwrap(), None);
        assert!(db
            .assignment_history(CAMPAIGN, &id, 0, 20)
            .unwrap()
            .is_empty());
    }
}

#[test]
fn limited_capacity_moves_only_the_person_who_fits() {
    let dir = tempfile::tempdir().unwrap();
    crate::development::military::create_unassigned(dir.path(), FILE).unwrap();
    let db = Database::open(&dir.path().join(FILE)).unwrap();
    let country = db
        .countries(CAMPAIGN)
        .unwrap()
        .into_iter()
        .find(|c| c.controller == "player")
        .unwrap();
    let mut catalog = crate::formation::templates::parse_formation_catalog(
        crate::formation::templates::BUILTIN_CATALOG,
    )
    .unwrap();
    for template in &mut catalog {
        template.id = format!("single-{}", template.id);
        template
            .billets
            .retain(|b| template.kind == "team" && b.role == "rifleman");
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
                country_id: country.id.clone(),
                root_id: "single".into(),
                name: "Single vacancy".into(),
                template_id: "single-infantry-rifle-battalion".into(),
                revision: 1,
            },
            &serde_json::to_string(&catalog)?,
        )
    })
    .unwrap();
    let ids = vec!["person-002".to_string(), "person-000".to_string()];
    let plan = preview(dir.path(), FILE, CAMPAIGN, SIM, "single", &ids).unwrap();
    assert_eq!(plan[0].person_id, "person-000");
    assert!(plan[0].destination_billet_id.is_some());
    assert!(plan[1].destination_billet_id.is_none());
    let selections = vec![
        Selection {
            person_id: "person-000".into(),
            expected_billet_id: None,
        },
        Selection {
            person_id: "person-002".into(),
            expected_billet_id: None,
        },
    ];
    let outcome = transfer(dir.path(), FILE, CAMPAIGN, SIM, "single", &selections).unwrap();
    assert_eq!(
        outcome
            .iter()
            .filter(|p| p.destination_billet_id.is_some())
            .count(),
        1
    );
    assert_eq!(db.person_assignment(CAMPAIGN, "person-002").unwrap(), None);
    let invalid = preview(dir.path(), FILE, CAMPAIGN, SIM, "missing", &ids);
    assert!(invalid.is_err());
}

#[test]
fn qualification_and_country_checks_are_enforced_by_commands() {
    let dir = tempfile::tempdir().unwrap();
    crate::development::military::create_unassigned(dir.path(), FILE).unwrap();
    let target = create(dir.path(), FILE, CAMPAIGN, SIM).unwrap();
    let recruit = preview(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        &target.id,
        &["fixture-recruit-0".into()],
    )
    .unwrap();
    assert!(recruit[0]
        .reason
        .as_ref()
        .unwrap()
        .contains("Basic Training"));
    assert!(recruit[0].destination_billet_id.is_none());
    let db = Database::open(&dir.path().join(FILE)).unwrap();
    db.transaction(|tx| {
        tx.connection().execute("UPDATE military_service SET country_id='foreign' WHERE person_id='person-002' AND campaign_id=?1",[CAMPAIGN])?;
        tx.create_formation_tree(&CreateFormationTree {campaign_id:CAMPAIGN.into(),country_id:"foreign".into(),root_id:"enemy".into(),name:"Enemy".into(),template_id:"infantry-rifle-battalion".into(),revision:1})?;
        Ok(())
    }).unwrap();
    assert!(preview(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        "enemy",
        &["person-000".into()]
    )
    .is_err());
    assert!(transfer(
        dir.path(),
        FILE,
        CAMPAIGN,
        SIM,
        &target.id,
        &[
            Selection {
                person_id: "person-000".into(),
                expected_billet_id: None
            },
            Selection {
                person_id: "person-002".into(),
                expected_billet_id: None
            }
        ]
    )
    .is_err());
    assert_eq!(db.person_assignment(CAMPAIGN, "person-000").unwrap(), None);
    assert!(create(dir.path(), "../outside.sqlite", CAMPAIGN, SIM).is_err());
    assert!(create(dir.path(), "campaign-missing.sqlite", CAMPAIGN, SIM).is_err());
    assert!(!dir.path().join("campaign-missing.sqlite").exists());
}
