## Ticket

- ENV-04-T06: Create invariant test framework.

## Summary

Adds a shared invariant registry and runner that produce structured reports for automated tests and future Simulation Lab consumers. Invalid fixture data fails with exact rule, entity, field and cause information.

## What I changed

- Added typed checks, issues and pass/failure/error results in the dependency-free shared package.
- Added stable-order execution, discoverable metadata and assertion errors retaining the full report.
- Rejected empty/ambiguous registration and made checker exceptions fail the report while remaining checks continue.
- Added six tests and documented snapshot ownership and consumer boundaries.

## How to test / QA

Run `corepack pnpm check`, or `corepack pnpm run test packages/shared/src/invariants.test.ts` for focused validation.

Validation passed: formatting, ESLint, strict TypeScript, 59 Vitest tests, 29 native tests and the desktop test build. The invalid fixture verifies exact diagnostics and JSON serialization. Browser E2E was not rerun; application screens and browser configuration are unchanged.

## Artifacts

Vitest coverage reports are under ignored `coverage/`. Framework API and integration guidance: `docs/testing/invariant_framework.md`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Build verified on clean environment (validated in the existing Windows workspace).

## Related Tickets

Depends on completed ENV-04-T01. Simulation Lab controls remain ENV-06-T03; transaction-boundary enforcement remains DAY-01-T03. The quantity fixture is test-only and does not implement future inventory rules.
