//! New-save file ownership. No existing file is opened for campaign creation.
use crate::{campaign::CampaignRecord, Database, PersistenceResult};
use std::{fs, path::Path};

pub fn schema_version() -> u32 {
    crate::migrations::latest_version()
}

pub(crate) fn validate_file_name(file_name: &str) -> PersistenceResult<()> {
    if !file_name.starts_with("campaign-")
        || !file_name.ends_with(".sqlite")
        || file_name.len() > 128
        || file_name.contains("..")
        || !file_name
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || c == b'-' || c == b'.')
    {
        return Err("Invalid campaign save filename".into());
    }
    Ok(())
}

/// Create a new save, returning only committed metadata (WORLD-01-T02).
///
/// ```
/// use military_management_persistence::{campaign::CampaignRecord, campaign_save, Database};
/// let directory = tempfile::tempdir()?;
/// let metadata = CampaignRecord {
///     id: "example".into(), name: "New Campaign".into(), seed: 42,
///     game_time_minutes: 18_408_960, schema_version: campaign_save::schema_version(),
///     simulation_version: "simulation-v1".into(), status: "active".into(),
/// };
/// let file_name = "campaign-2026-09-11T18-30-00-000Z-example.sqlite";
/// let saved = campaign_save::create(directory.path(), file_name, &metadata)?;
/// let reopened = Database::open_read_only(&directory.path().join(file_name))?;
/// assert_eq!(reopened.campaign()?, Some(saved));
/// assert!(campaign_save::create(directory.path(), file_name, &metadata).is_err());
/// drop(reopened);
/// directory.close()?;
/// # Ok::<(), Box<dyn std::error::Error + Send + Sync>>(())
/// ```
pub fn create(
    directory: &Path,
    file_name: &str,
    campaign: &CampaignRecord,
) -> PersistenceResult<CampaignRecord> {
    create_initialized(directory, file_name, campaign, |_| Ok(()))
}

pub(crate) fn create_initialized(
    directory: &Path,
    file_name: &str,
    campaign: &CampaignRecord,
    initialize: impl FnOnce(&crate::TransactionContext<'_>) -> PersistenceResult<()>,
) -> PersistenceResult<CampaignRecord> {
    validate_file_name(file_name)?;
    fs::create_dir_all(directory)?;
    let path = directory.join(file_name);
    // Refuse orphaned SQLite sidecars as well as an existing main file.
    for suffix in ["-journal", "-wal", "-shm"] {
        if directory
            .join(format!("{file_name}{suffix}"))
            .try_exists()?
        {
            return Err("Save file sidecar already exists; choose a new save filename".into());
        }
    }
    let reservation = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&path)
        .map_err(|error| {
            format!("Cannot reserve new campaign save (existing saves are never replaced): {error}")
        })?;
    drop(reservation);
    let result = (|| {
        let database = Database::open(&path)?;
        database.migrate()?;
        database.transaction(|transaction| {
            transaction.insert_campaign(campaign)?;
            initialize(transaction)?;
            transaction
                .campaign()?
                .ok_or_else(|| "Created campaign is missing".into())
        })
    })();
    // SQLite is closed before cleanup; this path was exclusively reserved by this call.
    if let Err(error) = result {
        if let Err(cleanup) = fs::remove_file(&path) {
            return Err(format!(
                "Campaign creation failed: {error}; could not remove incomplete save {}: {cleanup}",
                path.display()
            )
            .into());
        }
        return Err(error);
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    fn record(id: &str) -> CampaignRecord {
        CampaignRecord {
            id: id.into(),
            name: "New Campaign".into(),
            seed: u64::MAX,
            game_time_minutes: 18_408_960,
            schema_version: schema_version(),
            simulation_version: "simulation-v1".into(),
            status: "active".into(),
        }
    }

    #[test]
    fn world_01_t02_creates_independent_usable_saves_and_never_replaces_a_duplicate() {
        let dir = tempfile::tempdir().unwrap();
        let first = record("first");
        let name = "campaign-2026-09-11T18-30-00-000Z-first.sqlite";
        assert_eq!(create(dir.path(), name, &first).unwrap(), first);
        let before = fs::read(dir.path().join(name)).unwrap();
        assert!(create(dir.path(), name, &record("replacement")).is_err());
        assert_eq!(fs::read(dir.path().join(name)).unwrap(), before);
        let second = record("second");
        create(
            dir.path(),
            "campaign-2026-09-11T18-30-00-000Z-second.sqlite",
            &second,
        )
        .unwrap();
        let reopened = Database::open_read_only(&dir.path().join(name)).unwrap();
        assert_eq!(reopened.campaign().unwrap(), Some(first));
        drop(reopened);
        dir.close().unwrap();
    }

    #[test]
    fn world_01_t02_failed_metadata_leaves_no_save_and_retry_succeeds() {
        let dir = tempfile::tempdir().unwrap();
        let name = "campaign-retry.sqlite";
        for invalid in [
            CampaignRecord {
                name: "\0".into(),
                ..record("id")
            },
            CampaignRecord {
                schema_version: schema_version() + 1,
                ..record("id")
            },
            CampaignRecord {
                game_time_minutes: i64::MAX,
                ..record("id")
            },
            CampaignRecord {
                status: "invalid".into(),
                ..record("id")
            },
        ] {
            assert!(create(dir.path(), name, &invalid).is_err());
            assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 0);
        }
        create(dir.path(), name, &record("id")).unwrap();
        dir.close().unwrap();
    }

    #[test]
    fn world_01_t02_rejects_unsafe_paths_and_preserves_existing_files_and_sidecars() {
        let dir = tempfile::tempdir().unwrap();
        for name in [
            "../campaign-x.sqlite",
            "campaign-../x.sqlite",
            "C:\\campaign-x.sqlite",
            "campaign-/x.sqlite",
            "campaign-x.txt",
        ] {
            assert!(create(dir.path(), name, &record("id")).is_err());
        }
        fs::write(dir.path().join("campaign-x.sqlite"), b"not a database").unwrap();
        assert!(create(dir.path(), "campaign-x.sqlite", &record("id")).is_err());
        assert_eq!(
            fs::read(dir.path().join("campaign-x.sqlite")).unwrap(),
            b"not a database"
        );
        fs::write(dir.path().join("campaign-y.sqlite-journal"), b"preserve").unwrap();
        assert!(create(dir.path(), "campaign-y.sqlite", &record("id")).is_err());
        assert!(!dir.path().join("campaign-y.sqlite").exists());
        assert_eq!(
            fs::read(dir.path().join("campaign-y.sqlite-journal")).unwrap(),
            b"preserve"
        );
        dir.close().unwrap();
    }

    #[test]
    fn world_01_t02_concurrent_duplicate_creation_has_exactly_one_winner() {
        let dir = tempfile::tempdir().unwrap();
        let barrier = std::sync::Barrier::new(2);
        std::thread::scope(|scope| {
            let handles: Vec<_> = ["first", "second"]
                .into_iter()
                .map(|id| {
                    let directory = dir.path();
                    let barrier = &barrier;
                    scope.spawn(move || {
                        barrier.wait();
                        create(directory, "campaign-race.sqlite", &record(id))
                    })
                })
                .collect();
            let results: Vec<_> = handles
                .into_iter()
                .map(|handle| handle.join().unwrap())
                .collect();
            assert_eq!(results.iter().filter(|result| result.is_ok()).count(), 1);
            let winner = results.into_iter().find_map(Result::ok).unwrap();
            let database =
                Database::open_read_only(&dir.path().join("campaign-race.sqlite")).unwrap();
            assert_eq!(database.campaign().unwrap(), Some(winner));
        });
        dir.close().unwrap();
    }
}
