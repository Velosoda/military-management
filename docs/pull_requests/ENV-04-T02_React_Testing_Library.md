## Ticket

ENV-04-T02: Configure React Testing Library.

## Summary

Adds DOM interaction tests to the existing Vitest runner. Representative game components and the Base UI dialog are now tested through user-facing controls, including keyboard actions and focus restoration.

## What changed

- Added test-only React/DOM Testing Library, user-event, jest-dom, and jsdom dependencies.
- Added opt-in DOM setup, explicit cleanup, typed matchers and a small render/user utility. Node suites retain their existing environment.
- Tested activity filtering, stale-filter fallback, empty queues, table sorting, keyboard report actions, disabled/empty inbox states and dialog dismissal/focus return.
- Updated the kickoff workflow per the user's direction: routine foundation work proceeds without mandatory questions; important ambiguities and gameplay requirements still require clarification.

## How to test / QA

Run `corepack pnpm check`. Interaction tests run from the ordinary root test command and contribute to `coverage/index.html`. Read [testing standards](../testing/testing_standards.md) for the per-file DOM opt-in and helper usage.

## Validation

- `corepack pnpm check` passed: formatting, lint, strict type checks, 50 Vitest tests, 26 native tests, and desktop test compilation.
- All eight new DOM interaction tests passed both in isolation and in the full coverage suite.
- Work queue and inbox summary: 100% line/branch coverage. Data table: 100% lines, 94.73% branches. Overall V8 line coverage is 38.81%; native code is not measured by V8.
- Verified test-support files are excluded from coverage. `git diff --check` passed.
- No release packaging or native UI smoke was needed for this test/tooling-only change.

## Artifacts and limits

Ignored coverage reports. jsdom does not verify visual layout or native WebView behavior; E2E remains ENV-04-T04. No production component behavior changed.

## Related tickets

ENV-02-T04 (real Base UI primitives) and ENV-04-T01 (Vitest/coverage runner) are completed dependencies. Only ENV-04-T02 advances in this PR.
