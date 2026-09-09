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

Coverage includes all application TS/TSX, package TypeScript and Node scripts, including files no test imports. Test files and type declarations are excluded. Preview and UI files remain visible; they are not removed to inflate the percentage. Executable scripts run in subprocesses are not measured by the parent Vitest process, so their coverage may be zero despite CLI smoke coverage.

`corepack pnpm test:watch` skips coverage for a quicker edit loop. Run `pnpm test` before review. `corepack pnpm check` includes the coverage-producing suite and separate native tests. The Rust SQLite implementation is exercised through Cargo tests; V8 reports do not measure Rust, native prerequisites, or E2E workflow completeness.

The suite uses Node, a UTC timezone established before worker startup, automatic mock/environment/global restoration, and timer cleanup after each test. Tests needing a fixed clock explicitly opt into fake timers. Tests must own disposable data and seed their randomness; the game RNG service remains ENV-04-T07. These settings reduce shared-state leakage but cannot make external I/O or arbitrary randomness deterministic.

Application imports use the same `@` source alias as the frontend. Colocated application/package tests and `tests/integration`, `tests/simulation`, and `tests/regression` are discovered. E2E and intentionally failing runner fixtures are excluded from ordinary discovery.

The runner self-test launches a separate Vitest process against one intentional assertion failure and verifies its error and exit status. That child disables coverage to avoid replacing the real report. Isolation checks verify restored clocks, environment variables, globals and spies.

## Existing evidence and later tickets

Infrastructure coverage includes runtime version boundaries, non-destructive provisioning, invalid CLI commands, real SQLite migrations/history validation, transaction rollback and database bootstrap/doctor smoke verification. See [database readiness](database_bootstrap.md) and [transactions](sqlite_transactions.md).

The existing React tests primarily check rendering/contracts. Interactive React Testing Library coverage belongs to ENV-04-T02; the Playwright harness belongs to ENV-04-T04. Scenario, property and invariant infrastructure retain their separate tickets. Completing ENV-04-T01 establishes the runner and reporting, not completion of those testing layers.

To forward Vitest options, use explicit `corepack pnpm run test <options>`; pnpm?s `test` shorthand may interpret options itself. The initial measured baseline is 34.9% line coverage overall and 100% line/branch coverage for `scripts/environment.mjs`. These figures describe the current scaffold, not a target or proof of comprehensive behavior coverage.
