## Ticket

- ENV-03-T01 — Select and integrate SQLite bridge/query layer.

## Summary

The native development app now creates/opens its configured local SQLite file at startup, with foreign-key enforcement enabled on every connection. SQL stays within a framework-independent Rust persistence crate; React has no direct database bindings or raw SQL commands.

## What I changed

- Selected rusqlite 0.40.2 with bundled SQLite and documented the choice in SDD §18 and `docs/persistence/sqlite_foundation.md`.
- Added private connection ownership, a busy timeout, corrupt-file rejection, and file create/reopen support under `packages/persistence`.
- Wired the development-only connection into Tauri managed state. Path precedence is process environment, `.env.local`, then the existing dev-data default; relative paths are checkout-relative.
- Added real SQLite tests and desktop path tests, exposed through `corepack pnpm test:native` and the root check command.
- Updated documentation and diagnostic wording to reflect the connection while keeping migration/reset/seed/bootstrap integration deferred.

## How to test / QA

- `corepack pnpm check` runs frontend/environment checks and native SQLite/path tests.
- `corepack pnpm dev` should report `Development SQLite ready` and reach Home. Stop and reopen to verify the same file can be reused.
- Use a disposable `MILITARY_MANAGEMENT_DB_PATH` for manual smoke. No campaign or schema is created by this ticket.
- Production continues to open without accessing the development file; campaign database selection remains later work.

Validation passed on the prepared Windows checkout: 40 frontend/environment tests, three real SQLite tests, and one native path test; Rust formatting and diff checks. Two native development launches reached Home with SQLite initialized. The same disposable file retained its test row and exact byte hash on reopen. Release packaging and fresh-machine setup were not rerun.

## Artifacts

- Checked-in Cargo lockfiles for the desktop app and persistence crate.
- Disposable databases and native build outputs are ignored.

## Checklist

- [x] Tests added / updated.
- [x] README / docs updated.
- [ ] Build verified on clean environment — existing prepared Windows checkout only.

## Related Tickets

- Dependency: ENV-02-T02.
- ENV-03-T02 through T05 own migrations, developer DB commands, transaction helpers, and bootstrap/doctor database readiness.
