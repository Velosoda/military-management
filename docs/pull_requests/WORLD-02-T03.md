# WORLD-02-T03 - Terrain with optional single-cell infrastructure

## Ticket

- WORLD-02-T03

## Summary

Operational cell metadata now represents one required terrain type plus zero or one infrastructure feature. A port or base occupies the same cell as its terrain; the whole cell remains one objective with no independently controllable sub-targets.

## What I changed

- Added immutable terrain and infrastructure catalogs and a validated metadata constructor in `packages/domain/src/geography/cell-metadata.ts`.
- Terrain values: forest, open-terrain, urban-area. Infrastructure values: road, bridge, factory, airfield, port, base, or null.
- Omitted infrastructure becomes null. Unknown types, arrays, multiple infrastructure entries, unexpected fields and legacy classification/featureType records are rejected instead of silently losing data.
- Updated GDD, SDD and the active backlog ticket to replace the former terrain-or-infrastructure classification with the accepted layered model.
- Added behavior-focused tests covering all 21 terrain/infrastructure combinations, normalization, immutability and invalid configurations.

- Recorded later facility footprints, partial control and terrain placement constraints in GDD/SDD and added GRID-02, CTRL-01-T04 and MAP-01-T04 backlog work. No facility/water implementation is included here.
- During coherence review, corrected PROC-02-T01's stale nonnegative-balance criterion to match the already agreed signed-balance rule; ticket statuses and order remain unchanged.

## How to use / API examples

Use this in a domain test, scenario or application module. The import below is relative to the repository root:

```ts
import { createCellMetadata } from './packages/domain/src/geography/cell-metadata';

const forest = createCellMetadata({ terrain: 'forest' });
// { terrain: 'forest', infrastructure: null }

const port = createCellMetadata({ terrain: 'open-terrain', infrastructure: 'port' });
// One immutable metadata record; no extra cell or sub-target is created.
```

These examples are exercised by the domain tests. Passing `infrastructure: ['port', 'road']` is a TypeScript error and fails runtime validation when malformed external input reaches the constructor. Optional infrastructure is a single value, not a collection. All declared combinations are currently representable; no terrain compatibility, movement cost or combat modifier rules are invented here.

This is metadata only. GRID-01-T01 owns cell identity, sector linkage and persistence; WORLD-02-T04 owns connections. There is no save migration, cell-generation command, frontend control or change to existing saves in this ticket.

## How to test / QA

1. From the repository root, run `corepack pnpm test -- packages/domain/src/geography/cell-metadata.test.ts` for the focused metadata tests.
2. Run `corepack pnpm check` for the full required gate.
3. No new screen needs manual testing. The existing `corepack pnpm dev` workflow is unchanged, and these types do not yet appear on the map.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, 154 Vitest tests, 60 native tests and one doctest.
- The first typecheck caught an ES2022-only property helper; it was replaced with the compatible helper before the successful full rerun.
- `git diff --check`: passed.
- Browser/desktop E2E and clean-machine builds were not run for this metadata-only change.

## Artifacts

- Generated coverage: `coverage/index.html` (ignored).
- No new UI or release artifact.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-02-T02: sector hierarchy
- WORLD-02-T04: future explicit connections
- GRID-01-T01: future operational cell persistence
