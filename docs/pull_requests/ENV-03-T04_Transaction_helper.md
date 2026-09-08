## Ticket

- ENV-03-T04 — Define transaction helper.

## Summary

Added a reusable persistence transaction boundary so related repository writes commit together, or roll back if callback execution or commit fails. A transaction context shares the connection internally without exposing SQL to application code or React.

## What I changed

- Added `Database::transaction` and a public context with crate-private connection access for future typed repository operations.
- Commit only on success; preserve callback errors, roll back SQL/commit failures, and fail promptly on nested or busy connection use.
- Documented contention, panic behavior, context reuse, and the limits of SQL rollback.
- Added file-backed SQLite regression tests for successful record/event commit, callback failure, SQL failure, deferred-constraint commit failure, panic unwind, and nested calls.

## How to test / QA

- Run `corepack pnpm check` or `corepack pnpm test:native`.
- The transaction tests force failures after writes and verify original data remains, including after reopening the database. Normal failures are followed by successful retry checks.
- No visible UI change is expected, and no actual campaign is modified.

Validation passed: full `corepack pnpm check`, all 60 tests (including six new transaction cases), desktop test compilation, Rust formatting, and diff checks. Production packaging was not rerun for this persistence-only change.

## Artifacts

- Tests use disposable SQLite files; native outputs remain ignored.

## Checklist

- [x] Tests added / updated.
- [x] README / docs updated.
- [ ] Build verified on clean environment — prepared Windows checkout only.

## Related Tickets

- Depends on ENV-03-T01.
- Gameplay repositories, AdvanceDay, and event services consume this boundary in later tickets. Bootstrap/doctor integration remains ENV-03-T05.
