## Ticket

- WORLD-01-T01 — Create Campaign entity and persistence

## Summary

Adds validated campaign metadata and native SQLite storage. Each save file holds at most one campaign; identity, full unsigned seed, calendar time, versions and status survive closing and reopening the file.

## What I changed

- Added the pure TypeScript Campaign entity with the agreed 2005-01-01 default and support for historical calendar timestamps.
- Added additive migration 2, singleton/validation constraints and immutable identity/root-seed protection.
- Added read and transaction-scoped insert repository methods. Duplicate creation and failed transactions preserve existing data.
- Made campaign schema-version updates atomic with migrations and updated migration smoke expectations.
- Replaced the scenario campaign placeholder with the real domain entity and documented the storage contract in the SDD.

## How to test / QA

- `corepack pnpm check` runs domain/property and native repository/migration tests.
- `corepack pnpm test:e2e` checks production navigation and both Lab workflows.
- `corepack pnpm dev` migrates the development database to version 2 without creating a campaign. EmptyWorld still loads/resets in the Lab.
- There is no new-game UI, native command bridge, clock advancement or campaign-list screen in this ticket.
- Validation passed: 121 Vitest tests, 38 native tests, five browser workflows, formatting/lint/typechecking, and isolated root database bootstrap/status at schema version 2.

## Artifacts

- `docs/persistence/campaign_storage.md`: representation, repository usage and limitations.
- Generated coverage/Playwright reports remain ignored.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated, including pertinent SDD decisions
- [ ] Build verified on clean environment — hosted CI supplies clean-checkout validation.

## Related Tickets

- Dependencies: ENV-03-T02, ENV-04-T03.
- WORLD-01-T02 owns creation commands; WORLD-01-T03 owns loading/version compatibility; WORLD-03 owns the clock.
