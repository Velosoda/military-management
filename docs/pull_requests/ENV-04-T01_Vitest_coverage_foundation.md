## Ticket

ENV-04-T01 ? Configure Vitest unit/integration runner.

## Summary

`pnpm test` now produces coverage reports including untested source files. The runner verifies assertion failures produce a nonzero exit status, resolves the frontend alias, and prevents time/mock/environment changes leaking between tests.

## What changed

- Enabled V8 terminal, HTML, LCOV and JSON-summary reports for application, package and script sources, including files not imported by tests.
- Established UTC before workers start, automatic spy/environment/global cleanup, and timer restoration. Kept watch mode free of coverage overhead.
- Added isolated runner self-tests and a provisioning regression for invalid configuration templates.
- Recorded the agreed testing policy: strong game-rule, frontend interaction and E2E workflow coverage; critical infrastructure tests; no arbitrary repository-wide percentage gate.

## How to test / QA

Run `corepack pnpm check`, then open `coverage/index.html`. Untested application/preview/CLI sources remain visible. The intentional-failure child process is expected to fail while its parent self-test passes; the fixture is excluded from ordinary discovery.

## Validation

- `corepack pnpm check` passed: format, lint, type checks, 42 Vitest tests, 26 native tests and desktop test compilation.
- Verified HTML/LCOV/JSON outputs exist and include unimported source at zero coverage while excluding test fixtures.
- `corepack pnpm run test --config tests/fixtures/runner/vitest.config.mjs` returned exit 1 for the expected assertion failure. Use explicit `run test` when forwarding Vitest options.
- Baseline: 34.9% lines, 69.69% branches overall; the environment provisioning helper has 100% line/branch coverage. UI interaction and E2E coverage remain future work; native coverage is not measured by V8.
- `git diff --check` passed. No release packaging was needed for test/config/documentation changes.

## Artifacts

Ignored `coverage/index.html`, `coverage/lcov.info`, and `coverage/coverage-summary.json`.

## Related tickets and limits

ENV-04-T02 owns interactive React Testing Library setup; ENV-04-T04 owns Playwright. Strong feature-specific tests are required as gameplay is implemented. V8 measures JavaScript/TypeScript, not Rust or E2E workflow completeness. No gameplay/UI behavior or dependencies changed.
