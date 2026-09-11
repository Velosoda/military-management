# Database developer commands (ENV-03-T03)

Run these from the repository root using `corepack pnpm <command>` (or `pnpm` with its shim enabled). The Node wrapper invokes the Rust `mm-db` binary from the persistence crate using locked dependencies. It does not implement a second SQLite driver or expose SQL to React. First use may compile the tooling and require dependency downloads; subsequent database operations are local.

| Command        | Behavior                                                                                                                                                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `db:status`    | Report configured path, existence, and validated schema version. Missing DBs are reported without creating the file or parent directory; existing DBs are opened read-only. Corrupt or incompatible history fails nonzero. |
| `db:migrate`   | Create/open the configured file and apply only pending embedded migrations.                                                                                                                                                |
| `db:seed`      | Migrate first, then report seed results. There are currently zero gameplay seed sets: output explicitly says `seed_sets_applied=0`. No campaign/fixture data is invented and existing records are preserved.               |
| `db:reset`     | Destructively clear user tables/views and reapply the schema, in one transaction, for a `.db` file inside this checkout's `dev-data` only. Other database files are untouched.                                             |
| `db:bootstrap` | Build tooling, create/migrate the database, apply defined seed sets (currently zero), and verify readiness without reset.                                                                                                  |

All failures propagate nonzero to the root command. `db:status` is read-only with respect to database files; compiling the CLI can write native build artifacts. None of these commands modifies `.env.local`.

## Path and reset boundary

The native app and CLI share the same resolver: process `MILITARY_MANAGEMENT_DB_PATH`, then `.env.local`, then `./dev-data/military-management-dev.db`. Relative paths resolve against the checkout even when the wrapper/binary is invoked from another working directory.

Migration/status/seed can use an explicitly configured external database path. Reset is stricter: it resolves existing ancestors and targets, rejects traversal or links escaping the allowed directory, rejects the directory itself, and requires the `.db` extension. A dangling link is rejected. This cannot reset a production save stored elsewhere.

Close the app and other DB tools before reset. The command acquires an exclusive SQLite transaction with the existing busy timeout. It drops the selected database's user schema and recreates the migration baseline atomically; it does not recursively delete directories or unlink database/journal files. On SQL/locking failure the transaction rolls back. Reset is intentionally destructive and is never called implicitly by migrate, seed, status, or bootstrap.

## Scope and dependency correction

The user approved correcting the circular ENV-03-T03 → ENV-01-T08 dependency: ENV-01-T08 requires the very database commands delivered here. T03 instead depends on completed ENV-01-T03 workspace scaffolding and ENV-03-T02 migrations. ENV-01-T08 remains In progress pending its full command-surface acceptance, including scenario workflows.

No gameplay seeds exist yet, so this ticket establishes the seed command and honest schema-ready result. Domain/scenario tickets must add real seed sets and their repeatability tests when those records are defined. The repository transaction helper is documented in [SQLite transactions](sqlite_transactions.md) (ENV-03-T04).

## Verification

`corepack pnpm check` includes real SQLite and compiled-CLI tests for migrate/repeat/seed/status/reset, missing-file status, data preservation, foreign-key-related tables/views, and outside-development reset refusal. Disposable test databases are used; no real campaign is reset.

For manual testing, set `MILITARY_MANAGEMENT_DB_PATH` to a disposable `.db` file under `dev-data`, run status → migrate → status → seed → reset → status, and verify the reported schema version. With a path outside `dev-data`, reset must fail without changing it.

Verified on Windows on 2026-09-08: all four root commands passed against an isolated development database. Initial status created no directory, migrate and reset reported version 1, and seed explicitly reported zero defined seed sets. A Windows junction under the test directory pointing outside `dev-data` was refused by reset, and the external fixture's hash remained unchanged. The compiled CLI suite also covers preservation, related tables/views, invalid databases, and outside reset refusal.

Bootstrap and read-only doctor integration is documented in [database readiness](database_bootstrap.md) (ENV-03-T05).
