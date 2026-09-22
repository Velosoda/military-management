use crate::PersistenceResult;
use rusqlite::{Connection, TransactionBehavior};

#[derive(Clone, Copy)]
struct Migration {
    version: u32,
    name: &'static str,
    sql: &'static str,
}

const MIGRATIONS: &[Migration] = &[
    Migration {
        version: 1,
        name: "schema_migrations",
        sql: include_str!("../../migrations/0001_schema_migrations.sql"),
    },
    Migration {
        version: 2,
        name: "campaign",
        sql: include_str!("../../migrations/0002_campaign.sql"),
    },
    Migration {
        version: 3,
        name: "country",
        sql: include_str!("../../migrations/0003_country.sql"),
    },
    Migration {
        version: 4,
        name: "geography",
        sql: include_str!("../../migrations/0004_geography.sql"),
    },
    Migration {
        version: 5,
        name: "person",
        sql: include_str!("../../migrations/0005_person.sql"),
    },
    Migration {
        version: 6,
        name: "person_death",
        sql: include_str!("../../migrations/0006_person_death.sql"),
    },
    Migration {
        version: 7,
        name: "person_service",
        sql: include_str!("../../migrations/0007_person_service.sql"),
    },
    Migration {
        version: 8,
        name: "formation",
        sql: include_str!("../../migrations/0008_formation.sql"),
    },
    Migration {
        version: 9,
        name: "formation_templates",
        sql: include_str!("../../migrations/0009_formation_templates.sql"),
    },
    Migration {
        version: 10,
        name: "personnel_assignment",
        sql: include_str!("../../migrations/0010_personnel_assignment.sql"),
    },
    Migration {
        version: 11,
        name: "training_certificate",
        sql: include_str!("../../migrations/0011_training_certificate.sql"),
    },
    Migration {
        version: 12,
        name: "scenario_origin",
        sql: include_str!("../../migrations/0012_scenario_origin.sql"),
    },
];

pub(crate) fn latest_version() -> u32 {
    MIGRATIONS.last().map_or(0, |migration| migration.version)
}

pub(crate) fn migrate(connection: &mut Connection) -> PersistenceResult<u32> {
    apply(connection, MIGRATIONS)
}

pub(crate) fn schema_version(connection: &Connection) -> PersistenceResult<u32> {
    inspect(connection, MIGRATIONS)
}

fn inspect(connection: &Connection, migrations: &[Migration]) -> PersistenceResult<u32> {
    for (index, migration) in migrations.iter().enumerate() {
        if migration.version as usize != index + 1 {
            return Err("Migration catalog must be ordered and contiguous from version 1".into());
        }
    }
    let exists: bool = connection.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE name = 'schema_migrations')",
        [],
        |row| row.get(0),
    )?;
    if !exists {
        return Ok(0);
    }
    let mut statement =
        connection.prepare("SELECT version, name, sql FROM schema_migrations ORDER BY version")?;
    let rows = statement.query_map([], |row| {
        Ok((
            row.get::<_, u32>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
        ))
    })?;
    let mut version = 0;
    for row in rows {
        let (stored_version, name, sql) = row?;
        if stored_version != version + 1 {
            return Err("Migration history has a gap or invalid version".into());
        }
        let expected = migrations
            .get(version as usize)
            .ok_or("Database schema is newer than this application supports")?;
        if name != expected.name || sql.replace("\r\n", "\n") != expected.sql.replace("\r\n", "\n")
        {
            return Err(format!("Applied migration {stored_version} differs from the embedded migration; do not edit applied migrations").into());
        }
        version = stored_version;
    }
    if version == 0 {
        return Err(
            "Migration history exists but is empty; refusing to adopt an untracked schema".into(),
        );
    }
    Ok(version)
}

fn apply(connection: &mut Connection, migrations: &[Migration]) -> PersistenceResult<u32> {
    // Serialize writers before reading the history, including independent app instances.
    let transaction = connection.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let version = apply_pending(&transaction, migrations)?;
    transaction.commit()?;
    Ok(version)
}

fn apply_pending(connection: &Connection, migrations: &[Migration]) -> PersistenceResult<u32> {
    let current = inspect(connection, migrations)?;
    for migration in migrations.iter().skip(current as usize) {
        connection.execute_batch(migration.sql)?;
        let has_campaign: bool = connection.query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table' AND name='campaign')",
            [],
            |row| row.get(0),
        )?;
        if has_campaign {
            connection.execute(
                "UPDATE campaign SET schema_version = ?1",
                [migration.version],
            )?;
        }
        connection.execute(
            "INSERT INTO schema_migrations (version, name, sql) VALUES (?1, ?2, ?3)",
            rusqlite::params![
                migration.version,
                migration.name,
                migration.sql.replace("\r\n", "\n")
            ],
        )?;
    }
    inspect(connection, migrations)
}

pub(crate) fn reset(connection: &mut Connection) -> PersistenceResult<u32> {
    connection.pragma_update(None, "foreign_keys", false)?;
    let result = (|| {
        let transaction = connection.transaction_with_behavior(TransactionBehavior::Exclusive)?;
        let objects: Vec<(String, String)> = {
            let mut query = transaction.prepare("SELECT type, name FROM sqlite_schema WHERE type IN ('table', 'view') AND substr(name, 1, 7) != 'sqlite_' ORDER BY type DESC")?;
            let rows = query.query_map([], |row| Ok((row.get(0)?, row.get(1)?)))?;
            rows.collect::<rusqlite::Result<_>>()?
        };
        for (kind, name) in objects {
            transaction.execute_batch(&format!(
                "DROP {} \"{}\"",
                kind,
                name.replace('"', "\"\"")
            ))?;
        }
        let version = apply_pending(&transaction, MIGRATIONS)?;
        transaction.commit()?;
        Ok(version)
    })();
    connection.pragma_update(None, "foreign_keys", true)?;
    result
}

#[cfg(test)]
mod tests {
    #[test]
    fn scenario_origin_migration_preserves_existing_campaign_without_inventing_origin() {
        let directory = tempfile::tempdir().unwrap();
        let db = crate::Database::open(&directory.path().join("schema11.db")).unwrap();
        super::apply(&mut db.connection.lock().unwrap(), &super::MIGRATIONS[..11]).unwrap();
        db.transaction(|tx| {
            tx.insert_campaign(&crate::campaign::CampaignRecord {
                id: "existing".into(),
                name: "Existing campaign".into(),
                seed: 42,
                game_time_minutes: 18408960,
                schema_version: 11,
                simulation_version: "simulation-v1".into(),
                status: "active".into(),
            })
        })
        .unwrap();
        db.migrate().unwrap();
        db.migrate().unwrap();
        assert_eq!(db.campaign().unwrap().unwrap().name, "Existing campaign");
        assert_eq!(
            db.campaign().unwrap().unwrap().schema_version,
            super::latest_version()
        );
        assert!(db.scenario_origin("existing").unwrap().is_none());
    }

    #[test]
    fn certificate_migration_preserves_people_without_inventing_completed_training() {
        let directory = tempfile::tempdir().unwrap();
        crate::development_personnel::create(directory.path(), "campaign-source.sqlite").unwrap();
        let source =
            crate::Database::open(&directory.path().join("campaign-source.sqlite")).unwrap();
        let mut campaign = source.campaign().unwrap().unwrap();
        campaign.schema_version = 10;
        let person = source.person(&campaign.id, "person-000").unwrap().unwrap();
        let countries = source.countries(&campaign.id).unwrap();
        let db = crate::Database::open(&directory.path().join("schema10.db")).unwrap();
        super::apply(&mut db.connection.lock().unwrap(), &super::MIGRATIONS[..10]).unwrap();
        db.transaction(|tx| {
            tx.insert_campaign(&campaign)?;
            for country in &countries {
                tx.insert_country(country)?;
            }
            tx.insert_person(&person)
        })
        .unwrap();
        db.migrate().unwrap();
        db.migrate().unwrap();
        assert_eq!(db.person(&campaign.id, &person.id).unwrap(), Some(person));
        assert!(db
            .earned_certificates(&campaign.id, "person-000")
            .unwrap()
            .is_empty());
        assert_eq!(
            db.campaign().unwrap().unwrap().schema_version,
            super::latest_version()
        );
    }
    #[test]
    fn assignment_migration_preserves_populated_template_trees_without_guessing_rosters() {
        let directory = tempfile::tempdir().unwrap();
        let db = crate::Database::open(&directory.path().join("schema9.db")).unwrap();
        super::apply(&mut db.connection.lock().unwrap(), &super::MIGRATIONS[..9]).unwrap();
        db.transaction(|tx| {
            tx.insert_campaign(&crate::campaign::CampaignRecord {
                id: "campaign".into(),
                name: "Test".into(),
                seed: 1,
                game_time_minutes: 18408960,
                schema_version: 9,
                simulation_version: "simulation-v1".into(),
                status: "active".into(),
            })?;
            tx.insert_country(&crate::country::CountryRecord {
                id: "home".into(),
                campaign_id: "campaign".into(),
                name: "Home".into(),
                controller: "ai".into(),
                government_id: None,
                procurement_balance_minor: 0,
            })?;
            tx.create_formation_tree(&crate::formation::CreateFormationTree {
                campaign_id: "campaign".into(),
                country_id: "home".into(),
                root_id: "squad".into(),
                name: "Squad".into(),
                template_id: "infantry-rifle-squad".into(),
                revision: 1,
            })?;
            Ok(())
        })
        .unwrap();
        let before = db.formations("campaign", "home").unwrap();
        let billets = db.formation_billets("campaign", "squad/child/0").unwrap();
        db.migrate().unwrap();
        db.migrate().unwrap();
        assert_eq!(db.formations("campaign", "home").unwrap(), before);
        assert_eq!(
            db.formation_billets("campaign", "squad/child/0").unwrap(),
            billets
        );
        let conn = db.connection.lock().unwrap();
        let assignments: i64 = conn
            .query_row("SELECT count(*) FROM personnel_assignment", [], |r| {
                r.get(0)
            })
            .unwrap();
        assert_eq!(assignments, 0);
        let violations: i64 = conn
            .query_row("SELECT count(*) FROM pragma_foreign_key_check", [], |r| {
                r.get(0)
            })
            .unwrap();
        assert_eq!(violations, 0);
    }
    use super::*;
    use crate::Database;

    #[test]
    fn formation_migration_preserves_geography_and_adds_no_units() {
        let mut connection = Connection::open_in_memory().unwrap();
        connection
            .pragma_update(None, "foreign_keys", true)
            .unwrap();
        apply(&mut connection, &MIGRATIONS[..7]).unwrap();
        connection.execute_batch("INSERT INTO campaign VALUES (1, 'campaign', 'Existing', '42', 18408960, 7, 'simulation-v1', 'active');
            INSERT INTO country VALUES ('home', 'campaign', 'Home', 'player', NULL, -123);
            INSERT INTO country_layout VALUES ('campaign', 'home', 1, 1, 1, 1);
            INSERT INTO region VALUES ('region', 'campaign', 'home', 'Region', 0, 0);
            INSERT INTO sector VALUES ('sector', 'campaign', 'region', 'Sector', 0, 0);").unwrap();
        migrate(&mut connection).unwrap();
        migrate(&mut connection).unwrap();
        let state: (String, i64, String, String, u32, i64) = connection.query_row(
            "SELECT c.name, co.procurement_balance_minor, r.id, s.id, c.schema_version, (SELECT count(*) FROM formation)
            FROM campaign c JOIN country co ON co.campaign_id = c.id JOIN region r ON r.country_id = co.id JOIN sector s ON s.region_id = r.id",
            [], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?, r.get(5)?)),
        ).unwrap();
        assert_eq!(
            state,
            (
                "Existing".into(),
                -123,
                "region".into(),
                "sector".into(),
                latest_version(),
                0
            )
        );
        assert!(connection
            .prepare("PRAGMA foreign_key_check")
            .unwrap()
            .query([])
            .unwrap()
            .next()
            .unwrap()
            .is_none());
    }

    #[test]
    fn service_migration_preserves_every_person_field_and_survives_reopen() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("v6.sqlite");
        let db = Database::open(&path).unwrap();
        {
            let mut connection = db.connection.lock().unwrap();
            apply(&mut connection, &MIGRATIONS[..6]).unwrap();
            connection.execute_batch("INSERT INTO campaign VALUES (1, 'campaign', 'Existing', '42', 18408960, 6, 'simulation-v1', 'active');
                INSERT INTO country VALUES ('home', 'campaign', 'Home', 'player', NULL, 0);
                INSERT INTO country VALUES ('citizen', 'campaign', 'Citizen', 'ai', NULL, 0);").unwrap();
            for status in [
                "available",
                "wounded",
                "recovering",
                "retired",
                "discharged",
                "killed",
            ] {
                connection.execute("INSERT INTO person VALUES (?1, 'campaign', 'home', 'citizen', 'Alex', 'private', 5000, 'officer', 'qualified', ?1, ?2, 4, 3, 20, 2, 0, 10, 125, 18400000, 18400000, 18408960, ?3)",
                    rusqlite::params![status, matches!(status, "wounded" | "recovering").then_some("major"), (status == "killed").then_some(18407520)]).unwrap();
            }
        }
        db.migrate().unwrap();
        db.migrate().unwrap();
        drop(db);
        let reopened = Database::open_read_only(&path).unwrap();
        for (status, health) in [
            ("available", "healthy"),
            ("wounded", "wounded"),
            ("recovering", "recovering"),
            ("retired", "unknown"),
            ("discharged", "unknown"),
            ("killed", "dead"),
        ] {
            let expected = crate::person::PersonRecord {
                id: status.into(),
                campaign_id: "campaign".into(),
                citizenship_country_id: "citizen".into(),
                name: "Alex".into(),
                birth_day: 5000,
                health_status: health.into(),
                wound_severity: matches!(status, "wounded" | "recovering").then(|| "major".into()),
                marksmanship: 4,
                fieldcraft: 3,
                fitness: 20,
                discipline: 2,
                technical: 0,
                leadership: 10,
                experience: 125,
                created_at: 18400000,
                updated_at: 18408960,
                death_at: (status == "killed").then_some(18407520),
                military_service: Some(crate::person::MilitaryServiceRecord {
                    country_id: "home".into(),
                    rank_id: "private".into(),
                    career_track: "officer".into(),
                    training_stage: "qualified".into(),
                    joined_at: 18400000,
                    separation_reason: matches!(status, "retired" | "discharged")
                        .then(|| status.into()),
                }),
            };
            assert_eq!(reopened.person("campaign", status).unwrap(), Some(expected));
        }
        assert_eq!(
            reopened.campaign().unwrap().unwrap().schema_version,
            latest_version()
        );
        let connection = reopened.connection.lock().unwrap();
        let violations: i64 = connection
            .query_row("SELECT count(*) FROM pragma_foreign_key_check", [], |r| {
                r.get(0)
            })
            .unwrap();
        assert_eq!(violations, 0);
    }

    #[test]
    fn death_date_migration_preserves_people_and_leaves_historical_dates_unknown() {
        let mut connection = Connection::open_in_memory().unwrap();
        apply(&mut connection, &MIGRATIONS[..5]).unwrap();
        connection.execute_batch("INSERT INTO campaign VALUES (1, 'campaign', 'Existing', '42', 18408960, 5, 'simulation-v1', 'active');
            INSERT INTO country VALUES ('home', 'campaign', 'Home', 'player', NULL, 0);
            INSERT INTO person VALUES ('person', 'campaign', 'home', 'home', 'Alex', 'private', 5000, 'enlisted', 'qualified', 'killed', NULL, 4, 3, 20, 2, 0, 10, 0, 18400000, 18400000, 18408960);").unwrap();
        migrate(&mut connection).unwrap();
        migrate(&mut connection).unwrap();
        let (name, status, death): (String, String, Option<i64>) = connection
            .query_row(
                "SELECT name, status, death_at FROM person_search WHERE id = 'person'",
                [],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            )
            .unwrap();
        assert_eq!(
            (name.as_str(), status.as_str(), death),
            ("Alex", "killed", None)
        );
        assert_eq!(schema_version(&connection).unwrap(), latest_version());
    }

    #[test]
    fn person_migration_preserves_prior_save_and_creates_no_people() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("prior.sqlite")).unwrap();
        {
            let mut connection = db.connection.lock().unwrap();
            apply(&mut connection, &MIGRATIONS[..4]).unwrap();
        }
        db.transaction(|tx| {
            tx.insert_campaign(&crate::campaign::CampaignRecord {
                id: "campaign".into(),
                name: "Existing".into(),
                seed: 42,
                game_time_minutes: 18408975,
                schema_version: 4,
                simulation_version: "simulation-v1".into(),
                status: "active".into(),
            })
        })
        .unwrap();
        db.migrate().unwrap();
        db.migrate().unwrap();
        let campaign = db.campaign().unwrap().unwrap();
        assert_eq!(campaign.game_time_minutes, 18408975);
        assert_eq!(campaign.seed, 42);
        assert_eq!(campaign.schema_version, latest_version());
        assert!(db.person("campaign", "any").unwrap().is_none());
    }

    #[test]
    fn migration_preserves_existing_country_and_allows_empty_layout() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("v3.sqlite")).unwrap();
        {
            let mut connection = db.connection.lock().unwrap();
            apply(&mut connection, &MIGRATIONS[..3]).unwrap();
        }
        let country = crate::country::CountryRecord {
            id: "country".into(),
            campaign_id: "campaign".into(),
            name: "Existing".into(),
            controller: "player".into(),
            government_id: None,
            procurement_balance_minor: i64::MIN,
        };
        db.transaction(|tx| {
            tx.insert_campaign(&crate::campaign::CampaignRecord {
                id: "campaign".into(),
                name: "Existing".into(),
                seed: u64::MAX,
                game_time_minutes: -100,
                schema_version: 3,
                simulation_version: "simulation-v1".into(),
                status: "active".into(),
            })?;
            tx.insert_country(&country)
        })
        .unwrap();
        db.migrate().unwrap();
        db.migrate().unwrap();
        assert_eq!(db.countries("campaign").unwrap(), vec![country]);
        let campaign = db.campaign().unwrap().unwrap();
        assert_eq!(campaign.seed, u64::MAX);
        assert_eq!(campaign.game_time_minutes, -100);
        assert_eq!(campaign.schema_version, latest_version());
        assert_eq!(db.country_geography("campaign", "country").unwrap(), None);
    }

    #[test]
    fn world_02_t01_upgrades_campaign_without_changing_identity_or_creating_countries() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("v2.sqlite")).unwrap();
        {
            let mut connection = db.connection.lock().unwrap();
            apply(&mut connection, &MIGRATIONS[..2]).unwrap();
        }
        let mut expected = crate::campaign::CampaignRecord {
            id: "existing".into(),
            name: "Existing".into(),
            seed: u64::MAX,
            game_time_minutes: -100,
            schema_version: 2,
            simulation_version: "simulation-v1".into(),
            status: "active".into(),
        };
        db.transaction(|tx| tx.insert_campaign(&expected)).unwrap();
        assert_eq!(db.migrate().unwrap(), latest_version());
        assert_eq!(db.migrate().unwrap(), latest_version());
        expected.schema_version = latest_version();
        assert_eq!(db.campaign().unwrap(), Some(expected));
        assert!(db.countries("existing").unwrap().is_empty());
    }

    #[test]
    fn world_01_t01_migrates_original_schema_without_creating_or_losing_campaign_data() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("old-save.db")).unwrap();
        let mut connection = db.connection.lock().unwrap();
        assert_eq!(apply(&mut connection, &MIGRATIONS[..1]).unwrap(), 1);
        connection
            .execute_batch(
                "CREATE TABLE proof(value TEXT); INSERT INTO proof VALUES ('preserved');",
            )
            .unwrap();
        assert_eq!(migrate(&mut connection).unwrap(), latest_version());
        assert_eq!(migrate(&mut connection).unwrap(), latest_version());
        assert_eq!(
            connection
                .query_row("SELECT value FROM proof", [], |row| row.get::<_, String>(0))
                .unwrap(),
            "preserved"
        );
        assert_eq!(
            connection
                .query_row("SELECT count(*) FROM campaign", [], |row| row
                    .get::<_, u32>(0))
                .unwrap(),
            0
        );
    }

    #[test]
    fn world_01_t01_campaign_schema_version_advances_atomically_with_migrations() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("versioned-save.db")).unwrap();
        db.migrate().unwrap();
        let expected = crate::campaign::CampaignRecord {
            id: "stable".into(),
            name: "Saved campaign".into(),
            seed: u64::MAX,
            game_time_minutes: -100,
            schema_version: latest_version(),
            simulation_version: "original-simulation".into(),
            status: "active".into(),
        };
        db.transaction(|tx| tx.insert_campaign(&expected)).unwrap();
        {
            let mut connection = db.connection.lock().unwrap();
            let mut failed = upgrade();
            failed.push(Migration {
                version: latest_version() + 2,
                name: "fails",
                sql: "INSERT INTO missing VALUES (1);",
            });
            assert!(apply(&mut connection, &failed).is_err());
        }
        assert_eq!(db.campaign().unwrap(), Some(expected.clone()));
        assert_eq!(db.schema_version().unwrap(), latest_version());
        {
            let mut connection = db.connection.lock().unwrap();
            apply(&mut connection, &upgrade()).unwrap();
        }
        assert_eq!(
            db.campaign().unwrap(),
            Some(crate::campaign::CampaignRecord {
                schema_version: latest_version() + 1,
                ..expected
            })
        );
    }

    fn upgrade() -> Vec<Migration> {
        let mut catalog = MIGRATIONS.to_vec();
        catalog.push(Migration {
            version: latest_version() + 1,
            name: "fixture",
            sql: "CREATE TABLE fixture(value TEXT); INSERT INTO fixture VALUES ('kept');",
        });
        catalog
    }

    #[test]
    fn env_03_t02_failed_fresh_migration_leaves_no_history() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("fresh-failure.db")).unwrap();
        let mut connection = db.connection.lock().unwrap();
        let mut catalog = upgrade();
        catalog.last_mut().unwrap().sql = "INSERT INTO missing VALUES (1);";
        assert!(apply(&mut connection, &catalog).is_err());
        assert_eq!(schema_version(&connection).unwrap(), 0);
        assert_eq!(migrate(&mut connection).unwrap(), latest_version());
    }

    #[test]
    fn env_03_t02_concurrent_connections_apply_once() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("concurrent.db");
        let first = Database::open(&path).unwrap();
        let second = Database::open(&path).unwrap();
        let barrier = std::sync::Arc::new(std::sync::Barrier::new(2));
        let other = barrier.clone();
        let worker = std::thread::spawn(move || {
            other.wait();
            first.migrate().unwrap()
        });
        barrier.wait();
        assert_eq!(second.migrate().unwrap(), latest_version());
        assert_eq!(worker.join().unwrap(), latest_version());
        assert_eq!(second.schema_version().unwrap(), latest_version());
    }

    #[test]
    fn env_03_t02_line_endings_do_not_invalidate_history() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("line-endings.db")).unwrap();
        db.migrate().unwrap();
        db.connection
            .lock()
            .unwrap()
            .execute(
                "UPDATE schema_migrations SET sql = ?1 WHERE version = 1",
                [MIGRATIONS[0]
                    .sql
                    .replace("\r\n", "\n")
                    .replace('\n', "\r\n")],
            )
            .unwrap();
        assert_eq!(db.migrate().unwrap(), latest_version());
    }

    #[test]
    fn env_03_t02_fresh_repeat_and_read_only_version() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("fresh.db");
        let db = Database::open(&path).unwrap();
        assert_eq!(db.schema_version().unwrap(), 0);
        assert_eq!(db.migrate().unwrap(), latest_version());
        drop(db);
        let before = std::fs::read(&path).unwrap();
        let reopened = Database::open(&path).unwrap();
        assert_eq!(reopened.schema_version().unwrap(), latest_version());
        assert_eq!(reopened.migrate().unwrap(), latest_version());
        assert_eq!(std::fs::read(&path).unwrap(), before);
    }

    #[test]
    fn env_03_t02_upgrades_once_and_preserves_existing_data() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("upgrade.db")).unwrap();
        db.migrate().unwrap();
        let mut connection = db.connection.lock().unwrap();
        connection
            .execute_batch(
                "CREATE TABLE existing(value TEXT); INSERT INTO existing VALUES ('original');",
            )
            .unwrap();
        assert_eq!(
            apply(&mut connection, &upgrade()).unwrap(),
            latest_version() + 1
        );
        assert_eq!(
            apply(&mut connection, &upgrade()).unwrap(),
            latest_version() + 1
        );
        let value: String = connection
            .query_row("SELECT value FROM existing", [], |r| r.get(0))
            .unwrap();
        assert_eq!(value, "original");
        let count: u32 = connection
            .query_row("SELECT count(*) FROM fixture", [], |r| r.get(0))
            .unwrap();
        assert_eq!(count, 1);
    }

    #[test]
    fn env_03_t02_failure_rolls_back_pending_schema_and_history() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("rollback.db")).unwrap();
        db.migrate().unwrap();
        let mut connection = db.connection.lock().unwrap();
        let mut catalog = upgrade();
        catalog.push(Migration {
            version: latest_version() + 2,
            name: "broken",
            sql: "INSERT INTO nonexistent VALUES (1);",
        });
        assert!(apply(&mut connection, &catalog).is_err());
        assert_eq!(schema_version(&connection).unwrap(), latest_version());
        assert!(connection.prepare("SELECT * FROM fixture").is_err());
        assert_eq!(
            apply(&mut connection, &upgrade()).unwrap(),
            latest_version() + 1
        );
    }

    #[test]
    fn env_03_t02_rejects_newer_or_edited_history() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("history.db")).unwrap();
        let mut connection = db.connection.lock().unwrap();
        apply(&mut connection, &upgrade()).unwrap();
        assert!(migrate(&mut connection)
            .unwrap_err()
            .to_string()
            .contains("newer"));
        connection
            .execute(
                "UPDATE schema_migrations SET sql = 'changed' WHERE version = 1",
                [],
            )
            .unwrap();
        assert!(apply(&mut connection, &upgrade())
            .unwrap_err()
            .to_string()
            .contains("differs"));
    }

    #[test]
    fn env_03_t02_rejects_gaps_and_empty_history() {
        let dir = tempfile::tempdir().unwrap();
        let db = Database::open(&dir.path().join("invalid.db")).unwrap();
        let mut connection = db.connection.lock().unwrap();
        let mut catalog = upgrade();
        catalog[1].version = 3;
        assert!(apply(&mut connection, &catalog).is_err());
        assert_eq!(schema_version(&connection).unwrap(), 0);
        apply(&mut connection, &upgrade()).unwrap();
        connection
            .execute("DELETE FROM schema_migrations WHERE version = 1", [])
            .unwrap();
        assert!(apply(&mut connection, &upgrade()).is_err());
        connection
            .execute("DELETE FROM schema_migrations", [])
            .unwrap();
        assert!(migrate(&mut connection).is_err());
    }
}
