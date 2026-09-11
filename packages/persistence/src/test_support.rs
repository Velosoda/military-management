//! File-backed repository fixtures, compiled only for this crate's tests.
use crate::{Database, PersistenceResult};
use std::path::{Path, PathBuf};
use tempfile::TempDir;

pub(crate) struct TestDatabase {
    // Rust drops fields in declaration order: close SQLite before removing its directory.
    database: Database,
    directory: TempDir,
    path: PathBuf,
}

impl TestDatabase {
    pub(crate) fn new() -> PersistenceResult<Self> {
        let directory = tempfile::Builder::new()
            .prefix("mm-repository-test-")
            .tempdir()?;
        let path = directory.path().join("database.db");
        let database = Database::open(&path)?;
        database.migrate()?;
        Ok(Self {
            database,
            directory,
            path,
        })
    }

    pub(crate) fn database(&self) -> &Database {
        &self.database
    }

    pub(crate) fn path(&self) -> &Path {
        &self.path
    }

    /// Prefer explicit cleanup on the success path so filesystem errors fail the test.
    /// Drop still performs best-effort cleanup while unwinding a failed test.
    pub(crate) fn close(self) -> std::io::Result<()> {
        let Self {
            database,
            directory,
            path: _,
        } = self;
        drop(database);
        directory.close()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::TransactionContext;

    // A test-only repository probe. No campaign model or production schema is invented.
    fn insert_note(context: &TransactionContext<'_>, value: &str) -> PersistenceResult<()> {
        context
            .connection()
            .execute("INSERT INTO notes(value) VALUES (?1)", [value])?;
        Ok(())
    }

    #[test]
    fn env_04_t03_migrates_and_exercises_repository_transactions() {
        let fixture = TestDatabase::new().unwrap();
        let database = fixture.database();
        assert!(fixture.path().is_file());
        assert_eq!(
            database.schema_version().unwrap(),
            crate::migrations::latest_version()
        );
        assert!(database.foreign_keys_enabled().unwrap());
        database
            .transaction(|context| {
                context
                    .connection()
                    .execute_batch("CREATE TABLE notes(value TEXT NOT NULL);")?;
                insert_note(context, "committed")
            })
            .unwrap();
        assert!(database
            .transaction::<()>(|context| {
                insert_note(context, "rolled back")?;
                Err("forced repository failure".into())
            })
            .is_err());
        {
            let reopened = Database::open(fixture.path()).unwrap();
            let connection = reopened.connection.lock().unwrap();
            let notes: Vec<String> = connection
                .prepare("SELECT value FROM notes")
                .unwrap()
                .query_map([], |row| row.get(0))
                .unwrap()
                .collect::<Result<_, _>>()
                .unwrap();
            assert_eq!(notes, ["committed"]);
        }
        let directory = fixture.path().parent().unwrap().to_path_buf();
        fixture.close().unwrap();
        assert!(!directory.exists());
    }

    #[test]
    fn env_04_t03_parallel_fixtures_are_isolated_and_removed() {
        let barrier = std::sync::Arc::new(std::sync::Barrier::new(2));
        let workers: Vec<_> = (0..2)
            .map(|value| {
                let barrier = barrier.clone();
                std::thread::spawn(move || {
                    barrier.wait();
                    let fixture = TestDatabase::new().unwrap();
                    fixture
                        .database()
                        .transaction(|context| {
                            context
                                .connection()
                                .execute_batch("CREATE TABLE notes(value TEXT NOT NULL);")?;
                            insert_note(context, &value.to_string())
                        })
                        .unwrap();
                    let stored: String = fixture
                        .database()
                        .connection
                        .lock()
                        .unwrap()
                        .query_row("SELECT value FROM notes", [], |row| row.get(0))
                        .unwrap();
                    assert_eq!(stored, value.to_string());
                    let directory = fixture.path().parent().unwrap().to_path_buf();
                    fixture.close().unwrap();
                    directory
                })
            })
            .collect();
        let directories: Vec<_> = workers
            .into_iter()
            .map(|worker| worker.join().unwrap())
            .collect();
        assert_ne!(directories[0], directories[1]);
        assert!(directories.iter().all(|directory| !directory.exists()));
    }

    #[test]
    fn env_04_t03_unwind_closes_database_and_removes_sidecars() {
        let mut directory = None;
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let fixture = TestDatabase::new().unwrap();
            directory = Some(fixture.path().parent().unwrap().to_path_buf());
            fixture
                .database()
                .connection
                .lock()
                .unwrap()
                .execute_batch("PRAGMA journal_mode=WAL; CREATE TABLE notes(value TEXT NOT NULL);")
                .unwrap();
            assert!(fixture.path().with_extension("db-wal").exists());
            panic!("simulate a failing repository test");
        }));
        assert_eq!(
            result.unwrap_err().downcast_ref::<&str>(),
            Some(&"simulate a failing repository test")
        );
        assert!(!directory.unwrap().exists());
    }
}
