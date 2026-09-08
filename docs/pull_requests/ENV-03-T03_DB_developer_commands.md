## Ticket

- ENV-03-T03 — Add DB developer commands.

## Summary

Root database commands now use the same native SQLite driver, migrations, and path resolver as the development app. Status is read-only; reset is restricted to this checkout's development data and recreates the schema transactionally.

## What I changed

- Implemented `db:migrate`, `db:status`, `db:seed`, and `db:reset` through a Rust CLI and the root Node wrapper, with nonzero error propagation.
- Shared path precedence between CLI and desktop: environment override, `.env.local`, then the existing default. Relative paths are checkout-relative.
- Added canonical path checks for reset, including existing ancestors and junction/symlink targets. Reset drops user schema and reapplies migrations in a transaction; it does not delete directories or neighboring databases.
- Added real-SQLite and compiled-CLI regression tests for command behavior, repeatability, data preservation, and invalid/outside reset targets.
- Corrected the circular dependency from ENV-01-T08 to completed ENV-01-T03 with user approval. ENV-01-T08 remains In progress.
- Preserved the user's move of authoritative documents into `docs/build`, updated links and formatting exclusions, and excluded `docs/commands.md` as local scratch work.

## How to test / QA

- Run `corepack pnpm check`.
- With a disposable `.db` path under `dev-data`, run `corepack pnpm db:status`, `db:migrate`, `db:seed`, `db:reset`, then `db:status`.
- Root command smoke passed: missing status created no directory, migration reached version 1, seed reported zero defined sets, reset recreated version 1, and status reported the existing version.
- Windows junction smoke passed: reset refused an escaping target and preserved the outside file's exact hash.
- Seed limitation: no gameplay seed sets are defined yet. The command prepares the schema and explicitly reports `seed_sets_applied=0`; it does not invent campaign data. Bootstrap integration remains ENV-03-T05.

All quality-gate stages passed: formatting, lint, strict TypeScript, 37 frontend/environment tests, 15 native unit tests, and two compiled-CLI tests (54 total). The desktop test build and Rust formatting checks passed. The initial format check failed on relocated design documents and scratch notes; updating the exclusions resolved it. Tests and compile were run separately while that documentation change was pending.

## Artifacts

- Native `mm-db` binary under the ignored desktop target directory.
- Disposable CLI smoke databases under ignored `dev-data` and `.cache` directories.

## Checklist

- [x] Tests added / updated.
- [x] README / docs updated.
- [ ] Build verified on clean environment — prepared Windows checkout only.

## Related Tickets

- Dependencies: ENV-03-T02 and ENV-01-T03.
- ENV-01-T08, gameplay transaction helper ENV-03-T04, bootstrap/doctor integration ENV-03-T05, and gameplay/scenario seeds remain separate work.
