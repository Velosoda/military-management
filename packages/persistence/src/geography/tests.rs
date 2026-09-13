use super::*;
use crate::{campaign::CampaignRecord, country::CountryRecord};
fn setup(db: &Database, campaign: &str, country: &str) {
    db.migrate().unwrap();
    db.transaction(|tx| {
        tx.insert_campaign(&CampaignRecord {
            id: campaign.into(),
            name: "Campaign".into(),
            seed: 42,
            game_time_minutes: 18408960,
            schema_version: crate::migrations::latest_version(),
            simulation_version: "simulation-v1".into(),
            status: "active".into(),
        })?;
        tx.insert_country(&CountryRecord {
            id: country.into(),
            campaign_id: campaign.into(),
            name: "Country".into(),
            controller: "player".into(),
            government_id: None,
            procurement_balance_minor: -12500,
        })
    })
    .unwrap();
}
fn layout() -> CountryLayoutRecord {
    CountryLayoutRecord {
        campaign_id: "campaign".into(),
        country_id: "country".into(),
        region_columns: 2,
        region_rows: 2,
        sector_columns: 3,
        sector_rows: 3,
    }
}
fn region() -> RegionRecord {
    RegionRecord {
        id: "r".into(),
        campaign_id: "campaign".into(),
        country_id: "country".into(),
        name: "Region".into(),
        column: 0,
        row: 0,
    }
}
fn sector() -> SectorRecord {
    SectorRecord {
        id: "s".into(),
        campaign_id: "campaign".into(),
        region_id: "r".into(),
        name: "Sector".into(),
        column: 0,
        row: 0,
    }
}

#[test]
fn world_02_t02_default_grid_round_trips_and_reads_in_spatial_order() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("save.sqlite");
    let db = Database::open(&path).unwrap();
    setup(&db, "campaign", "country");
    db.transaction(|tx| {
        tx.insert_country_layout(&layout())?;
        // Insert in reverse order to verify that reads do not depend on insertion order.
        for y in (0..2).rev() {
            for x in (0..2).rev() {
                let r = RegionRecord {
                    id: format!("r-{y}-{x}"),
                    column: x,
                    row: y,
                    ..region()
                };
                tx.insert_region(&r)?;
                for sy in (0..3).rev() {
                    for sx in (0..3).rev() {
                        tx.insert_sector(&SectorRecord {
                            id: format!("{}-s-{sy}-{sx}", r.id),
                            region_id: r.id.clone(),
                            column: sx,
                            row: sy,
                            ..sector()
                        })?;
                    }
                }
            }
        }
        let result = tx.country_geography("campaign", "country")?.unwrap();
        assert_eq!(result.regions.len(), 4);
        assert_eq!(result.sectors.len(), 36);
        Ok(())
    })
    .unwrap();
    let expected = db
        .country_geography("campaign", "country")
        .unwrap()
        .unwrap();
    assert_eq!(expected.regions[0].id, "r-0-0");
    assert_eq!(expected.regions[3].id, "r-1-1");
    assert_eq!(expected.sectors[0].id, "r-0-0-s-0-0");
    assert_eq!(expected.sectors[35].id, "r-1-1-s-2-2");
    drop(db);
    let before = std::fs::read(&path).unwrap();
    let db = Database::open_read_only(&path).unwrap();
    assert_eq!(
        db.country_geography("campaign", "country").unwrap(),
        Some(expected)
    );
    assert_eq!(db.country_geography("other", "country").unwrap(), None);
    assert_eq!(db.country_geography("campaign", "other").unwrap(), None);
    assert_eq!(std::fs::read(&path).unwrap(), before);
}

#[test]
fn world_02_t02_custom_dimensions_and_campaigns_are_independent() {
    let dir = tempfile::tempdir().unwrap();
    for campaign in ["campaign", "other"] {
        let db = Database::open(&dir.path().join(format!("{campaign}.sqlite"))).unwrap();
        setup(&db, campaign, "country");
        let custom = CountryLayoutRecord {
            campaign_id: campaign.into(),
            region_columns: 5,
            region_rows: 1,
            sector_columns: 2,
            sector_rows: 4,
            ..layout()
        };
        db.transaction(|tx| {
            tx.insert_country_layout(&custom)?;
            tx.insert_region(&RegionRecord {
                campaign_id: campaign.into(),
                column: 4,
                ..region()
            })?;
            tx.insert_sector(&SectorRecord {
                campaign_id: campaign.into(),
                column: 1,
                row: 3,
                ..sector()
            })
        })
        .unwrap();
        assert_eq!(
            db.country_geography(campaign, "country")
                .unwrap()
                .unwrap()
                .layout,
            custom
        );
        assert!(db
            .country_geography("missing", "country")
            .unwrap()
            .is_none());
    }
}

#[test]
fn world_02_t02_invalid_hierarchy_overlaps_and_partial_inserts_are_rejected() {
    let dir = tempfile::tempdir().unwrap();
    let db = Database::open(&dir.path().join("save.sqlite")).unwrap();
    setup(&db, "campaign", "country");
    assert!(db.transaction(|tx| tx.insert_region(&region())).is_err());
    assert!(db
        .transaction(|tx| tx.insert_country_layout(&CountryLayoutRecord {
            campaign_id: "other".into(),
            ..layout()
        }))
        .is_err());
    assert!(db
        .transaction(|tx| tx.insert_country_layout(&CountryLayoutRecord {
            region_rows: 0,
            ..layout()
        }))
        .is_err());
    db.transaction(|tx| tx.insert_country_layout(&layout()))
        .unwrap();
    assert!(db
        .transaction(|tx| tx.insert_country_layout(&layout()))
        .is_err());
    for invalid in [
        RegionRecord {
            campaign_id: "other".into(),
            ..region()
        },
        RegionRecord {
            country_id: "missing".into(),
            ..region()
        },
        RegionRecord {
            column: 2,
            ..region()
        },
        RegionRecord { row: 2, ..region() },
        RegionRecord {
            name: "\t".into(),
            ..region()
        },
    ] {
        assert!(db.transaction(|tx| tx.insert_region(&invalid)).is_err());
    }
    assert!(db
        .transaction(|tx| {
            tx.insert_region(&region())?;
            tx.insert_sector(&SectorRecord { row: 3, ..sector() })
        })
        .is_err());
    assert!(db
        .country_geography("campaign", "country")
        .unwrap()
        .unwrap()
        .regions
        .is_empty());
    db.transaction(|tx| {
        tx.insert_region(&region())?;
        tx.insert_sector(&sector())
    })
    .unwrap();
    for invalid in [
        RegionRecord {
            column: 1,
            ..region()
        },
        RegionRecord {
            id: "overlap".into(),
            ..region()
        },
    ] {
        assert!(db.transaction(|tx| tx.insert_region(&invalid)).is_err());
    }
    for invalid in [
        SectorRecord {
            id: "overlap".into(),
            ..sector()
        },
        SectorRecord {
            column: 1,
            ..sector()
        },
        SectorRecord {
            campaign_id: "other".into(),
            ..sector()
        },
        SectorRecord {
            region_id: "missing".into(),
            ..sector()
        },
        SectorRecord {
            column: 3,
            ..sector()
        },
        SectorRecord {
            name: "bad\0name".into(),
            ..sector()
        },
    ] {
        assert!(db.transaction(|tx| tx.insert_sector(&invalid)).is_err());
    }
    assert_eq!(
        db.country_geography("campaign", "country")
            .unwrap()
            .unwrap()
            .sectors,
        vec![sector()]
    );
}

#[test]
fn world_02_t02_sql_preserves_fixed_geography_and_parent_integrity() {
    let dir = tempfile::tempdir().unwrap();
    let db = Database::open(&dir.path().join("save.sqlite")).unwrap();
    setup(&db, "campaign", "country");
    db.transaction(|tx| {
        tx.insert_country_layout(&layout())?;
        tx.insert_region(&region())?;
        tx.insert_sector(&sector())
    })
    .unwrap();
    let connection = db.connection.lock().unwrap();
    for sql in [
        "UPDATE country_layout SET region_columns=5",
        "UPDATE region SET country_id='other'",
        "UPDATE region SET grid_column=1",
        "UPDATE region SET id='changed'",
        "UPDATE sector SET region_id='other'",
        "UPDATE sector SET grid_row=1",
        "UPDATE sector SET id='changed'",
        "DELETE FROM region",
        "DELETE FROM country_layout",
        "DELETE FROM country",
        "INSERT INTO region VALUES ('bad','campaign','country','Bad',-1,0)",
        "INSERT INTO sector VALUES ('bad','campaign','r','Bad',0.5,0)",
        "UPDATE sector SET name=''",
    ] {
        assert!(connection.execute(sql, []).is_err(), "{sql}");
    }
    drop(connection);
    assert_eq!(
        db.country_geography("campaign", "country")
            .unwrap()
            .unwrap()
            .regions,
        vec![region()]
    );
}
