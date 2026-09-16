# SQLite migrations (ENV-03-T02)

## Contract

Migrations are ordered, forward-only SQL files embedded in the persistence crate. Version 1 creates only `schema_migrations`; campaign tables belong to their owning tickets. The history stores version, name, SQL source, and a UTC application timestamp. Storing the source lets the runner detect edits without adding a hashing dependency. CRLF and LF are treated equivalently; all other source changes are rejected for applied versions.

`Database::open` still only opens/configures the connection. `Database::migrate` explicitly applies the embedded catalog, and `Database::schema_version` inspects validated history without creating tables. No history means version 0. Empty, gapped, mismatched, or newer-than-supported history is rejected without repair, reset, or downgrade.

The runner starts an [SQLite IMMEDIATE transaction](https://www.sqlite.org/lang_transaction.html) before inspecting history. This serializes migration writers across connections. All pending SQL and history rows commit together; any failure rolls the pending batch back. Existing committed versions remain intact. The connection's five-second busy timeout also applies here. Transaction ownership is internal to migrations; the reusable repository transaction helper is documented in [SQLite transactions](sqlite_transactions.md) (ENV-03-T04).

Native development startup calls the runner before publishing the database as managed state and prints the current schema version. Production campaign selection remains later work. The CLI migration/status/reset/seed wiring is documented in [DB developer commands](database_commands.md) (ENV-03-T03); [bootstrap/doctor readiness](database_bootstrap.md) is delivered by ENV-03-T05.

## Adding a migration

1. Add the next numbered SQL file under `packages/persistence/migrations/` and append it to the embedded catalog in `src/database/migrations.rs`. Versions must be contiguous from 1.
2. Never edit an applied migration. Add a new migration to evolve the schema.
3. Use only transactional SQL. Do not include transaction control (`BEGIN`, `COMMIT`, `ROLLBACK`), `VACUUM`, connection PRAGMAs, external database attachment, or writes to migration history. The runner owns the transaction and ledger. Files are trusted, reviewed repository source, not SQL loaded from users or save files.
4. Preserve data and add a real-SQLite upgrade test. Before introducing a destructive development migration, implement/verify the backup or checkpoint required by SDD §18. Version 1 is additive and has no destructive operation; this ticket does not introduce a backup subsystem.
5. Run `corepack pnpm check`. Migration tests cover fresh/repeat runs, upgrades, rollback, newer/edited/gapped history, concurrent connections, and line endings.

## Inspection and manual verification

Run `corepack pnpm dev` with a disposable `MILITARY_MANAGEMENT_DB_PATH`. The log should include `schema version 2` (WORLD-01-T01), and Home should load. Stop and reopen: the version should remain 2, with two history rows and unchanged application data. Migration 2 adds [campaign storage](campaign_storage.md); it does not create a campaign record.

From a SQLite inspection tool, use:

```sql
SELECT version, name, applied_at FROM schema_migrations ORDER BY version;
```

This is diagnostic SQL, not a frontend API. The canonical version is the validated ledger; there is no second mutable version counter in `PRAGMA user_version`. Opening an older unversioned development database preserves its existing tables and adds the ledger; later migrations must explicitly handle any table-name conflicts rather than silently claiming them.

## Validation evidence (2026-09-07)

`corepack pnpm check` passed 40 frontend/environment tests, 11 persistence tests, and one native development-path test (52 total). Rust formatting and diff checks passed. Native development startup created version 1 in `.cache/ENV-03-T02/native-smoke.db` and reached Home. A subsequent launch reached Home with the same single history row and unchanged database SHA-256. The local ignored helper is `.cache/ENV-03-T02-smoke.mjs`; sessions were stopped after testing. Production packaging and fresh-PC setup were not rerun for this development migration ticket.
