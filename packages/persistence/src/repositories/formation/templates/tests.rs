use super::super::{tests::setup, ReparentFormation};
use super::*;
fn request(id: &str, template: &str) -> CreateFormationTree {
    CreateFormationTree {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        root_id: id.into(),
        name: id.into(),
        template_id: template.into(),
        revision: 1,
    }
}
#[test]
fn company_creation_persists_each_team_billet_and_snapshot_without_people() {
    let fixture = setup();
    let db = fixture.database();
    let tree = db
        .create_formation_tree(&request("company", "infantry-rifle-company"))
        .unwrap();
    assert_eq!(tree.formations.len(), 31);
    assert_eq!(tree.billets.len(), 85);
    assert_eq!(
        tree.formations
            .iter()
            .filter(|f| f.kind == FormationKind::Team)
            .count(),
        18
    );
    let reopened = Database::open(fixture.path()).unwrap();
    assert_eq!(reopened.formations("campaign", "home").unwrap().len(), 31);
    for formation in &tree.formations {
        let billets = reopened
            .formation_billets("campaign", &formation.id)
            .unwrap();
        assert_eq!(billets.len(), formation.target_personnel.unwrap() as usize);
        assert!(formation.leader_id.is_none());
        assert!(reopened
            .formation_template("campaign", &formation.id)
            .unwrap()
            .is_some());
    }
    assert!(reopened
        .formation_billets("other", "company")
        .unwrap()
        .is_empty());
    let people: u32 = db
        .connection
        .lock()
        .unwrap()
        .query_row("SELECT count(*) FROM person", [], |r| r.get(0))
        .unwrap();
    assert_eq!(people, 1); // Existing leader fixture only.
}
#[test]
fn errors_and_outer_rollback_leave_no_partial_tree_even_when_caught() {
    let fixture = setup();
    let db = fixture.database();
    db.create_formation_tree(&request("taken/child/0", "infantry-recruit-squad"))
        .unwrap();
    db.transaction(|tx| {
        assert!(tx
            .create_formation_tree(&request("taken", "infantry-rifle-squad"))
            .is_err());
        assert!(tx.formation("campaign", "taken")?.is_none());
        Ok(())
    })
    .unwrap();
    let result: PersistenceResult<()> = db.transaction(|tx| {
        tx.create_formation_tree(&request("rolled-back", "infantry-rifle-company"))?;
        Err("rollback".into())
    });
    assert!(result.is_err());
    assert!(db.formation("campaign", "rolled-back").unwrap().is_none());
    assert_eq!(db.formations("campaign", "home").unwrap().len(), 1);
}
#[test]
fn templates_enforce_compatible_transfers_and_teams_cannot_detach() {
    let fixture = setup();
    let db = fixture.database();
    db.create_formation_tree(&request("a", "infantry-rifle-platoon"))
        .unwrap();
    db.create_formation_tree(&request("b", "infantry-rifle-platoon"))
        .unwrap();
    db.create_formation_tree(&request("recruits", "infantry-recruit-squad"))
        .unwrap();
    db.reparent_formation(&ReparentFormation {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        formation_id: "a/child/0".into(),
        expected_parent_id: Some("a".into()),
        parent_id: Some("b".into()),
    })
    .unwrap();
    assert!(db
        .reparent_formation(&ReparentFormation {
            campaign_id: "campaign".into(),
            country_id: "home".into(),
            formation_id: "a/child/0/child/0".into(),
            expected_parent_id: Some("a/child/0".into()),
            parent_id: None
        })
        .is_err());
    assert!(db
        .reparent_formation(&ReparentFormation {
            campaign_id: "campaign".into(),
            country_id: "home".into(),
            formation_id: "recruits".into(),
            expected_parent_id: None,
            parent_id: Some("b".into())
        })
        .is_err());
}
#[test]
fn changed_catalog_does_not_rewrite_existing_snapshots() {
    let fixture = setup();
    let db = fixture.database();
    db.create_formation_tree(&request("original", "infantry-recruit-squad"))
        .unwrap();
    let mut value: serde_json::Value = serde_json::from_str(BUILTIN_CATALOG).unwrap();
    value[5]["billets"][0]["count"] = 3.into();
    assert!(db
        .transaction(|tx| tx.create_formation_tree_from_catalog(
            &request("bad-revision", "infantry-recruit-squad"),
            &value.to_string()
        ))
        .is_err());
    value[5]["revision"] = 2.into();
    let mut next = request("new", "infantry-recruit-squad");
    next.revision = 2;
    db.transaction(|tx| tx.create_formation_tree_from_catalog(&next, &value.to_string()))
        .unwrap();
    assert_eq!(
        db.formation_billets("campaign", "original").unwrap().len(),
        9
    );
    assert_eq!(db.formation_billets("campaign", "new").unwrap().len(), 3);
    assert_eq!(
        db.formation_template("campaign", "original")
            .unwrap()
            .unwrap()
            .billets[0]
            .count,
        9
    );
}
#[test]
fn malformed_catalogs_and_unsupported_roots_are_rejected_without_mutation() {
    let fixture = setup();
    let db = fixture.database();
    for json in ["[]", "{}", "null", "[{\"unknown\":true}]"] {
        assert!(db
            .transaction(|tx| tx.create_formation_tree_from_catalog(
                &request("invalid", "infantry-rifle-squad"),
                json
            ))
            .is_err());
    }
    let original: serde_json::Value = serde_json::from_str(BUILTIN_CATALOG).unwrap();
    for (path, value) in [
        ("kind", "brigade"),
        ("militaryType", "armor"),
        ("purpose", "unknown"),
    ] {
        let mut candidate = original.clone();
        candidate[0][path] = value.into();
        assert!(parse_formation_catalog(&candidate.to_string()).is_err());
    }
    let mut recursive = original.clone();
    recursive[1]["children"][0]["templateId"] = "infantry-rifle-squad".into();
    assert!(parse_formation_catalog(&recursive.to_string()).is_err());
    assert!(db
        .create_formation_tree(&request("team", "infantry-rifle-team"))
        .is_err());
    assert!(db.formations("campaign", "home").unwrap().is_empty());
}

#[test]
fn migration_preserves_legacy_hierarchy_and_does_not_invent_billets() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("legacy.sqlite");
    let connection = rusqlite::Connection::open(&path).unwrap();
    connection
        .pragma_update(None, "foreign_keys", true)
        .unwrap();
    let migrations = [
        (
            "schema_migrations",
            include_str!("../../../../migrations/0001_schema_migrations.sql"),
        ),
        (
            "campaign",
            include_str!("../../../../migrations/0002_campaign.sql"),
        ),
        (
            "country",
            include_str!("../../../../migrations/0003_country.sql"),
        ),
        (
            "geography",
            include_str!("../../../../migrations/0004_geography.sql"),
        ),
        (
            "person",
            include_str!("../../../../migrations/0005_person.sql"),
        ),
        (
            "person_death",
            include_str!("../../../../migrations/0006_person_death.sql"),
        ),
        (
            "person_service",
            include_str!("../../../../migrations/0007_person_service.sql"),
        ),
        (
            "formation",
            include_str!("../../../../migrations/0008_formation.sql"),
        ),
    ];
    for (index, (name, sql)) in migrations.iter().enumerate() {
        connection.execute_batch(sql).unwrap();
        connection
            .execute(
                "INSERT INTO schema_migrations(version,name,sql) VALUES(?1,?2,?3)",
                params![index as u32 + 1, name, sql.replace("\r\n", "\n")],
            )
            .unwrap();
    }
    drop(connection);
    let db = Database::open(&path).unwrap();
    db.transaction(|tx| {
        tx.insert_campaign(&crate::campaign::CampaignRecord { id:"campaign".into(),name:"old".into(),seed:1,game_time_minutes:18408960,schema_version:8,simulation_version:"simulation-v1".into(),status:"active".into() })?;
        tx.insert_country(&crate::country::CountryRecord { id:"home".into(),campaign_id:"campaign".into(),name:"home".into(),controller:"ai".into(),government_id:None,procurement_balance_minor:0 })?;
        // Old repository rows predate the snapshot table.
        tx.connection().execute_batch("INSERT INTO formation(id,campaign_id,country_id,name,kind,purpose,target_children) VALUES ('parent','campaign','home','parent','platoon','operational',4); INSERT INTO formation(id,campaign_id,country_id,name,kind,purpose,parent_id,target_personnel,target_children) VALUES ('old-squad','campaign','home','old','squad','operational','parent',9,0)")?;
        Ok(())
    }).unwrap();
    let before = db.formations("campaign", "home").unwrap();
    db.migrate().unwrap();
    assert_eq!(db.formations("campaign", "home").unwrap(), before);
    assert!(db
        .formation_template("campaign", "old-squad")
        .unwrap()
        .is_none());
    assert!(db
        .formation_billets("campaign", "old-squad")
        .unwrap()
        .is_empty());
    db.migrate().unwrap();
    let violation: Option<String> = db
        .connection
        .lock()
        .unwrap()
        .query_row("PRAGMA foreign_key_check", [], |r| r.get(0))
        .optional()
        .unwrap();
    assert_eq!(violation, None);
}

#[test]
fn authored_squad_variants_need_no_new_formation_code_and_preserve_compatibility() {
    let fixture = setup();
    let db = fixture.database();
    db.create_formation_tree(&request("standard", "infantry-rifle-squad"))
        .unwrap();
    for riflemen in 1..=4u32 {
        let mut value: serde_json::Value = serde_json::from_str(BUILTIN_CATALOG).unwrap();
        let revision = riflemen + 1;
        value[0]["revision"] = revision.into();
        value[0]["billets"][3]["count"] = riflemen.into();
        value[1]["revision"] = revision.into();
        value[1]["children"][0]["revision"] = revision.into();
        value[1]["compatibleChildren"][0]["revision"] = revision.into();
        // Keep only this self-contained squad catalog so old parent revisions cannot dangle.
        let variant = serde_json::json!([value[0], value[1]]).to_string();
        let mut next = request(&format!("variant-{riflemen}"), "infantry-rifle-squad");
        next.revision = revision;
        let tree = db
            .transaction(|tx| tx.create_formation_tree_from_catalog(&next, &variant))
            .unwrap();
        assert_eq!(tree.billets.len(), (1 + 2 * (3 + riflemen)) as usize);
        assert!(db
            .reparent_formation(&ReparentFormation {
                campaign_id: "campaign".into(),
                country_id: "home".into(),
                formation_id: format!("variant-{riflemen}/child/0"),
                expected_parent_id: Some(next.root_id),
                parent_id: Some("standard".into())
            })
            .is_err());
    }
    assert_eq!(
        db.formation_billets("campaign", "standard/child/0")
            .unwrap()
            .len(),
        4
    );
}

#[test]
fn accepted_alternatives_are_not_extra_default_children() {
    let fixture = setup();
    let db = fixture.database();
    let original: serde_json::Value = serde_json::from_str(BUILTIN_CATALOG).unwrap();
    let team = original[0].clone();
    let mut alternate = team.clone();
    alternate["id"] = "infantry-alternate-team".into();
    alternate["billets"][3]["count"] = 2.into();
    let mut squad = original[1].clone();
    squad["compatibleChildren"]
        .as_array_mut()
        .unwrap()
        .push(serde_json::json!({"templateId":"infantry-alternate-team","revision":1}));
    let mut alternate_squad = original[1].clone();
    alternate_squad["id"] = "infantry-alternate-squad".into();
    alternate_squad["children"][0]["templateId"] = "infantry-alternate-team".into();
    alternate_squad["compatibleChildren"][0]["templateId"] = "infantry-alternate-team".into();
    let catalog = serde_json::json!([team, alternate, squad, alternate_squad]).to_string();
    let standard = db
        .transaction(|tx| {
            tx.create_formation_tree_from_catalog(
                &request("standard", "infantry-rifle-squad"),
                &catalog,
            )
        })
        .unwrap();
    assert_eq!(standard.formations.len(), 3);
    assert_eq!(standard.billets.len(), 9);
    db.transaction(|tx| {
        tx.create_formation_tree_from_catalog(
            &request("alternate", "infantry-alternate-squad"),
            &catalog,
        )
    })
    .unwrap();
    db.reparent_formation(&ReparentFormation {
        campaign_id: "campaign".into(),
        country_id: "home".into(),
        formation_id: "alternate/child/0".into(),
        expected_parent_id: Some("alternate".into()),
        parent_id: Some("standard".into()),
    })
    .unwrap();
    assert_eq!(
        db.formation_billets("campaign", "alternate/child/0")
            .unwrap()
            .len(),
        5
    );
}
