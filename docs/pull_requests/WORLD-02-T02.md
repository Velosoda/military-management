# WORLD-02-T02 - Fixed regions and sectors with configurable layouts

## Ticket

- WORLD-02-T02

## Summary

Country geography now stores fixed regions and sectors with validated parent relationships and grid positions. The initial test layout is 2x2 regions with 3x3 sectors each (4 regions, 36 sectors); dimensions remain configurable.

## What I changed

- Added immutable CountryLayout, Region and Sector domain models and hierarchy validation.
- Added schema migration 4 with country layouts, regions and sectors. Composite foreign keys prevent cross-campaign parent references; unique positions and bounds checks prevent overlapping or out-of-range squares.
- Added transactional insertion and a snapshot-consistent country hierarchy query, ordered by region then sector row/column. Fixed identifiers, parentage, coordinates and dimensions cannot be updated. Territorial control remains separate.
- Recorded the layout and fixed-geography decisions in GDD/SDD. Coordinates are graph-node metadata, not movement edges; adjacency belongs to WORLD-02-T04.
- Added default/custom layout, invalid hierarchy, immutable geography, rollback, reopen and migration tests. Updated earlier version-dependent tests for the new schema.

- Use behavior-based names for this ticket's tests and record that convention in AGENTS.md; future tickets should extend existing behavior coverage rather than duplicate it.

## How to use / API examples

In a domain test or application module, using an import relative to the repository root:

```ts
import {
  createCountryLayout,
  createRegion,
  createSector,
  validateGeography
} from './packages/domain/src/geography/hierarchy';

const layout = createCountryLayout({ campaignId: 'campaign', countryId: 'country' });
const region = createRegion(
  {
    id: 'region-0',
    campaignId: 'campaign',
    countryId: 'country',
    name: 'Northwest',
    column: 0,
    row: 0
  },
  layout
);
const sector = createSector(
  {
    id: 'sector-0',
    campaignId: 'campaign',
    regionId: region.id,
    name: 'Sector 1',
    column: 0,
    row: 0
  },
  region,
  layout
);
validateGeography(layout, [region], [sector]);
```

This constructs one region and one sector; it does not generate a whole map or write to SQLite. A sector at column 3 is invalid for the default three-column layout. Override dimensions explicitly when creating the layout, for example `regionColumns: 5`. No operational-cell count or movement route is inferred.

Native callers use `CountryLayoutRecord`, `RegionRecord` and `SectorRecord` from `military_management_persistence::geography`. With an isolated migrated database containing the parent country:

```rust
// layout, region and sector are the corresponding native records.
db.transaction(|tx| {
    tx.insert_country_layout(&layout)?;
    tx.insert_region(&region)?;
    tx.insert_sector(&sector)?;
    Ok(())
})?;
let geography = db.country_geography(&layout.campaign_id, &layout.country_id)?;
```

Use `tx.country_geography(...)` inside an existing transaction. Reads return `None` for a missing/differently scoped layout; an existing empty layout returns empty region/sector lists. Inserts fail without valid parents. Any returned transaction error rolls back all the inserts, with no partial hierarchy.

Examples were reviewed against the APIs; equivalent complete setup and execution live in `packages/domain/src/geography/hierarchy.test.ts` and `packages/persistence/src/repositories/geography/tests.rs`. Native tests create temporary SQLite files and clean them up after closing connections.

## How to test / QA

1. From the repository root, run `corepack pnpm check` for domain, migration and repository coverage.
2. There is no new frontend workflow in this backend ticket. `corepack pnpm dev` still opens the title screen; creating a campaign does not yet generate countries/regions/sectors. The Strategic Map remains a placeholder.
3. Existing saves are not automatically upgraded on load. Migration 4 is tested against an isolated version-3 database, preserving country balance, campaign seed/time and updating the schema version. No user save reset is required.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, all 150 Vitest tests, 60 native tests and one doctest.
- Geography domain statement and branch coverage: 100%.
- `cargo fmt --manifest-path packages/persistence/Cargo.toml -- --check` and `git diff --check`: passed.
- Browser/desktop E2E and clean-machine builds were not run for this backend-only change.

## Artifacts

- Generated coverage report: `coverage/index.html` (ignored).
- No new UI screenshot or release artifact.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-02-T01: parent country persistence
- WORLD-02-T03: later cell classification
- WORLD-02-T04: later explicit movement connections
- MAP-01-T02: later map visuals
