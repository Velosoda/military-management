# Invariant framework (ENV-04-T06)

`packages/shared/src/invariants.ts` provides a dependency-free, synchronous registry and runner, exported through the shared source entry point. Consumers supply a typed snapshot and checks; the framework owns no campaign state, persistence, randomness or global registration.

## Contract

Create a registry with `createInvariantRegistry<State>(definitions)`. Each definition has a stable unique `id`, a human-readable `description`, and a pure `check(snapshot)` returning zero or more issues. Each issue carries a message and optional stable entity ID and field path. Empty registries, duplicate IDs and blank metadata are rejected so missing registration cannot silently pass.

`list()` exposes metadata for discovery. `run(snapshot)` evaluates every check in registration order and returns a JSON-serializable report with `passed` and ordered results. Results distinguish `passed`, `failed` (rule violations), and `error` (a checker threw). Both violations and checker errors make the report fail; later checks still execute. Result ordering follows registration and each check's issue order, without timestamps or generated IDs.

Automated tests call `assertInvariants(report)` to throw an `InvariantViolationError` on failure. The error retains the complete structured report, including entity and field details. The future Simulation Lab can display that same report without importing Vitest or translating exceptions into rule violations.

Checks must be synchronous, deterministic, side-effect-free and operate on already loaded state. The readonly input type is shallow: callers and check authors remain responsible for nested state immutability. The runner does not clone or freeze potentially large campaign snapshots. Registry definitions and returned metadata are copied; there is no cross-run results cache.

## Validation and boundaries

`corepack pnpm check` includes the framework tests. A deliberately invalid, test-only quantity fixture asserts exact invariant ID, entity ID, field and message. Tests also cover valid input, repeated execution, JSON round-trip, thrown checkers, continuing after errors, invalid registration and caller metadata mutation.

The fixture is not an inventory implementation. Actual domain rules belong to their feature tickets. Simulation Lab controls belong to ENV-06-T03; transaction-boundary enforcement belongs to DAY-01-T03. This ticket supplies the shared reporting contract those consumers can use.
