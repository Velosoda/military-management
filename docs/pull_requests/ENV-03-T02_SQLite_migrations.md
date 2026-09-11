## Ticket

- ENV-03-T02 — Create migration runner and schema version table.

## Summary

Native development startup now applies ordered, embedded SQLite migrations and reports its schema version. A repeat startup skips applied migrations; a failed upgrade rolls back all pending changes without losing existing committed data.

## What I changed

- Added the version-1 migration history table and explicit `migrate` / read-only `schema_version` persistence methods.
- Added transactional migration execution and rejection of altered, gapped, empty, or newer history. Applied source is immutable apart from portable line endings.
- Kept SQL inside persistence and wired migration startup into Tauri's existing development lifecycle.
- Added real-SQLite regression tests and migration authoring/inspection documentation.

## How to test / QA

- Run `corepack pnpm check` for frontend/environment and native tests.
- Run `corepack pnpm dev` with a disposable database path. Expect Home and a log reporting schema version 1; repeat startup must preserve the single history row.
- Query `schema_migrations` with an inspection tool as documented in `docs/persistence/sqlite_migrations.md`.

Validation: the full check passed all 52 tests. Rust formatting and diff checks passed. Native startup reached Home at version 1; repeat startup preserved both the single history row and the database's exact bytes. Local ignored smoke evidence is under `.cache/ENV-03-T02*`. Production packaging was not rerun.

## Artifacts

- Embedded SQL under `packages/persistence/migrations/`.
- Disposable smoke databases and native build artifacts remain ignored.

## Checklist

- [x] Tests added / updated.
- [x] README / docs updated.
- [ ] Build verified on clean environment — prepared Windows checkout only.

## Related Tickets

- Depends on completed ENV-03-T01.
- DB developer commands, gameplay transaction helpers, bootstrap/doctor integration, and campaign tables remain separate tickets.
