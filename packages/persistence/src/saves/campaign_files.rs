//! WORLD-01-T03: inspect/load existing saves and confirm durability of the selected file.
use crate::{campaign, campaign::CampaignRecord, campaign_save, migrations, PersistenceResult};
use rusqlite::{Connection, OpenFlags, TransactionBehavior};
use std::{
    fs,
    path::{Path, PathBuf},
    time::Duration,
};

pub struct SaveEntry {
    pub file_name: String,
    pub result: Result<CampaignRecord, String>,
}

pub(crate) fn path(directory: &Path, file_name: &str) -> PersistenceResult<PathBuf> {
    campaign_save::validate_file_name(file_name)?;
    let path = directory.join(file_name);
    if !fs::symlink_metadata(&path)?.file_type().is_file() {
        return Err("Select a regular campaign save file, not a directory or link".into());
    }
    Ok(path)
}

pub(crate) fn compatible(
    connection: &Connection,
    simulation_version: &str,
) -> PersistenceResult<CampaignRecord> {
    let version = migrations::schema_version(connection)?;
    if version != campaign_save::schema_version() {
        return Err(format!("Save schema version {version} is unsupported; this application requires {}. Use a compatible application version or restore a compatible backup; do not reset this save.", campaign_save::schema_version()).into());
    }
    let campaign = campaign::read(connection)?.ok_or(
        "Save is incomplete: no campaign metadata. Select another save or restore a backup.",
    )?;
    if campaign.schema_version != version {
        return Err(
            "Campaign schema version does not match its database. Restore a valid backup.".into(),
        );
    }
    if campaign.simulation_version != simulation_version || simulation_version.trim().is_empty() {
        return Err(format!("Save simulation version '{}' is unsupported; this application requires '{simulation_version}'. Use the matching application version or select another save.", campaign.simulation_version).into());
    }
    if [&campaign.id, &campaign.name]
        .iter()
        .any(|value| value.trim().is_empty() || value.contains('\0'))
        || campaign.game_time_minutes.unsigned_abs() > 144_000_000_000
        || campaign.status != "active"
    {
        return Err("Save contains invalid campaign metadata. Restore a valid backup.".into());
    }
    Ok(campaign)
}

/// Never creates or migrates files; one consistent read transaction per save.
pub fn load(
    directory: &Path,
    file_name: &str,
    simulation_version: &str,
) -> PersistenceResult<CampaignRecord> {
    let result = (|| {
        let path = path(directory, file_name)?;
        let mut connection = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        connection.busy_timeout(Duration::from_secs(5))?;
        let transaction = connection.transaction()?;
        let campaign = compatible(&transaction, simulation_version)?;
        transaction.commit()?;
        Ok(campaign)
    })();
    result.map_err(|error: Box<dyn std::error::Error + Send + Sync>| {
        format!("Cannot load '{file_name}': {error}. Select a compatible save or restore a backup.")
            .into()
    })
}

/// Commit one clock transition in an existing compatible save, rejecting stale callers.
pub fn commit_clock_tick(
    directory: &Path,
    file_name: &str,
    campaign_id: &str,
    simulation_version: &str,
    expected_time: i64,
    next_time: i64,
) -> PersistenceResult<CampaignRecord> {
    if expected_time.checked_add(15) != Some(next_time)
        || next_time.unsigned_abs() > 144_000_000_000
    {
        return Err("Invalid clock tick transition".into());
    }
    let path = path(directory, file_name)?;
    let mut connection = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_WRITE)?;
    connection.busy_timeout(Duration::from_secs(5))?;
    connection.pragma_update(None, "foreign_keys", true)?;
    connection.pragma_update(None, "synchronous", "FULL")?;
    let transaction = connection.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let mut campaign = compatible(&transaction, simulation_version)?;
    if campaign.id != campaign_id || campaign.game_time_minutes != expected_time {
        return Err("Campaign changed since loading; reload before advancing".into());
    }
    let changed = transaction.execute(
        "UPDATE campaign SET game_time_minutes = ?1 WHERE slot = 1 AND id = ?2 AND game_time_minutes = ?3",
        rusqlite::params![next_time, campaign_id, expected_time],
    )?;
    if changed != 1 {
        return Err("Clock update did not affect exactly one campaign".into());
    }
    transaction.commit()?;
    campaign.game_time_minutes = next_time;
    Ok(campaign)
}

/// Newest generated filenames first; damaged entries remain visible with individual errors.
pub fn list(directory: &Path, simulation_version: &str) -> PersistenceResult<Vec<SaveEntry>> {
    let entries = match fs::read_dir(directory) {
        Ok(entries) => entries,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(vec![]),
        Err(error) => return Err(format!("Cannot list campaign saves: {error}").into()),
    };
    let mut results = vec![];
    for entry in entries {
        let entry = entry?;
        let Some(file_name) = entry.file_name().to_str().map(str::to_owned) else {
            continue;
        };
        if !file_name.starts_with("campaign-") || !file_name.ends_with(".sqlite") {
            continue;
        }
        results.push(SaveEntry {
            result: load(directory, &file_name, simulation_version)
                .map_err(|error| error.to_string()),
            file_name,
        });
    }
    results.sort_by(|a, b| b.file_name.cmp(&a.file_name));
    Ok(results)
}

/// Save is a durability barrier for already committed authoritative state, never a UI snapshot.
pub fn save(
    directory: &Path,
    file_name: &str,
    campaign_id: &str,
    simulation_version: &str,
) -> PersistenceResult<CampaignRecord> {
    let result = (|| {
        let path = path(directory, file_name)?;
        // READ_WRITE without CREATE: a missing save must never become an empty database.
        let mut connection = Connection::open_with_flags(&path, OpenFlags::SQLITE_OPEN_READ_WRITE)?;
        connection.busy_timeout(Duration::from_secs(5))?;
        connection.pragma_update(None, "foreign_keys", true)?;
        connection.pragma_update(None, "synchronous", "FULL")?;
        let transaction = connection.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let campaign = compatible(&transaction, simulation_version)?;
        if campaign.id != campaign_id {
            return Err(
                "The selected save now contains a different campaign. Load it again before saving."
                    .into(),
            );
        }
        transaction.commit()?;
        let (busy, _, _): (i64, i64, i64) =
            connection.query_row("PRAGMA wal_checkpoint(FULL)", [], |row| {
                Ok((row.get(0)?, row.get(1)?, row.get(2)?))
            })?;
        if busy != 0 {
            return Err(
                "Save is busy in another session. Finish that operation and retry saving.".into(),
            );
        }
        fs::OpenOptions::new()
            .read(true)
            .write(true)
            .open(path)?
            .sync_all()?;
        Ok(campaign)
    })();
    result.map_err(|error: Box<dyn std::error::Error + Send + Sync>| {
        format!("Cannot save '{file_name}': {error}. Existing campaign data has not been replaced.")
            .into()
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    const VERSION: &str = "simulation-v1";
    const NAME: &str = "campaign-2026-09-11-test.sqlite";
    fn fixture(directory: &Path, file_name: &str, id: &str) -> CampaignRecord {
        let campaign = CampaignRecord {
            id: id.into(),
            name: "New Campaign".into(),
            seed: u64::MAX,
            game_time_minutes: 18_408_960,
            schema_version: campaign_save::schema_version(),
            simulation_version: VERSION.into(),
            status: "active".into(),
        };
        campaign_save::create(directory, file_name, &campaign).unwrap();
        campaign
    }

    // SQL-only fixture effects stand in for future tick write sets, not game rules.
    fn assert_failed_tick_is_atomic(deferred_failure: bool) {
        let directory = tempfile::tempdir().unwrap();
        let initial = fixture(directory.path(), NAME, "one");
        let start = initial.game_time_minutes;
        let save_path = directory.path().join(NAME);
        let connection = Connection::open(&save_path).unwrap();
        connection.execute_batch(
            "CREATE TABLE test_tick_counter (value INTEGER NOT NULL);
             INSERT INTO test_tick_counter VALUES (0);
             CREATE TABLE test_tick_history (time INTEGER PRIMARY KEY);
             CREATE TABLE test_tick_parent (id INTEGER PRIMARY KEY);
             CREATE TABLE test_tick_child (parent_id INTEGER REFERENCES test_tick_parent(id) DEFERRABLE INITIALLY DEFERRED);"
        ).unwrap();
        let failure = if deferred_failure {
            format!(
                "INSERT INTO test_tick_child SELECT 999 WHERE NEW.game_time_minutes = {};",
                start + 45
            )
        } else {
            format!("SELECT RAISE(FAIL, 'injected tick failure after writes') WHERE NEW.game_time_minutes = {};", start + 45)
        };
        let trigger = |failure: &str| {
            format!(
            "CREATE TRIGGER test_tick_effects AFTER UPDATE OF game_time_minutes ON campaign BEGIN
             UPDATE test_tick_counter SET value = value + 1;
             INSERT INTO test_tick_history VALUES (NEW.game_time_minutes);
             {failure}
             END;"
        )
        };
        connection.execute_batch(&trigger(&failure)).unwrap();
        drop(connection);
        for tick in 0..2 {
            commit_clock_tick(
                directory.path(),
                NAME,
                "one",
                VERSION,
                start + tick * 15,
                start + (tick + 1) * 15,
            )
            .unwrap();
        }
        let before = load(directory.path(), NAME, VERSION).unwrap();
        let error = commit_clock_tick(
            directory.path(),
            NAME,
            "one",
            VERSION,
            start + 30,
            start + 45,
        )
        .unwrap_err()
        .to_string();
        assert!(
            error.contains(if deferred_failure {
                "FOREIGN KEY"
            } else {
                "injected tick failure"
            }),
            "{error}"
        );
        assert_eq!(load(directory.path(), NAME, VERSION).unwrap(), before);
        assert_eq!(before.game_time_minutes, start + 30);
        let connection = Connection::open(&save_path).unwrap();
        let counter: i64 = connection
            .query_row("SELECT value FROM test_tick_counter", [], |row| row.get(0))
            .unwrap();
        assert_eq!(counter, 2);
        let times: Vec<i64> = connection
            .prepare("SELECT time FROM test_tick_history ORDER BY time")
            .unwrap()
            .query_map([], |row| row.get(0))
            .unwrap()
            .collect::<Result<_, _>>()
            .unwrap();
        assert_eq!(times, vec![start + 15, start + 30]);
        let invalid_children: i64 = connection
            .query_row("SELECT count(*) FROM test_tick_child", [], |row| row.get(0))
            .unwrap();
        assert_eq!(invalid_children, 0);
        connection
            .execute_batch("DROP TRIGGER test_tick_effects;")
            .unwrap();
        connection.execute_batch(&trigger("")).unwrap();
        drop(connection);
        let recovered = commit_clock_tick(
            directory.path(),
            NAME,
            "one",
            VERSION,
            start + 30,
            start + 45,
        )
        .unwrap();
        assert_eq!(recovered.game_time_minutes, start + 45);
        assert_eq!(load(directory.path(), NAME, VERSION).unwrap(), recovered);
        let connection = Connection::open(&save_path).unwrap();
        assert_eq!(
            connection
                .query_row("SELECT value FROM test_tick_counter", [], |row| row
                    .get::<_, i64>(0))
                .unwrap(),
            3
        );
        assert_eq!(
            connection
                .query_row("SELECT count(*) FROM test_tick_history", [], |row| row
                    .get::<_, i64>(0))
                .unwrap(),
            3
        );
    }

    #[test]
    fn failed_tick_statement_rolls_back_all_effects_and_preserves_prior_ticks() {
        assert_failed_tick_is_atomic(false);
    }

    #[test]
    fn failed_tick_commit_rolls_back_all_effects_and_allows_retry() {
        assert_failed_tick_is_atomic(true);
    }

    #[test]
    fn clock_ticks_persist_a_day_and_reject_stale_or_invalid_writes() {
        let directory = tempfile::tempdir().unwrap();
        let initial = fixture(directory.path(), NAME, "one");
        let start = initial.game_time_minutes;
        for tick in 0..96 {
            let expected = start + tick * 15;
            let saved = commit_clock_tick(
                directory.path(),
                NAME,
                "one",
                VERSION,
                expected,
                expected + 15,
            )
            .unwrap();
            assert_eq!(saved.game_time_minutes, expected + 15);
            assert_eq!(saved.seed, initial.seed);
        }
        let saved = load(directory.path(), NAME, VERSION).unwrap();
        assert_eq!(saved.game_time_minutes, start + 1440);
        for (id, version, expected, next) in [
            ("one", VERSION, start, start + 15),
            ("other", VERSION, start + 1440, start + 1455),
            ("one", "wrong-version", start + 1440, start + 1455),
            ("one", VERSION, start + 1440, start + 1441),
            ("one", VERSION, i64::MAX, i64::MIN),
        ] {
            assert!(
                commit_clock_tick(directory.path(), NAME, id, version, expected, next).is_err()
            );
            assert_eq!(load(directory.path(), NAME, VERSION).unwrap(), saved);
        }
        assert!(commit_clock_tick(
            directory.path(),
            "campaign-missing.sqlite",
            "one",
            VERSION,
            0,
            15
        )
        .is_err());
        assert!(!directory.path().join("campaign-missing.sqlite").exists());
    }

    #[test]
    fn world_01_t03_lists_valid_and_damaged_saves_without_modifying_any_file() {
        let directory = tempfile::tempdir().unwrap();
        let missing = directory.path().join("missing");
        assert!(list(&missing, VERSION).unwrap().is_empty());
        assert!(!missing.exists());
        let good = fixture(directory.path(), NAME, "one");
        fs::write(directory.path().join("campaign-z.sqlite"), b"corrupt").unwrap();
        fs::write(directory.path().join("notes.txt"), b"ignore").unwrap();
        let original = fs::read(directory.path().join(NAME)).unwrap();
        let entries = list(directory.path(), VERSION).unwrap();
        assert_eq!(entries.len(), 2);
        assert_eq!(entries[0].file_name, "campaign-z.sqlite");
        assert!(entries[0]
            .result
            .as_ref()
            .unwrap_err()
            .contains("Cannot load"));
        assert_eq!(entries[1].result.as_ref().unwrap(), &good);
        assert_eq!(load(directory.path(), NAME, VERSION).unwrap(), good);
        assert_eq!(fs::read(directory.path().join(NAME)).unwrap(), original);
        assert_eq!(
            fs::read(directory.path().join("campaign-z.sqlite")).unwrap(),
            b"corrupt"
        );
        directory.close().unwrap();
    }

    #[test]
    fn world_01_t03_save_uses_current_committed_state_and_only_the_selected_file() {
        let directory = tempfile::tempdir().unwrap();
        let original = fixture(directory.path(), NAME, "one");
        let other = fixture(directory.path(), "campaign-other.sqlite", "two");
        let before_other = fs::read(directory.path().join("campaign-other.sqlite")).unwrap();
        let connection = Connection::open(directory.path().join(NAME)).unwrap();
        connection
            .execute(
                "UPDATE campaign SET name = 'Progress', game_time_minutes = game_time_minutes + 15",
                [],
            )
            .unwrap();
        drop(connection);
        let saved = save(directory.path(), NAME, &original.id, VERSION).unwrap();
        assert_eq!(saved.name, "Progress");
        assert_eq!(saved.game_time_minutes, original.game_time_minutes + 15);
        assert_eq!(saved.seed, original.seed);
        assert_eq!(load(directory.path(), NAME, VERSION).unwrap(), saved);
        assert_eq!(
            load(directory.path(), "campaign-other.sqlite", VERSION).unwrap(),
            other
        );
        assert_eq!(
            fs::read(directory.path().join("campaign-other.sqlite")).unwrap(),
            before_other
        );
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 2);
        directory.close().unwrap();
    }

    #[test]
    fn world_01_t03_save_flushes_wal_data_into_the_current_file() {
        let directory = tempfile::tempdir().unwrap();
        fixture(directory.path(), NAME, "one");
        let connection = Connection::open(directory.path().join(NAME)).unwrap();
        connection.execute_batch("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; UPDATE campaign SET name='WAL progress';").unwrap();
        assert_eq!(
            save(directory.path(), NAME, "one", VERSION).unwrap().name,
            "WAL progress"
        );
        // Copy only the main file while the writer still owns a WAL connection.
        fs::copy(
            directory.path().join(NAME),
            directory.path().join("campaign-copy.sqlite"),
        )
        .unwrap();
        assert_eq!(
            load(directory.path(), "campaign-copy.sqlite", VERSION)
                .unwrap()
                .name,
            "WAL progress"
        );
        drop(connection);
        directory.close().unwrap();
    }

    #[test]
    fn world_01_t03_missing_unsafe_or_replaced_saves_are_never_created_or_overwritten() {
        let directory = tempfile::tempdir().unwrap();
        for name in [
            "campaign-missing.sqlite",
            "../campaign-escape.sqlite",
            "campaign-/bad.sqlite",
        ] {
            assert!(load(directory.path(), name, VERSION).is_err());
            assert!(save(directory.path(), name, "id", VERSION).is_err());
        }
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 0);
        fixture(directory.path(), NAME, "replacement");
        let original = fs::read(directory.path().join(NAME)).unwrap();
        assert!(save(directory.path(), NAME, "original-id", VERSION)
            .unwrap_err()
            .to_string()
            .contains("different campaign"));
        assert_eq!(fs::read(directory.path().join(NAME)).unwrap(), original);
        fs::create_dir(directory.path().join("campaign-folder.sqlite")).unwrap();
        assert!(load(directory.path(), "campaign-folder.sqlite", VERSION)
            .unwrap_err()
            .to_string()
            .contains("regular campaign"));
        directory.close().unwrap();
    }

    #[test]
    fn world_01_t03_incompatible_or_invalid_saves_are_rejected_without_repair() {
        let directory = tempfile::tempdir().unwrap();
        for (sql, expected) in [
            (
                "DELETE FROM schema_migrations WHERE version>1",
                "schema version 1",
            ),
            (
                "INSERT INTO schema_migrations(version,name,sql) SELECT max(version)+1,'future','future' FROM schema_migrations",
                "newer",
            ),
            (
                "UPDATE schema_migrations SET sql='edited' WHERE version=2",
                "differs",
            ),
            ("DELETE FROM campaign", "incomplete"),
            ("UPDATE campaign SET schema_version=1", "does not match"),
            (
                "UPDATE campaign SET simulation_version='future-v2'",
                "simulation version",
            ),
            (
                "PRAGMA ignore_check_constraints=ON; UPDATE campaign SET status='invalid'",
                "invalid campaign",
            ),
            (
                "DROP TRIGGER campaign_identity_immutable; PRAGMA ignore_check_constraints=ON; UPDATE campaign SET root_seed='01'",
                "canonical",
            ),
        ] {
            let file_name = format!(
                "campaign-case-{}.sqlite",
                fs::read_dir(directory.path()).unwrap().count()
            );
            fixture(directory.path(), &file_name, "one");
            let connection = Connection::open(directory.path().join(&file_name)).unwrap();
            connection.execute_batch(sql).unwrap();
            drop(connection);
            let before = fs::read(directory.path().join(&file_name)).unwrap();
            let error = load(directory.path(), &file_name, VERSION)
                .unwrap_err()
                .to_string();
            assert!(error.contains(expected), "{error}");
            assert!(save(directory.path(), &file_name, "one", VERSION).is_err());
            assert_eq!(fs::read(directory.path().join(&file_name)).unwrap(), before);
        }
        directory.close().unwrap();
    }

    #[test]
    fn world_01_t03_save_reports_busy_writer_then_allows_retry_without_losing_progress() {
        let directory = tempfile::tempdir().unwrap();
        fixture(directory.path(), NAME, "one");
        let mut connection = Connection::open(directory.path().join(NAME)).unwrap();
        let transaction = connection
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .unwrap();
        transaction
            .execute("UPDATE campaign SET name='Pending progress'", [])
            .unwrap();
        assert!(save(directory.path(), NAME, "one", VERSION).is_err());
        transaction.commit().unwrap();
        assert_eq!(
            save(directory.path(), NAME, "one", VERSION).unwrap().name,
            "Pending progress"
        );
        drop(connection);
        directory.close().unwrap();
    }
}
