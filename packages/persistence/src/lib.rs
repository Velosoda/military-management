//! Native persistence boundary. SQL and connections stay inside this crate.
pub mod campaign;
pub mod campaign_files;
pub mod campaign_save;
pub mod country;
pub mod development;
pub mod development_personnel;
pub mod geography;
mod migrations;
pub mod person;
pub mod personnel;
#[cfg(test)]
mod test_support;
mod transactions;
use rusqlite::Connection;
use std::{error::Error, fs, path::Path, sync::Mutex, time::Duration};
pub use transactions::TransactionContext;

pub type PersistenceResult<T> = Result<T, Box<dyn Error + Send + Sync>>;

pub struct Database {
    connection: Mutex<Connection>,
}

impl Database {
    pub fn open_read_only(path: &Path) -> PersistenceResult<Self> {
        let connection =
            Connection::open_with_flags(path, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        connection.pragma_update(None, "foreign_keys", true)?;
        Ok(Self {
            connection: Mutex::new(connection),
        })
    }
    /// Explicitly upgrade using only the embedded migration catalog.
    pub fn migrate(&self) -> PersistenceResult<u32> {
        let mut connection = self
            .connection
            .lock()
            .map_err(|_| "Database lock poisoned")?;
        migrations::migrate(&mut connection)
    }

    /// Inspect validated migration history without creating or changing tables.
    pub fn schema_version(&self) -> PersistenceResult<u32> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| "Database lock poisoned")?;
        migrations::schema_version(&connection)
    }

    /// Open or create a file without replacing existing contents.
    /// Every connection is configured before it can be used by repositories.
    pub fn open(path: &Path) -> PersistenceResult<Self> {
        if path.as_os_str().is_empty() || path == Path::new(":memory:") {
            return Err("A file database path is required".into());
        }
        if let Some(parent) = path.parent().filter(|p| !p.as_os_str().is_empty()) {
            fs::create_dir_all(parent)?;
        }
        let connection = Connection::open(path)?;
        connection.busy_timeout(Duration::from_secs(5))?;
        connection.pragma_update(None, "foreign_keys", true)?;
        let enabled: bool =
            connection.pragma_query_value(None, "foreign_keys", |row| row.get(0))?;
        if !enabled {
            return Err("SQLite foreign key enforcement could not be enabled".into());
        }
        // Read the schema to reject corrupt/non-database files without replacing them.
        connection.query_row("SELECT count(*) FROM sqlite_schema", [], |_| Ok(()))?;
        Ok(Self {
            connection: Mutex::new(connection),
        })
    }

    /// Narrow diagnostic; neither SQL nor the underlying connection crosses the boundary.
    pub fn foreign_keys_enabled(&self) -> PersistenceResult<bool> {
        let connection = self
            .connection
            .lock()
            .map_err(|_| "Database lock poisoned")?;
        Ok(connection.pragma_query_value(None, "foreign_keys", |row| row.get(0))?)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn env_03_t01_creates_reopens_and_preserves_data() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("nested/campaign.db");
        {
            let db = Database::open(&path).unwrap();
            db.connection.lock().unwrap().execute_batch(
                "CREATE TABLE proof (value TEXT NOT NULL); INSERT INTO proof VALUES ('preserved');"
            ).unwrap();
        }
        assert!(path.is_file());
        let reopened = Database::open(&path).unwrap();
        let value: String = reopened
            .connection
            .lock()
            .unwrap()
            .query_row("SELECT value FROM proof", [], |row| row.get(0))
            .unwrap();
        assert_eq!(value, "preserved");
    }

    #[test]
    fn env_03_t01_enforces_foreign_keys_on_every_open() {
        let fixture = crate::test_support::TestDatabase::new().unwrap();
        let path = fixture.path();
        for _ in 0..2 {
            let db = Database::open(path).unwrap();
            assert!(db.foreign_keys_enabled().unwrap());
            let connection = db.connection.lock().unwrap();
            connection
                .execute_batch(
                    "CREATE TABLE IF NOT EXISTS parent (id INTEGER PRIMARY KEY);
                CREATE TABLE IF NOT EXISTS child (parent_id INTEGER REFERENCES parent(id));",
                )
                .unwrap();
            let error = connection
                .execute("INSERT INTO child VALUES (99)", [])
                .unwrap_err();
            assert_eq!(
                error.sqlite_error().unwrap().extended_code,
                rusqlite::ffi::SQLITE_CONSTRAINT_FOREIGNKEY
            );
        }
        fixture.close().unwrap();
    }

    #[test]
    fn env_03_t01_rejects_invalid_files_without_overwriting() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("invalid.db");
        let original = b"this is not a SQLite database";
        fs::write(&path, original).unwrap();
        assert!(Database::open(&path).is_err());
        assert_eq!(fs::read(&path).unwrap(), original);
        assert!(Database::open(dir.path()).is_err());
    }
}
