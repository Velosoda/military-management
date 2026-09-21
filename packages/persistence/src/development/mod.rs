//! Development tooling only; no gameplay commands or frontend SQL surface.
pub mod military;
pub mod personnel;
use crate::{Database, PersistenceResult};
use std::{
    env,
    path::{Path, PathBuf},
};

pub fn database_path(root: &Path) -> PersistenceResult<PathBuf> {
    let root = root.canonicalize()?;
    let configured = match env::var("MILITARY_MANAGEMENT_DB_PATH") {
        Ok(value) => Some(value),
        Err(env::VarError::NotPresent) => {
            let file = root.join(".env.local");
            let mut value = None;
            if file.exists() {
                for entry in dotenvy::from_path_iter(file)? {
                    let (key, setting) = entry?;
                    if key == "MILITARY_MANAGEMENT_DB_PATH" {
                        value = Some(setting);
                    }
                }
            }
            value
        }
        Err(error) => return Err(error.into()),
    };
    resolve_path(&root, configured.as_deref())
}

fn resolve_path(root: &Path, configured: Option<&str>) -> PersistenceResult<PathBuf> {
    let value = configured.unwrap_or("./dev-data/military-management-dev.db");
    if value.trim().is_empty() || value == ":memory:" {
        return Err("MILITARY_MANAGEMENT_DB_PATH must name a file".into());
    }
    let path = PathBuf::from(value);
    Ok(if path.is_absolute() {
        path
    } else {
        root.join(path)
    })
}

/// Resolve existing ancestors too, so missing targets cannot bypass symlink/traversal checks.
fn resolved_target(path: &Path) -> PersistenceResult<PathBuf> {
    if std::fs::symlink_metadata(path).is_ok() {
        return Ok(path.canonicalize()?);
    }
    let parent = path.parent().ok_or("Cannot resolve database parent")?;
    let name = path.file_name().ok_or("Database path must name a file")?;
    Ok(resolved_target(parent)?.join(name))
}

fn reset_path(root: &Path, path: &Path) -> PersistenceResult<PathBuf> {
    let root = root.canonicalize()?;
    let allowed = resolved_target(&root.join("dev-data"))?;
    let target = resolved_target(path)?;
    if !allowed.starts_with(&root)
        || target == allowed
        || !target.starts_with(&allowed)
        || target.extension().and_then(|s| s.to_str()) != Some("db")
    {
        return Err(
            "Reset refused: target must be a .db file inside this checkout's dev-data directory"
                .into(),
        );
    }
    Ok(target)
}

pub fn run(root: &Path, command: &str) -> PersistenceResult<String> {
    if matches!(command, "personnel-fixture" | "military-fixture") {
        let path = database_path(root)?;
        let directory = path
            .parent()
            .ok_or("Missing development database directory")?
            .join("saves");
        let suffix = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)?
            .as_nanos();
        let file = format!("campaign-{command}-{suffix}.sqlite");
        match command {
            "military-fixture" => military::create(&directory, &file)?,
            _ => crate::development_personnel::create(&directory, &file)?,
        }
        return Ok(format!(
            "Created {command}: {}",
            directory.join(file).display()
        ));
    }

    if !["status", "health", "migrate", "seed", "bootstrap", "reset"].contains(&command) {
        return Err("Supported commands: status, health, migrate, seed, bootstrap, reset.".into());
    }
    let path = database_path(root)?;
    run_at(root, &path, command)
}

fn run_at(root: &Path, path: &Path, command: &str) -> PersistenceResult<String> {
    if command == "health" {
        let database = Database::open_read_only(path).map_err(|error| {
            format!(
                "Database {} is not ready: {error}. Run pnpm db:bootstrap.",
                path.display()
            )
        })?;
        let connection = database
            .connection
            .lock()
            .map_err(|_| "Database lock poisoned")?;
        let version = crate::migrations::schema_version(&connection)?;
        let latest = crate::migrations::latest_version();
        if version != latest {
            return Err(format!(
                "Database {} has schema {version}; expected {latest}. Run pnpm db:bootstrap.",
                path.display()
            )
            .into());
        }
        let integrity: String = connection.query_row("PRAGMA quick_check", [], |row| row.get(0))?;
        if integrity != "ok" {
            return Err(format!("Database integrity check failed: {integrity}").into());
        }
        if connection.prepare("PRAGMA foreign_key_check")?.exists([])? {
            return Err(
                "Database has foreign-key violations; inspect the data before continuing".into(),
            );
        }
        return Ok(format!("path={}\nexists=true\nschema_version={version}\nlatest_schema_version={latest}\nintegrity=ok\nforeign_key_check=ok", path.display()));
    }
    if command == "status" {
        if !path.exists() {
            return Ok(format!(
                "path={}\nexists=false\nschema_version=unavailable",
                path.display()
            ));
        }
        let database = Database::open_read_only(path)?;
        return Ok(format!(
            "path={}\nexists=true\nschema_version={}",
            path.display(),
            database.schema_version()?
        ));
    }
    let path = if command == "reset" {
        reset_path(root, path)?
    } else {
        path.to_path_buf()
    };
    let database = Database::open(&path)?;
    let version = if command == "reset" {
        let mut connection = database
            .connection
            .lock()
            .map_err(|_| "Database lock poisoned")?;
        crate::migrations::reset(&mut connection)?
    } else {
        database.migrate()?
    };
    if command == "bootstrap" {
        run_at(root, &path, "health")?;
    }
    let seed = if command == "seed" || command == "bootstrap" {
        "\nseed_sets_applied=0\nNo gameplay seed sets are defined yet; schema is ready and existing data is preserved."
    } else {
        ""
    };
    Ok(format!(
        "path={}\naction={command}\nschema_version={version}{seed}",
        path.display()
    ))
}

#[cfg(test)]
mod tests {
    #[test]
    fn env_03_t06_shipped_environment_template_parses_completely() {
        let template = include_str!("../../../../.env.example");
        let settings = dotenvy::from_read_iter(template.as_bytes())
            .collect::<Result<std::collections::HashMap<_, _>, _>>()
            .expect("The shipped template must parse with the native dotenv reader");
        assert_eq!(
            settings["MILITARY_MANAGEMENT_APP_NAME"],
            "Military Management"
        );
        let root = tempfile::tempdir().unwrap();
        let path = super::resolve_path(root.path(), Some(&settings["MILITARY_MANAGEMENT_DB_PATH"]))
            .unwrap();
        assert_eq!(
            path,
            root.path().join("dev-data/military-management-dev.db")
        );
        assert!(!path.exists());
    }
    use super::*;
    #[test]
    fn paths_are_checkout_relative_and_validate_values() {
        let root = env::current_dir().unwrap();
        assert_eq!(
            resolve_path(&root, None).unwrap(),
            root.join("./dev-data/military-management-dev.db")
        );
        assert_eq!(
            resolve_path(&root, Some("custom.db")).unwrap(),
            root.join("custom.db")
        );
        let absolute = root.join("absolute.db");
        assert_eq!(resolve_path(&root, absolute.to_str()).unwrap(), absolute);
        assert!(resolve_path(&root, Some("")).is_err());
        assert!(resolve_path(&root, Some(":memory:")).is_err());
    }

    #[test]
    fn env_03_t03_status_does_not_create_or_modify_database() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("missing/db.db");
        assert!(run_at(dir.path(), &path, "status")
            .unwrap()
            .contains("exists=false"));
        assert!(!path.parent().unwrap().exists());
        run_at(dir.path(), &path, "migrate").unwrap();
        let bytes = std::fs::read(&path).unwrap();
        assert!(run_at(dir.path(), &path, "status")
            .unwrap()
            .contains(&format!(
                "schema_version={}",
                crate::migrations::latest_version()
            )));
        assert_eq!(std::fs::read(&path).unwrap(), bytes);
    }

    #[test]
    fn env_03_t03_reset_is_scoped_and_preserves_other_files() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("dev-data/test.db");
        run_at(dir.path(), &path, "migrate").unwrap();
        let database = Database::open(&path).unwrap();
        database
            .connection
            .lock()
            .unwrap()
            .execute_batch("CREATE TABLE proof(value TEXT); INSERT INTO proof VALUES ('old');")
            .unwrap();
        drop(database);
        let other = dir.path().join("dev-data/other.db");
        std::fs::write(&other, b"untouched").unwrap();
        run_at(dir.path(), &path, "reset").unwrap();
        let database = Database::open_read_only(&path).unwrap();
        assert_eq!(
            database.schema_version().unwrap(),
            crate::migrations::latest_version()
        );
        assert!(database
            .connection
            .lock()
            .unwrap()
            .prepare("SELECT * FROM proof")
            .is_err());
        assert_eq!(std::fs::read(other).unwrap(), b"untouched");
        assert!(run_at(dir.path(), &dir.path().join("outside.db"), "reset").is_err());
        assert!(run_at(
            dir.path(),
            &dir.path().join("dev-data/../escape.db"),
            "reset"
        )
        .is_err());
        assert!(run_at(dir.path(), &dir.path().join("dev-data/config.txt"), "reset").is_err());
        assert!(!dir.path().join("escape.db").exists());
    }

    #[test]
    fn env_03_t03_seed_is_explicit_and_repeatable() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("seed.db");
        assert!(run_at(dir.path(), &path, "seed")
            .unwrap()
            .contains("seed_sets_applied=0"));
        let before = std::fs::read(&path).unwrap();
        run_at(dir.path(), &path, "seed").unwrap();
        assert_eq!(std::fs::read(&path).unwrap(), before);
    }
}
