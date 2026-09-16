use super::*;

#[test]
fn env_03_t01_creates_reopens_and_preserves_data() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("nested/campaign.db");
    {
        let db = Database::open(&path).unwrap();
        db.connection
            .lock()
            .unwrap()
            .execute_batch(
                "CREATE TABLE proof (value TEXT NOT NULL); INSERT INTO proof VALUES ('preserved');",
            )
            .unwrap();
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
