use std::{env, error::Error, path::PathBuf};

/// Development paths are relative to the checkout, never the caller's working directory.
pub fn database_path() -> Result<PathBuf, Box<dyn Error>> {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../..");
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

fn resolve_path(
    root: &std::path::Path,
    configured: Option<&str>,
) -> Result<PathBuf, Box<dyn Error>> {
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

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn env_03_t01_resolves_development_paths() {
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
}
