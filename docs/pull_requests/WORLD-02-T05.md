# WORLD-02-T05 - Reusable BorderCrisis geography scenario

## Ticket

- WORLD-02-T05

## Summary

Later movement, contact and control tests now have a deterministic two-country
geography fixture with real domain validation. It provides two border crossings,
so tests can exercise direct paths, detours and disconnected destinations.

## What I changed

- Added [BorderCrisis](../../packages/scenarios/src/border-crisis.ts): 12 cells,
  two bases, forest, an airfield and 16 explicit cardinal connections. Country,
  region and sector records use the existing domain constructors.
- Added scoped fixture invariants and graph queries derived from current cell
  and connection data; no cached graph can conceal fixture edits.
- Added behavior tests for cross-border traversal, alternate/blocked routes,
  seeded rebuild/reset isolation and corrupted fixture rejection.
- Recorded accepted movement design in GDD/SDD: broad destinations resolve to
  cell routes, player-adjustable waypoints, explicit initial placement at the
  Primary Base unless another location is supplied, and later orders using the
  current position. Partial-leg redirection remains a decision for OPS-02.

- Recorded the playable-scenario contract and deferred SCEN-01 work: complete
  campaigns use the normal simulation; optional persistent triggers issue normal
  commands and force situations rather than outcomes. No scripted runner or
  scenario picker is implemented by this ticket.

## How to use / API examples

See the [ASCII layout and API guide](../testing/border_crisis.md) for registration,
build, route queries and reset. Equivalent calls are exercised in the tests.
This is an in-memory authored fixture. It does not generate or save a playable
world, move units, resolve contact/control or appear in the Simulation Lab.

## How to test / QA

1. From repository root, run `corepack pnpm test -- packages/scenarios/src/border-crisis.test.ts`.
2. Run `corepack pnpm check` for all required quality checks.
3. No frontend behavior changed and no new manual UI procedure applies.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, 178 Vitest tests (including 16 BorderCrisis tests), 60 native tests and one doctest.
- Backlog validation: 275 unique, ten-column ticket rows; only WORLD-02-T05 status changed. `git diff --check` passed.
- Browser/desktop E2E and clean-machine build were not run; no UI changes.

## Artifacts

- [Fixture guide](../testing/border_crisis.md); generated coverage under ignored `coverage/`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-02-T04: cardinal connection and routing model
- GRID-01-T02: later persisted reference grid; reuse this authored fixture
- OPS-02: route proposal, player override and preview
