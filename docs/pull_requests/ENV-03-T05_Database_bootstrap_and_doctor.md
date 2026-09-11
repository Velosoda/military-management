## Ticket

ENV-03-T05 ? Integrate database readiness into bootstrap and doctor.

## Summary

Bootstrap now creates/migrates the configured development database, runs the defined seed path, and checks health without resetting existing records. Doctor reports database readiness through an existing native CLI without compiling tooling or changing the database.

## What changed

- Added idempotent `db:bootstrap` and read-only native health checks for current schema, migration history, SQLite integrity and foreign-key consistency.
- Connected repository bootstrap and doctor; missing/stale tooling gives a remediation instruction.
- Added real-SQLite CLI regressions for fresh/repeat setup, record preservation, pending schema, edited history, corrupt files and foreign-key violations.
- Adopted the user's revised GDD/SDD/backlog, repaired authority links, and restored ENV-03-T03/T04 completion from merged PRs. All 231 ticket IDs remain; this PR advances only ENV-03-T05.
- Recorded the approved dependency correction from incomplete ENV-01-T05 to completed ENV-01-T03, alongside ENV-03-T02/T03.

## How to test / QA

Run `corepack pnpm check`. Follow the isolated database procedure in [database bootstrap](../persistence/database_bootstrap.md): doctor initially fails without creating the DB; bootstrap creates it; doctor passes; repeated bootstrap preserves data/config.

There are zero gameplay seed sets today. Fresh-PC native prerequisite installation, scenario creation, and non-Windows native validation remain with their existing tickets. No gameplay/UI changes or new dependencies are included.

## Artifacts

No release bundle is needed for this development-tooling change.

## Validation

- `corepack pnpm check` passed: formatting, lint, strict type checks, 37 frontend/environment tests, 21 native unit tests, 5 compiled-CLI integration tests, and desktop test compilation.
- Windows root-command smoke passed: initial doctor failure created no DB directory; bootstrap created schema version 1; doctor passed; repeat bootstrap/doctor preserved an inserted record, database bytes and `.env.local`.
- Rust formatting and `git diff --check` passed.
- Full fresh-PC installation and non-Windows native execution were not tested; they remain outside this ticket's approved scope.

## Related tickets

ENV-03-T02/T03 provide migrations and CLI tooling; ENV-01-T05 remains In progress; ENV-06 owns gameplay scenario seeds.
