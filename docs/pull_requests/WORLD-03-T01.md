# WORLD-03-T01 - Fixed 15-minute campaign clock

## Ticket

- WORLD-03-T01

## Summary

The domain can now advance a validated campaign timestamp by one fixed 15-minute
tick. It returns a new immutable campaign and preserves all other metadata;
96 transitions advance exactly 24 hours.

## What I changed

- Added [advanceCampaignClock](../../packages/domain/src/campaign/clock.ts) and
  `SIMULATION_TICK_MINUTES`, exported through the domain entry point.
- Reused campaign validation for calendar bounds and metadata. Missing current
  time fails instead of applying the new-campaign default. Overflow fails before
  returning a new state; no rounding or host time is involved.
- Added behavior/property tests for exact increments, 96-tick days, historical
  timestamps, leap-year/year boundaries, immutable results and invalid inputs.
- Documented the clock ownership contract in SDD section 7.1.
- As approved, carried forward the unmerged geography planning updates: water
  and coastal relationships, urban waterfront ports, multi-cell city/capital
  identity, and minimum facilities for the shared two-country island. Future
  GRID-02/GEN-01 tickets own implementation; existing ticket statuses are preserved.

## How to use / API examples

From a test or application module, with this import relative to repository root:

```ts
import { advanceCampaignClock, createCampaign } from './packages/domain/src/index';

const campaign = createCampaign({
  id: 'example',
  name: 'Clock example',
  seed: 42n,
  schemaVersion: 2,
  simulationVersion: 'fixture-v1'
});
const next = advanceCampaignClock(campaign);
new Date(next.gameTimeMinutes * 60_000).toISOString();
// '2005-01-01T00:15:00.000Z'
// campaign still represents '2005-01-01T00:00:00.000Z'

let oneDayLater = campaign;
for (let tick = 0; tick < 96; tick += 1) {
  oneDayLater = advanceCampaignClock(oneDayLater);
}
// oneDayLater.gameTimeMinutes - campaign.gameTimeMinutes === 1440
```

Equivalent increments and repeated transitions execute in the clock tests. The
schema version here is fixture metadata, not instructions to create a current
SQLite save. The clock takes an existing valid Campaign; it creates no files and
requires no cleanup. The loop illustrates arithmetic, not the production
AdvanceTime command: transaction boundaries, causal events, interruption and
committing the timestamp belong to WORLD-03-T02 and later simulation integration.
Do not update frontend campaign state as an alternate authoritative clock.

## How to test / QA

1. Run `corepack pnpm test -- packages/domain/src/campaign/clock.test.ts` from root.
2. Run `corepack pnpm check` for the full quality gate.
3. No new UI is available. `corepack pnpm dev` still opens the existing campaign
   shell; this ticket does not wire the AdvanceTime button or scenario stepping.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, 186 Vitest tests (including eight clock tests), 60 native tests and one doctest.
- Backlog validation: 276 unique ten-column rows; only WORLD-03-T01 status changed, new geography dependencies resolve. `git diff --check` passed.
- No browser/desktop E2E or clean-machine build; no frontend changes.

## Artifacts

- Generated coverage report: ignored `coverage/index.html`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-01-T01: campaign timestamp representation
- WORLD-03-T02: transactional AdvanceTime orchestration
- WORLD-03-T03: failed-tick rollback
- WORLD-03-T04: frontend time controls
