## Ticket

ENV-04-T03: Create real-SQLite test harness.

## Summary

Repository tests can now start with an isolated file-backed SQLite database using the production connection configuration and migrations. The fixture owns its database and temporary directory, closing SQLite before cleanup on completion or panic unwinding.

## What changed

- Added a cfg(test)-only TestDatabase fixture with database/path access and explicit fallible cleanup.
- Verified migrations, repository-style commits/rollback, reopen persistence, parallel isolation, and WAL cleanup after panic.
- Adopted the fixture in the existing foreign-key enforcement test and documented usage/ownership boundaries.

## How to test / QA

Run `corepack pnpm check` or `corepack pnpm test:native`. Tests use unique temporary directories and do not consult the development database configuration. The intentional panic is caught and its exact payload checked so the cleanup test cannot pass because of an earlier unexpected failure.

## Validation

- `corepack pnpm check` passed: formatting, lint, strict type checks, 50 Vitest tests, 24 native unit tests, 5 compiled-CLI tests, and desktop test compilation.
- All three harness regressions passed, including parallel isolation and cleanup after the exact expected panic. The existing foreign-key test passed using the migrated fixture.
- Rust formatting and `git diff --check` passed.
- No release packaging or native UI smoke was required for this test-only change.

## Artifacts and limits

No persistent fixture artifacts or release packaging. The harness is internal to persistence tests; future cross-package support should follow an actual consumer. Hard process termination is outside panic-unwind cleanup guarantees. No production schema, behavior, dependencies or frontend API changed.

## Related tickets

Completed ENV-03-T02 migrations and ENV-04-T01 test runner are dependencies. ENV-06 scenarios and WORLD-01 campaign persistence remain separate work.
