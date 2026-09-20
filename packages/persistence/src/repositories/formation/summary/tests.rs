use super::*;
use crate::formation::{
    assignment::{AssignPerson, AssignmentQualifications, CommandCategory},
    tests::{formation, setup},
    CreateFormationTree, ReparentFormation,
};
use crate::person::PersonRecord;

struct MockEvidence;
impl AssignmentQualifications for MockEvidence {
    fn has_completed_certificate(
        &self,
        person: &PersonRecord,
        course: &str,
    ) -> PersistenceResult<bool> {
        Ok(person.campaign_id == "campaign" && course == "basic_training")
    }
    fn eligible_command_rank(
        &self,
        _: &PersonRecord,
        _: CommandCategory,
    ) -> PersistenceResult<bool> {
        Ok(true)
    }
}
fn create(db: &Database, id: &str, template: &str) {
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
fn assign(id: &str, from: Option<&str>, to: &str) -> AssignPerson {
    AssignPerson {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        person_id: id.into(),
        expected_billet_id: from.map(str::to_owned),
        billet_id: Some(to.into()),
        reason: "Summary fixture".into(),
    }
}
fn find(rows: &[FormationSummary], id: &str) -> FormationSummary {
    rows.iter().find(|s| s.formation.id == id).unwrap().clone()
}

#[test]
fn empty_company_has_real_slots_and_command_vacancies_without_fake_readiness() {
    let fixture = setup();
    let db = fixture.database();
    assert!(db
        .formation_summaries("campaign", "home")
        .unwrap()
        .is_empty());
    create(db, "company", "infantry-rifle-company");
    let rows = db.formation_summaries("campaign", "home").unwrap();
    let company = find(&rows, "company");
    assert_eq!(company.direct.slots, Some(1));
    assert_eq!(company.total.slots, Some(85));
    assert_eq!(company.total.vacancies, Some(85));
    assert_eq!(company.total.command_slots, Some(31));
    assert_eq!(company.total.vacant_command_slots, Some(31));
    assert_eq!(company.child_count, 3);
    assert_eq!(company.descendant_count, 30);
    assert_eq!(company.staffing_status, StaffingStatus::Empty);
    assert_eq!(company.inventory, InventorySummary::Unavailable);
    assert!(company.formation.location_cell_id.is_none());
    assert!(db
        .formation_summaries("campaign", "other")
        .unwrap()
        .is_empty());
    assert!(db
        .formation_summaries("elsewhere", "home")
        .unwrap()
        .is_empty());
    assert!(rows
        .windows(2)
        .all(|w| w[0].formation.id < w[1].formation.id));
}

#[test]
fn seven_of_nine_counts_the_squad_leader_once_and_survives_reopen() {
    let fixture = setup();
    let db = fixture.database();
    create(db, "squad", "infantry-rifle-squad");
    let prototype = db.person("campaign", "leader").unwrap().unwrap();
    let billets = [
        "squad/billet/0",
        "squad/child/0/billet/0",
        "squad/child/0/billet/1",
        "squad/child/0/billet/2",
        "squad/child/0/billet/3",
        "squad/child/1/billet/1",
        "squad/child/1/billet/2",
    ];
    db.transaction(|tx| {
        for (index, billet) in billets.iter().enumerate() {
            let mut soldier = prototype.clone();
            soldier.id = format!("person-{index}");
            tx.insert_person(&soldier)?;
            tx.assign_person(&assign(&soldier.id, None, billet), &MockEvidence)?;
        }
        let rows = tx.formation_summaries("campaign", "home")?;
        assert_eq!(find(&rows, "squad").total.assigned, 7);
        Ok(())
    })
    .unwrap();
    let reopened = Database::open(fixture.path()).unwrap();
    let rows = reopened.formation_summaries("campaign", "home").unwrap();
    let squad = find(&rows, "squad");
    assert_eq!(squad.direct.assigned, 1);
    assert_eq!(squad.total.assigned, 7);
    assert_eq!(squad.total.slots, Some(9));
    assert_eq!(squad.total.vacancies, Some(2));
    assert_eq!(squad.total.vacant_command_slots, Some(1));
    assert_eq!(squad.formation.leader_id.as_deref(), Some("person-0"));
    assert_eq!(squad.staffing_status, StaffingStatus::Understaffed);
    assert_eq!(
        find(&rows, "squad/child/0").staffing_status,
        StaffingStatus::Full
    );
    assert_eq!(find(&rows, "squad/child/1").total.assigned, 2);
}

#[test]
fn transfers_and_reparenting_update_only_affected_totals_without_cached_rosters() {
    let fixture = setup();
    let db = fixture.database();
    create(db, "a", "infantry-rifle-platoon");
    create(db, "z", "infantry-rifle-platoon");
    let old = "a/child/0/child/0/billet/3";
    let new = "z/child/0/child/0/billet/3";
    db.assign_person(&assign("leader", None, old), &MockEvidence)
        .unwrap();
    let rows = db.formation_summaries("campaign", "home").unwrap();
    assert_eq!(find(&rows, "a").total.assigned, 1);
    assert_eq!(find(&rows, "z").total.assigned, 0);
    db.assign_person(&assign("leader", Some(old), new), &MockEvidence)
        .unwrap();
    let rows = db.formation_summaries("campaign", "home").unwrap();
    assert_eq!(find(&rows, "a").total.assigned, 0);
    assert_eq!(find(&rows, "z").total.assigned, 1);
    db.reparent_formation(&ReparentFormation {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        formation_id: "z/child/0".into(),
        expected_parent_id: Some("z".into()),
        parent_id: Some("a".into()),
    })
    .unwrap();
    let rows = db.formation_summaries("campaign", "home").unwrap();
    assert_eq!(find(&rows, "a").total.assigned, 1);
    assert_eq!(find(&rows, "z").total.assigned, 0);
    assert_eq!(find(&rows, "a").total.slots, Some(37));
    assert_eq!(find(&rows, "z").total.slots, Some(19));
    assert_eq!(find(&rows, "a").child_count, 4);
}

#[test]
fn legacy_targets_and_leader_references_do_not_invent_billets_or_rosters() {
    let fixture = setup();
    let db = fixture.database();
    db.transaction(|tx| {
        tx.insert_formation(&formation("platoon", "platoon", None))?;
        let mut squad = formation("old", "squad", Some("platoon"));
        squad.leader_id = Some("leader".into());
        tx.insert_formation(&squad)
    })
    .unwrap();
    let rows = db.formation_summaries("campaign", "home").unwrap();
    let squad = find(&rows, "old");
    assert_eq!(squad.formation.target_personnel, Some(9));
    assert_eq!(squad.formation.leader_id.as_deref(), Some("leader"));
    assert_eq!(squad.total.assigned, 0);
    assert_eq!(squad.total.slots, None);
    assert_eq!(squad.total.vacancies, None);
    assert_eq!(squad.staffing_status, StaffingStatus::Unknown);
    assert_eq!(find(&rows, "platoon").total.command_slots, None);
}

#[test]
fn summary_reads_do_not_write_and_transaction_rollback_restores_totals() {
    let fixture = setup();
    let db = fixture.database();
    create(db, "squad", "infantry-recruit-squad");
    let before = db.formation_summaries("campaign", "home").unwrap();
    let changes = db.connection.lock().unwrap().total_changes();
    assert_eq!(db.formation_summaries("campaign", "home").unwrap(), before);
    assert_eq!(db.connection.lock().unwrap().total_changes(), changes);
    let result: PersistenceResult<()> = db.transaction(|tx| {
        tx.assign_person(&assign("leader", None, "squad/billet/0"), &MockEvidence)?;
        assert_eq!(
            find(&tx.formation_summaries("campaign", "home")?, "squad")
                .total
                .assigned,
            1
        );
        Err("rollback".into())
    });
    assert!(result.is_err());
    assert_eq!(db.formation_summaries("campaign", "home").unwrap(), before);
}

#[test]
fn aggregation_rejects_corrupt_cycles_and_handles_zero_positions_and_unknown_counts() {
    let mut counts = StaffingCounts {
        assigned: 0,
        slots: Some(0),
        vacancies: Some(0),
        command_slots: Some(0),
        vacant_command_slots: Some(0),
    };
    assert_eq!(staffing_status(&counts), StaffingStatus::NoPositions);
    merge_counts(&mut counts, &StaffingCounts::default()).unwrap();
    assert_eq!(counts.slots, None);
    assert!(add_known(Some(u64::MAX), Some(1)).is_err());
    let f = formation("cycle", "squad", Some("cycle"));
    let summary = FormationSummary {
        formation: f,
        child_count: 0,
        descendant_count: 0,
        direct: counts.clone(),
        total: counts.clone(),
        staffing_status: StaffingStatus::Unknown,
        inventory: InventorySummary::Unavailable,
    };
    let mut map = BTreeMap::from([("cycle".into(), summary)]);
    assert!(add_to_ancestors(&mut map, "cycle", Some("cycle".into()), &counts).is_err());
    assert!(add_to_ancestors(&mut map, "cycle", Some("missing".into()), &counts).is_err());
}
