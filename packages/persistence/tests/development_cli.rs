use std::{
    path::Path,
    process::{Command, Output},
};

fn command(path: &Path, action: &str) -> Output {
    Command::new(env!("CARGO_BIN_EXE_mm-db"))
        .arg(action)
        .env("MILITARY_MANAGEMENT_DB_PATH", path)
        .current_dir(std::env::temp_dir())
        .output()
        .unwrap()
}

#[test]
fn env_03_t03_cli_status_migrate_seed_reset_round_trip() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../dev-data");
    let dir = tempfile::Builder::new()
        .prefix("env-03-t03-")
        .tempdir_in(root)
        .unwrap();
    let path = dir.path().join("development.db");
    let status = command(&path, "status");
    assert!(status.status.success());
    assert!(String::from_utf8_lossy(&status.stdout).contains("exists=false"));
    assert!(!path.exists());
    assert!(command(&path, "migrate").status.success());
    let before = std::fs::read(&path).unwrap();
    assert!(command(&path, "migrate").status.success());
    assert!(command(&path, "status").status.success());
    let seed = command(&path, "seed");
    assert!(seed.status.success());
    assert!(String::from_utf8_lossy(&seed.stdout).contains("seed_sets_applied=0"));
    assert_eq!(std::fs::read(&path).unwrap(), before);
    {
        let db = rusqlite::Connection::open(&path).unwrap();
        db.execute_batch("CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(pid REFERENCES parent(id)); INSERT INTO parent VALUES (1); INSERT INTO child VALUES (1); CREATE VIEW report AS SELECT * FROM child;").unwrap();
    }
    let reset = command(&path, "reset");
    assert!(
        reset.status.success(),
        "{}",
        String::from_utf8_lossy(&reset.stderr)
    );
    let db = rusqlite::Connection::open(&path).unwrap();
    assert!(db.prepare("SELECT * FROM parent").is_err());
    let version: u32 = db
        .query_row("SELECT version FROM schema_migrations", [], |r| r.get(0))
        .unwrap();
    assert_eq!(version, 1);
}

#[test]
fn env_03_t03_cli_refuses_reset_outside_development_and_reports_errors() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("campaign.db");
    assert!(command(&path, "migrate").status.success());
    let before = std::fs::read(&path).unwrap();
    let reset = command(&path, "reset");
    assert!(!reset.status.success());
    assert!(String::from_utf8_lossy(&reset.stderr).contains("Reset refused"));
    assert_eq!(std::fs::read(&path).unwrap(), before);
    assert!(!command(&path, "unknown").status.success());
    std::fs::write(&path, b"invalid database").unwrap();
    assert!(!command(&path, "status").status.success());
    assert_eq!(std::fs::read(&path).unwrap(), b"invalid database");
}
