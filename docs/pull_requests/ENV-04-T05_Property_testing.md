## Ticket

- ENV-04-T05: Configure fast-check property testing.

## Summary

Adds property testing to the existing root Vitest workflow, with seeded examples against the real route resolver and a failure replay self-test.

## What I changed

- Pinned fast-check as a root development dependency; no production dependency changes.
- Added generated checks for route availability and unknown destinations, using 200 cases per property and an explicit seed.
- Verified counterexample shrinking, replay and assertion failure with an intentionally false property caught by the harness test.
- Documented authoring, reproducibility and future stateful testing under `docs/testing/`.

## How to test / QA

Run `corepack pnpm check`. For the property example alone, run `corepack pnpm run test apps/desktop/src/app/property-testing.test.ts`.

Validation: `corepack pnpm check` passed formatting, ESLint, TypeScript, all 53 Vitest tests (including the three new property/harness tests), 29 native tests, and the desktop test build. E2E was not rerun because production code and the browser harness are unchanged.

## Artifacts

Existing Vitest coverage reports remain under ignored `coverage/`. Failure output includes the fast-check seed, path and counterexample for replay.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Build verified on clean environment (validation uses the existing Windows workspace).

## Related Tickets

Depends on completed ENV-04-T01. The invariant registry (ENV-04-T06), simulation RNG (ENV-04-T07), and gameplay rules remain separate tickets.
