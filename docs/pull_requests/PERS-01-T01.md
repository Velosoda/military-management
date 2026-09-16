# PERS-01-T01 - Persistent people and seeded recruits

## Ticket

- PERS-01-T01

## Summary

Adds persistent personnel and a reusable seeded recruit factory. People retain
identity, citizenship, serving country, birthday, attributes and availability
independently of training stage. There is no roster UI or automatic population yet.

## What I changed

- Colocated the Person model, age calculation, recruit factory and domain tests
  under `packages/domain/src/person/`.
- Added typed Person storage and native tests under `packages/persistence/src/repositories/person/`.
  Migration 5 enforces country scope, attribute ranges, wound/status consistency,
  timestamp ordering and retention. The insert operation joins the caller's transaction.
- Citizenship and serving country are separate references. Birthdays are stored as
  whole calendar days; age uses campaign time. Feb 29 ages on March 1 in non-leap years.
- Recruit-v1 independently samples each attribute: 90% at 0-10, 10% at 11-30.
  Per-person, per-attribute RNG streams preserve results across batch reordering.
  Callers provide IDs, demographics and rank; both career tracks use the same distribution.
- Recorded training, certificates, retained credited progress, zero duplicate gains,
  career/wound history and training formations in their owning future tickets/docs.

## How to use / API examples

In a TypeScript test or scenario factory, with paths relative to repository root:

```ts
import { generateRecruit, personAge } from './packages/domain/src/index';

const recruit = generateRecruit(
  {
    id: 'recruit-1',
    campaignId: 'campaign-1',
    countryId: 'country-1',
    citizenshipCountryId: 'country-1',
    name: 'Alex',
    birthDay: Date.UTC(1985, 5, 15) / 86_400_000,
    careerTrack: 'enlisted',
    rankId: 'recruit',
    joinedAt: Date.UTC(2005, 0, 1) / 60_000
  },
  42n
);
const age = personAge(recruit, recruit.joinedAt); // 19
```

This creates immutable in-memory data, not a save. The same seed and identity
produce the same attributes. Invalid dates, references, status/severity or scores
throw. The factory accepts an explicit unsigned 64-bit seed; it never reads the
host clock. Training stage starts `recruit`, status `available`, experience zero.
The example is reviewed against code; equivalent generation/age behavior is executed
in `packages/domain/src/person/person.test.ts`.

For native persistence, construct `person::PersonRecord` with the equivalent
snake_case fields and insert through `db.transaction(|tx| tx.insert_person(&record))`.
Both countries must already exist in that campaign. Read the saved record with
`db.person(campaign_id, person_id)`; absent or wrong-campaign IDs return `None`.
See `packages/persistence/src/repositories/person/tests.rs` for executable setup, insertion,
reopen and rollback examples. No Tauri Person command exists yet, so React must
not directly call SQLite or treat the in-memory factory as saved state.

## How to test / QA

No frontend change or personnel screen is available in this ticket. Run
`corepack pnpm check` for the domain, migration and native repository checks.
Focused domain checks: `corepack pnpm exec vitest run packages/domain/src/person --coverage.enabled=false`.
Native tests use temporary databases and do not touch development saves.

Migration 5 adds an empty person table and preserves existing data when the explicit
migration runner is used. The app still accepts only its current save schema;
older saves require SAVE-01-T05's future upgrade flow. Do not reset old saves to
try this ticket. Creating a new campaign does not generate recruits automatically.

## Validation performed

- `corepack pnpm check`: formatting, lint, TypeScript and all 206 Vitest tests passed. New person code has 100% line coverage and approximately 93% branch coverage. The initial native stage exposed a pre-existing hard-coded schema-4 CLI assertion; changed it to use the installed schema version.
- `corepack pnpm test:native` after that correction: 59 persistence tests, five CLI tests, three desktop-native tests and one doctest passed.
- Added migration regression for a schema-4 campaign: time/seed preserved, metadata upgraded, no invented people. Native tests cover reopen, country scope, retention and atomic rollback on invalid writes.
- Backlog columns, unique IDs and dependencies validated; only PERS-01-T01 status changed. `git diff --check` passed.
- The existing duplicate Cargo build-target warning remains outside this ticket.
- No frontend E2E or clean-machine build required/performed for this backend-only ticket.

## Artifacts

- No generated production assets. Test databases are temporary.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-01-T02/T03: search and roster UI.
- PERS-02: formations and assignments; PERS-03: rank catalogs and eligibility.
- TRAIN-01: courses, qualification, interruption and certificates.
- HIST-01/HIST-02: persistent career and wound events/history.
- SAVE-01-T05: player-facing upgrade workflow.

## Population planning follow-up

Recorded anonymous civilian counts by cell and later atomic population-to-recruit
conversion under GRID-03-T02. Materialized people remain permanent records after
service. This changes planning only; current generation does not debit population.
