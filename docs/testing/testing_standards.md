# Testing standards and coverage

## What deserves strong coverage

The agreed policy prioritizes confidence in behavior over a repository-wide percentage:

- Business/game rules: valid and invalid commands, boundary cases, state transitions, invariants, persistence consequences and reproducible seeded outcomes. Every implemented rule should have observable acceptance evidence; simulation bugs should gain named regression scenarios.
- Frontend components: user-visible states, interactions, validation, keyboard/accessibility behavior and failures. Prefer user-oriented assertions over implementation details or large snapshots.
- End-to-end: core player workflows, including resulting persisted state, interruption/recovery and failure paths. Code coverage percentages do not prove workflow coverage.
- Infrastructure: at minimum verify critical setup, configuration preservation, command failures, migrations, transactional rollback and data preservation.

At this foundation stage, coverage reports are diagnostic; no arbitrary global percentage gate is imposed. Low coverage identifies work to plan, not permission to leave implemented game rules untested. Feature reviews must identify their rules/workflows, associated tests, and any remaining gaps. Meaningful per-feature thresholds can be introduced when those systems exist.

## Commands and reports (ENV-04-T01)

`corepack pnpm test` runs Vitest with V8 coverage. It fails nonzero on test failure and writes `coverage/index.html`, `coverage/lcov.info` and `coverage/coverage-summary.json`, plus a terminal summary. Reports are generated even on test failures. Generated coverage is ignored by Git.

Coverage includes all application TS/TSX, package TypeScript and Node scripts, including files no test imports. Test files, type declarations and the desktop test-support directory are excluded. Preview and UI files remain visible; they are not removed to inflate the percentage. Executable scripts run in subprocesses are not measured by the parent Vitest process, so their coverage may be zero despite CLI smoke coverage.

`corepack pnpm test:watch` skips coverage for a quicker edit loop. Run `pnpm test` before review. `corepack pnpm check` includes the coverage-producing suite and separate native tests. The Rust SQLite implementation is exercised through Cargo tests; V8 reports do not measure Rust, native prerequisites, or E2E workflow completeness.

The suite uses Node, a UTC timezone established before worker startup, automatic mock/environment/global restoration, and timer cleanup after each test. Tests needing a fixed clock explicitly opt into fake timers. Tests must own disposable data and seed their randomness; the game RNG service is documented in [deterministic RNG](deterministic_rng.md). These settings reduce shared-state leakage but cannot make external I/O or arbitrary randomness deterministic.

Application imports use the same `@` source alias as the frontend. Colocated application/package tests and `tests/integration`, `tests/simulation`, and `tests/regression` are discovered. E2E and intentionally failing runner fixtures are excluded from ordinary discovery.

The runner self-test launches a separate Vitest process against one intentional assertion failure and verifies its error and exit status. That child disables coverage to avoid replacing the real report. Isolation checks verify restored clocks, environment variables, globals and spies.

## Existing evidence and later tickets

Infrastructure coverage includes runtime version boundaries, non-destructive provisioning, invalid CLI commands, real SQLite migrations/history validation, transaction rollback and database bootstrap/doctor smoke verification. See [database readiness](../persistence/database_bootstrap.md) and [transactions](../persistence/sqlite_transactions.md).

The testing foundation now includes React interaction tests, Playwright browser smoke tests, property testing, the shared invariant framework, deterministic RNG checks, the [scenario definition framework](scenario_framework.md), placeholder factories and the [Simulation Lab shell](simulation_lab.md). Real campaign scenarios and gameplay adapters remain in later tickets. These layers establish test infrastructure; actual gameplay coverage grows with each implemented feature.

To forward Vitest options, use explicit `corepack pnpm run test <options>`; pnpm?s `test` shorthand may interpret options itself. The initial measured baseline is 34.9% line coverage overall and 100% line/branch coverage for `scripts/environment.mjs`. These figures describe the current scaffold, not a target or proof of comprehensive behavior coverage.

## React interaction tests (ENV-04-T02)

Colocate interaction tests with their component and add `// @vitest-environment jsdom` at the top. Other tests retain the Node environment. The shared setup loads typed jest-dom matchers and explicitly registers React cleanup only for DOM suites. `@/test/render` provides `renderWithUser`, returning a fresh user-event instance plus the standard render result. Import `screen` and `within` directly from React Testing Library; use roles, accessible names and awaited interactions.

The initial suite exercises work queue filtering and data refresh, accessible table sorting, keyboard report activation, unavailable/empty inbox actions, and opening/dismissing a Base UI dialog with focus restoration. It uses the real components, React, Base UI and TanStack Table; only the application callback is a test spy. These tests establish reusable interaction coverage rather than claiming every component is covered.

jsdom 26.1.0 is pinned to support the repository's Node minimum without changing the runtime contract. It is a test DOM, not a layout engine or native WebView. Visual layout, browser-specific behavior and full player journeys still require Playwright/native validation in their owning tickets. No broad browser-API mocks or speculative provider wrappers are installed.

Reference: [Testing Library setup](https://testing-library.com/docs/react-testing-library/setup/) and [user-event interactions](https://testing-library.com/docs/user-event/intro/).

Repository tests can use the [migrated SQLite fixture](sqlite_test_harness.md) from ENV-04-T03; it owns a disposable file database and cleans up after the test.

See [property testing](property_testing.md) for seeded fast-check examples and failure replay (ENV-04-T05).

See the [invariant framework](invariant_framework.md) for shared registration, structured reports and assertion support (ENV-04-T06).

See [deterministic RNG](deterministic_rng.md) for seeded streams, versioning and the simulation randomness lint guard (ENV-04-T07).

See [aggregate validation](aggregate_checks.md) for stage ordering, failure behavior and the ENV-04-T08 configuration review (ENV-04-T09).

See [structured development logging](../development/structured_logging.md) for diagnostic context and logger tests (ENV-05-T02).
