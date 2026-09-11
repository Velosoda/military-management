## Ticket

- ENV-04-T09: Add aggregate `pnpm check`.

## Summary

Completes validation of the existing root quality gate: formatting, lint, strict TypeScript, Vitest including invariants, and native tests run in stable order and stop on failure. Also reviews the completed ENV-04-T08 configuration as explicitly requested.

## What I changed

- Added six subprocess tests against the actual root aggregate command, proving successful ordering and failure propagation at every stage in disposable fixtures.
- Documented prerequisites, stage coverage, failure recovery, invariant discovery and separate browser/CI responsibilities.
- Updated the README command description and stale testing-foundation documentation.
- Retained ENV-04-T08 as Completed: its configuration already satisfies its acceptance criteria; no tool/configuration repair was needed.

## How to test / QA

Run `corepack pnpm check`. Focused orchestration tests: `corepack pnpm run test tests/integration/check-command.test.mjs`.

Validation: `corepack pnpm check` passed formatting, ESLint, strict TypeScript, 72 Vitest tests (including six aggregate orchestration cases), 29 native tests and the desktop test build. E2E was not rerun because this change affects no browser workflow.

ENV-04-T08 audit: actual ESLint configuration rejected a `debugger` probe in all six package locations; TypeScript resolved strict mode for root, desktop app and desktop Vite projects; Prettier rejected deliberately malformed TypeScript formatting. These temporary in-memory/ignored probes did not alter application sources.

## Artifacts

Existing ignored coverage/native build outputs. See `docs/testing/aggregate_checks.md` for the quality-gate contract. Test fixture directories are removed after each orchestration case; nested corepack network access is disabled.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Build verified on clean environment (validated in the existing Windows workspace).

## Related Tickets

Depends on completed ENV-04-T01 and ENV-04-T08. Invariant/RNG tests delivered by ENV-04-T06/T07 are included through ordinary Vitest discovery. Browser E2E remains a separate command; the CI pipeline remains ENV-05-T01. No new game logic, automatic Git hook or browser prerequisite was introduced.
