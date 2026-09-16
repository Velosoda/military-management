# SQLite repository test harness (ENV-04-T03)

`packages/persistence/src/database/test_support.rs` provides `TestDatabase` to tests inside the persistence crate. It is compiled only under `cfg(test)` and uses the existing tempfile dev dependency. Production builds and frontend code gain no test API or dependency.

Each fixture creates a unique OS temporary directory and file-backed SQLite database, using `Database::open` and the real embedded migration runner. Tests begin at the current schema with foreign keys enabled. The harness does not read `.env.local`, consult `MILITARY_MANAGEMENT_DB_PATH`, invoke reset, or seed a campaign. The fixture owns its connection and temporary directory, closing the connection before directory cleanup.

## Usage

Colocate a repository test inside the persistence crate so it can use the repository implementation without exposing SQL outside that boundary:

```rust
use crate::test_support::TestDatabase;

#[test]
fn repository_example() {
    let fixture = TestDatabase::new().unwrap();
    let database = fixture.database();
    assert!(database.foreign_keys_enabled().unwrap());
    // Call typed repository methods with database or its transaction context.
    // fixture.path() also supports scoped reopen/persistence assertions.
    fixture.close().unwrap();
}
```

Call `close().unwrap()` on the success path so cleanup errors fail the test. Automatic field drop performs best-effort cleanup on ordinary scope exit or panic unwinding, including SQLite sidecars. Close any extra connections/handles opened through `path()` before cleanup, especially on Windows. Process termination without unwinding cannot guarantee cleanup.

Keep tests for missing files, initial database creation, migration failure, CLI path resolution and destructive reset on their specialized fixtures: those deliberately need a database that is not already migrated. This harness is the reusable baseline for repository behavior. It is not an exported cross-package test service; shared scenario/application test support can be extracted when a concrete consumer exists.

## Validation

Run `corepack pnpm test:native` or the aggregate `corepack pnpm check`. Harness regressions verify automatic migration, foreign keys, transactional repository-style writes/rollback, reopening persisted data, concurrent fixture isolation, explicit cleanup, and cleanup of a WAL database during panic unwinding. The existing foreign-key enforcement regression also uses the harness.

The repository-style probe creates a test-only notes table; it introduces no gameplay schema. Rust tests exercise actual bundled SQLite. No Node SQLite substitute is used.
