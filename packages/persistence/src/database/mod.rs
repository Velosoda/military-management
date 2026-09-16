//! Connection setup, migration execution and transaction boundaries.
pub(crate) mod migrations;
#[cfg(test)]
pub(crate) mod test_support;
mod transactions;
use crate::PersistenceResult;
use rusqlite::Connection;
use std::{fs, path::Path, sync::Mutex, time::Duration};
pub use transactions::TransactionContext;

pub struct Database {
    pub(crate) connection: Mutex<Connection>,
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
mod tests;
