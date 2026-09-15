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
        .query_row("SELECT max(version) FROM schema_migrations", [], |r| {
            r.get(0)
        })
        .unwrap();
    assert_eq!(
        version,
        military_management_persistence::Database::open_read_only(&path)
            .unwrap()
            .schema_version()
            .unwrap()
    );
    assert_eq!(
        db.query_row("SELECT count(*) FROM campaign", [], |row| row
            .get::<_, u32>(0))
            .unwrap(),
        0
    );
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

#[test]
fn env_03_t05_bootstrap_preserves_records_and_health_is_read_only() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("nested/development.db");
    assert!(!command(&path, "health").status.success());
    assert!(!path.parent().unwrap().exists());
    let first = command(&path, "bootstrap");
    assert!(
        first.status.success(),
        "{}",
        String::from_utf8_lossy(&first.stderr)
    );
    assert!(String::from_utf8_lossy(&first.stdout).contains("seed_sets_applied=0"));
    {
        let db = rusqlite::Connection::open(&path).unwrap();
        db.execute_batch("CREATE TABLE proof(value TEXT); INSERT INTO proof VALUES ('preserved');")
            .unwrap();
    }
    let before = std::fs::read(&path).unwrap();
    assert!(command(&path, "bootstrap").status.success());
    assert!(command(&path, "health").status.success());
    assert_eq!(std::fs::read(&path).unwrap(), before);
    let db = rusqlite::Connection::open(&path).unwrap();
    assert_eq!(
        db.query_row("SELECT value FROM proof", [], |r| r.get::<_, String>(0))
            .unwrap(),
        "preserved"
    );
}

#[test]
fn env_03_t05_health_reports_pending_invalid_history_and_foreign_keys_without_repair() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("development.db");
    drop(rusqlite::Connection::open(&path).unwrap());
    let before = std::fs::read(&path).unwrap();
    let pending = command(&path, "health");
    assert!(!pending.status.success());
    assert!(String::from_utf8_lossy(&pending.stderr).contains(&format!(
        "expected {}",
        military_management_persistence::campaign_save::schema_version()
    )));
    assert_eq!(std::fs::read(&path).unwrap(), before);
    assert!(command(&path, "bootstrap").status.success());
    {
        let db = rusqlite::Connection::open(&path).unwrap();
        db.execute_batch("PRAGMA foreign_keys=OFF; CREATE TABLE parent(id INTEGER PRIMARY KEY); CREATE TABLE child(pid REFERENCES parent(id)); INSERT INTO child VALUES (99);").unwrap();
    }
    let before = std::fs::read(&path).unwrap();
    let invalid = command(&path, "health");
    assert!(!invalid.status.success());
    assert!(String::from_utf8_lossy(&invalid.stderr).contains("foreign-key violations"));
    assert_eq!(std::fs::read(&path).unwrap(), before);
    {
        let db = rusqlite::Connection::open(&path).unwrap();
        db.execute_batch("UPDATE schema_migrations SET sql='edited';")
            .unwrap();
    }
    let before = std::fs::read(&path).unwrap();
    assert!(!command(&path, "health").status.success());
    assert!(!command(&path, "bootstrap").status.success());
    assert_eq!(std::fs::read(&path).unwrap(), before);
}

#[test]
fn env_03_t05_corrupt_database_is_never_replaced() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("development.db");
    std::fs::write(&path, b"not a database").unwrap();
    assert!(!command(&path, "bootstrap").status.success());
    assert!(!command(&path, "health").status.success());
    assert_eq!(std::fs::read(&path).unwrap(), b"not a database");
}
