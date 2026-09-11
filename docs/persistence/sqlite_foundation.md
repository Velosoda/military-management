# SQLite foundation (ENV-03-T01)

## Decision and ownership

Use [rusqlite](https://docs.rs/rusqlite/0.40.2/rusqlite/) 0.40.2 with bundled SQLite, implemented as a Rust crate in `packages/persistence`. This provides a native connection without a separately installed SQLite library or Node runtime. The crate has no React or Tauri dependency. Its private connection is protected by a mutex; future typed repository operations belong inside this boundary. No general SQL execution command or frontend database binding is exposed.

The [Tauri SQL plugin](https://v2.tauri.app/plugin/sql/) exposes JavaScript load/select/execute operations. We do not need that surface for this ticket. A direct native driver keeps the existing rule that React receives application read models and issues application commands. Choosing Rust for the SQLite adapter does not decide the implementation language of future domain/simulation logic or build those commands early.

## Development connection

`corepack pnpm dev` creates/opens a file database during native setup and retains it as managed state. Each connection enables and verifies foreign keys before use and sets a five-second busy timeout. Existing data is preserved; invalid database files produce a startup error rather than being replaced. ENV-03-T02 now runs the embedded schema migrations during native development startup; it does not create a campaign or seed gameplay tables. See [migration workflow](sqlite_migrations.md).

Database path precedence is the process environment's `MILITARY_MANAGEMENT_DB_PATH`, then the same key in the checkout's `.env.local`, then `./dev-data/military-management-dev.db`. Relative paths resolve against the checkout, independent of the terminal's working directory. An empty value or `:memory:` is rejected. Parent directories are created when needed. `.env.local` is read without changing the process environment or overwriting the file.

The development database is opened only in debug builds. Production does not open the development file; selecting a campaign database belongs to later campaign/save work. Browser preview has no database or substitute implementation. No raw SQL crosses Tauri IPC.

## Validation

`corepack pnpm test:native` runs real SQLite tests and desktop path tests. It uses the checked-in Cargo lockfiles and the desktop target directory for build reuse. `corepack pnpm check` includes these native tests after the existing frontend/environment checks; a Rust/MSVC development toolchain is now required for the full check.

Tests create disposable file databases, write and reopen a value, reject invalid foreign keys on initial and subsequent connections, preserve corrupt-file bytes on rejection, and verify path selection. Test-only SQL creates fixtures, not campaign migrations.

For native smoke, set `MILITARY_MANAGEMENT_DB_PATH` to a disposable path, run `corepack pnpm dev`, and confirm the terminal prints `Development SQLite ready` and the app reaches Home. Stop and reopen against the same file. Inspect the file with a separate SQLite connection if desired; foreign keys are connection-local, so the native tests verify enforcement through our connection factory.

Verified on Windows on 2026-09-07: `corepack pnpm check` passed all 40 existing tests plus three SQLite tests and one desktop path test. Rust formatting checks passed. Two native development launches using `.cache/ENV-03-T01/native-smoke.db` reached Home and reported foreign keys enabled. A fixture row inserted between launches and the database's SHA-256 hash were unchanged after native reopen. The fixture exists only in ignored test data; no production schema was added. Both test sessions were stopped. Native smoke helper: `.cache/ENV-03-T01-smoke.mjs` (local, ignored). Fresh-machine installation and release packaging were not rerun for this development-connection ticket.

## Deferred work

Migration/schema tracking is delivered by ENV-03-T02. Developer commands are delivered by ENV-03-T03; `db:status` opens existing databases read-only and does not create missing ones. The [transaction helper](sqlite_transactions.md) is delivered by ENV-03-T04. [Bootstrap/doctor readiness](database_bootstrap.md) is delivered by ENV-03-T05. The TypeScript persistence package manifest remains the workspace ownership marker; it exports no placeholder frontend SQL API.

For new repository tests, use the [SQLite test harness](../testing/sqlite_test_harness.md) (ENV-04-T03) to start with a migrated disposable database.
