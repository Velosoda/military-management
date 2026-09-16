use crate::{Database, PersistenceResult};
use rusqlite::{Connection, TransactionBehavior};

/// Repository methods use this context to share one atomic unit of work.
/// SQL and connection handles are never exposed outside persistence.
pub struct TransactionContext<'a> {
    connection: &'a Connection,
}

impl TransactionContext<'_> {
    pub(crate) fn connection(&self) -> &Connection {
        self.connection
    }
}

impl Database {
    /// Commit all repository work on success; roll back on callback/SQL/commit failure.
    /// Reuse the context for participating repositories instead of nesting transactions.
    pub fn transaction<T>(
        &self,
        work: impl FnOnce(&TransactionContext<'_>) -> PersistenceResult<T>,
    ) -> PersistenceResult<T> {
        let mut connection = self.connection.try_lock().map_err(|error| {
            format!("Database connection unavailable for transaction: {error}. Reuse the current transaction context for nested repository work.")
        })?;
        let transaction = connection.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let context = TransactionContext {
            connection: &transaction,
        };
        // Validate the connection setting inside the same transaction before repository work.
        let foreign_keys: bool =
            context
                .connection()
                .pragma_query_value(None, "foreign_keys", |row| row.get(0))?;
        if !foreign_keys {
            return Err("Transactions require foreign key enforcement".into());
        }
        match work(&context) {
            Ok(value) => {
                transaction.commit()?;
                Ok(value)
            }
            Err(error) => {
                if let Err(rollback) = transaction.rollback() {
                    return Err(format!(
                        "Transaction failed: {error}; rollback also failed: {rollback}"
                    )
                    .into());
                }
                Err(error)
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fixture() -> (tempfile::TempDir, Database) {
        let dir = tempfile::tempdir().unwrap();
        let database = Database::open(&dir.path().join("transaction.db")).unwrap();
        database.connection.lock().unwrap().execute_batch(
            "CREATE TABLE records(id INTEGER PRIMARY KEY, value TEXT NOT NULL);
             CREATE TABLE events(record_id INTEGER REFERENCES records(id) DEFERRABLE INITIALLY DEFERRED);
             INSERT INTO records VALUES (1, 'original');"
        ).unwrap();
        (dir, database)
    }

    fn state(database: &Database) -> (String, u32) {
        let connection = database.connection.lock().unwrap();
        let value = connection
            .query_row("SELECT value FROM records WHERE id=1", [], |row| row.get(0))
            .unwrap();
        let events = connection
            .query_row("SELECT count(*) FROM events", [], |row| row.get(0))
            .unwrap();
        (value, events)
    }

    fn write_record(context: &TransactionContext<'_>) -> PersistenceResult<()> {
        context
            .connection()
            .execute("UPDATE records SET value='updated' WHERE id=1", [])?;
        Ok(())
    }

    fn append_event(context: &TransactionContext<'_>) -> PersistenceResult<()> {
        context
            .connection()
            .execute("INSERT INTO events VALUES (1)", [])?;
        Ok(())
    }

    #[test]
    fn env_03_t04_commits_related_writes_and_returns_result() {
        let (dir, database) = fixture();
        let result = database
            .transaction(|context| {
                write_record(context)?;
                append_event(context)?;
                Ok(42)
            })
            .unwrap();
        assert_eq!(result, 42);
        drop(database);
        let reopened = Database::open(&dir.path().join("transaction.db")).unwrap();
        assert_eq!(state(&reopened), ("updated".into(), 1));
    }

    #[test]
    fn env_03_t04_callback_failure_rolls_back_all_writes_and_allows_retry() {
        let (_dir, database) = fixture();
        let error = database
            .transaction::<()>(|context| {
                write_record(context)?;
                append_event(context)?;
                Err(std::io::Error::other("forced failure").into())
            })
            .unwrap_err();
        assert!(error.downcast_ref::<std::io::Error>().is_some());
        assert_eq!(state(&database), ("original".into(), 0));
        database
            .transaction(|context| {
                write_record(context)?;
                append_event(context)
            })
            .unwrap();
        assert_eq!(state(&database), ("updated".into(), 1));
    }

    #[test]
    fn env_03_t04_sql_failure_rolls_back_prior_writes() {
        let (dir, database) = fixture();
        assert!(database
            .transaction(|context| {
                write_record(context)?;
                append_event(context)?;
                context
                    .connection()
                    .execute("INSERT INTO records VALUES (1, 'duplicate')", [])?;
                Ok(())
            })
            .is_err());
        drop(database);
        assert_eq!(
            state(&Database::open(&dir.path().join("transaction.db")).unwrap()),
            ("original".into(), 0)
        );
    }

    #[test]
    fn env_03_t04_commit_failure_rolls_back_and_releases_connection() {
        let (_dir, database) = fixture();
        assert!(database
            .transaction(|context| {
                write_record(context)?;
                context
                    .connection()
                    .execute("INSERT INTO events VALUES (999)", [])?;
                Ok(())
            })
            .is_err());
        assert_eq!(state(&database), ("original".into(), 0));
        database.transaction(append_event).unwrap();
        assert_eq!(state(&database), ("original".into(), 1));
    }

    #[test]
    fn env_03_t04_panic_unwinds_without_committing() {
        let (dir, database) = fixture();
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let _ = database.transaction::<()>(|context| {
                write_record(context)?;
                append_event(context)?;
                panic!("unexpected failure");
            });
        }));
        assert!(result.is_err());
        // Poisoned state is not silently reused after an unexpected panic.
        assert!(database.transaction(|_| Ok(())).is_err());
        drop(database);
        assert_eq!(
            state(&Database::open(&dir.path().join("transaction.db")).unwrap()),
            ("original".into(), 0)
        );
    }

    #[test]
    fn env_03_t04_nested_transaction_fails_without_deadlocking() {
        let (_dir, database) = fixture();
        assert!(database
            .transaction(|context| {
                write_record(context)?;
                database.transaction(|_| Ok(()))
            })
            .is_err());
        assert_eq!(state(&database), ("original".into(), 0));
    }
}
