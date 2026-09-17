# PERS-01-T05 - Separate shared Person identity from military service

## Ticket

- PERS-01-T05

## Summary

A person can now exist without military service. Soldiers retain the same identity,
attributes and birthday, with their military information in an optional linked
record. Retired/discharged service remains recorded independently of health.

## What I changed

- [Person](../../packages/domain/src/person/person.ts) owns identity, citizenship,
  attributes, experience and health. Optional `militaryService` owns serving
  country, rank, career track, training stage, entry date and separation reason.
- [Migration 7](../../packages/persistence/migrations/0007_person_service.sql)
  splits existing records without generating people or changing their IDs.
  All six old statuses preserve their meaning. Retired/discharged health becomes
  `unknown`; a service status alone cannot establish health. Unknown deaths remain null.
- [The repository](../../packages/persistence/src/repositories/person/mod.rs)
  inserts shared and optional service rows atomically, including when an outer
  transaction catches a failed insert. Reads return the composed record.
- Search supports `health_status`, `service_state` and `separation_reason` filters.
  Existing military filters and stable paging still work. The Personnel screen
  remains scoped to current/former members of the player's military.
- The native transport and React roster consume the new shape. Health Report
  displays health independently of Career. Lifecycle checks require current service
  and known healthy status for active assignments.
- Updated GDD, SDD and [the stack walkthrough](../development/full_stack_walkthrough.md).

## How to use / API examples

In a domain test or scenario factory, imports relative to the repository root:

```ts
import { createPerson, generateRecruit, serviceState } from './packages/domain/src/index';

const recruit = generateRecruit(
  {
    id: 'alex',
    campaignId: 'campaign',
    countryId: 'home',
    citizenshipCountryId: 'home',
    name: 'Alex',
    birthDay: 5000,
    careerTrack: 'enlisted',
    rankId: 'recruit',
    joinedAt: 18400000
  },
  42n
);
recruit.militaryService?.rankId; // 'recruit'
serviceState(recruit); // 'current'

// Independent in-memory fixture: no military fields are required by createPerson.
const civilian = createPerson({
  id: 'civilian',
  campaignId: 'campaign',
  citizenshipCountryId: 'home',
  name: 'Sam',
  birthDay: 5000,
  attributes: recruit.attributes,
  experience: 0,
  healthStatus: 'healthy',
  woundSeverity: null,
  deathAt: null,
  createdAt: 18400000,
  updatedAt: 18400000,
  militaryService: null
});
serviceState(civilian); // 'none'
```

Generation and validation are in-memory APIs, not save commands. Values outside
0-100, invalid dates or a wound without severity throw. Rank/track compatibility
still belongs to PERS-03. `personStatus` is a legacy roster display projection;
use health and service independently for new rules, not Status as deployability.

Native code uses `military_management_persistence::person::{PersonRecord,
MilitaryServiceRecord, PersonSearch, PersonFilter}`. Inside `Database::transaction`,
`tx.insert_person(&record)` persists both parts; `military_service: None` inserts
only identity/life data. Campaign/citizenship and any serving country must already
exist in the same campaign. SQL prevents deleting retained person/service history.
There is no player-facing civilian creation or enlistment command in this ticket.

Given an existing `Database` and campaign ID, repository callers can search:

```rust
use military_management_persistence::person::{PersonFilter, PersonSearch};
let result = db.search_people("campaign", &PersonSearch {
    filters: vec![PersonFilter::In {
        field: "service_state".into(), values: vec!["none".into()],
    }],
    ..Default::default()
})?;
// Only people without a recorded military service; former members are distinct.
```

Unknown fields/values reject; filters combine with AND. Roster `search_personnel`
adds serving-country scope, so it intentionally cannot expose these civilian
results. Tests exercise domain construction, repository filters and persistence in
isolated temporary databases. The TypeScript example was executed successfully;
the Rust search example is reviewed against the passing repository regression.
Never remove a saved service record to model retirement: retain it with a separation
reason. Enrollment, career events and recruitment commands remain later work.

## How to test / QA

1. From the repository root run `corepack pnpm dev:personnel-fixture`, then
   `corepack pnpm dev`. The fixture creates a new save and does not replace older
   ones. Normal new campaigns still contain no personnel.
2. Choose **Load Campaign**, load the newly created **Personnel development fixture**,
   then select **Personnel**. Rows retain names, ranks, careers and statuses.
3. Search Name contains `Alex`; click **Leadership** twice, then **Next page**.
   Open **Alex Morgan 34**. Career shows discharged; Health Report says
   `Current health: unknown`. No health was invented from their former status.
4. **Back to personnel** preserves the filter, descending sort and page 2.
   Add a Status filter for killed. Open **Alex Morgan 05**: death is
   31 December 2004; **Alex Morgan 11** retains Not recorded.
5. Quit to title through Settings, reload the fixture and revisit Personnel.
   Stored records remain available. The foreign person stays outside your roster.

Civilian creation has no UI yet; domain/repository tests cover no-service people.
Schema is now 7. The migration is tested on existing data, but ordinary game loading
still rejects older saves instead of silently modifying them. The backup/upgrade
workflow belongs to SAVE-01-T05; use a fresh fixture for this manual check.

## Validation performed

- Formatting, ESLint, TypeScript and Rust formatting passed.
- `corepack pnpm test`: 242 tests across 43 files passed. Person domain coverage:
  100% statements/lines/functions and 97.27% branches.
- `corepack pnpm test:native`: 75 persistence tests, five CLI tests, three desktop
  transport tests and one doctest passed. Migration coverage preserves all fields
  for all six old statuses through migration, repeat migration and reopening.
- The Personnel browser journey passed, including filters/sort/page and Back.
- The documented TypeScript example executed successfully; local documentation
  links and all 283 backlog table rows validated.
- Production UI and native development builds passed. The first real Tauri journey
  returned Home during advancement and subsequently reached Personnel outside the
  test sequence; it timed out before roster assertions. The unchanged test passed
  on rerun in 35.2 seconds, including save/reopen, roster filtering, Back state,
  former service/unknown health and known/unknown death dates.
- Existing Cargo duplicate-target and dependency annotation warnings remain.
  No clean-machine build or human manual playtest was performed.

Reviewer steps above are distinct from automated validation.

## Artifacts

- Desktop journey screenshots: ignored `test-results/desktop/`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps reviewed against implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-01-T02/T03/T04: search, roster and lifecycle invariants.
- PERS-01-T06, HIST-02, TRAIN-01: full Career UI, events and certificates.
- SAVE-01-T05: safe player-facing save upgrades.

## Readability follow-up

Person construction now reads as named validation steps for identity, dates,
service, death, wounds and attributes. Early returns replace the nested service
validation and assignment-availability expression. Personnel results use explicit
loading/missing/detail branches; the table and paging controls live in
[PersonnelRoster](../../apps/desktop/src/pages/personnel/PersonnelRoster.tsx).
The lifecycle fixture also uses a named health mapping rather than nested ternaries.

AGENTS.md records this convention for future touched code: avoid nested ternaries,
prefer guard clauses, and extract meaningful responsibilities into nearby helpers.
Simple conditionals remain appropriate. No gameplay or persistence contract changed.

Follow-up validation: all 41 existing person/personnel tests passed, including
refresh errors, stale responses, filtering, sorting and Back navigation. TypeScript,
ESLint and formatting passed. Native and E2E results above precede this TypeScript
readability refactor; those suites were not repeated for this follow-up.

## Browser save-list regression fix

The personnel fixture update accidentally changed the unrelated
`list_campaign_saves` response to include personnel health/service fields instead
of `status: 'available'`. The load screen therefore never rendered the expected
load buttons in three browser journeys. Restore the save-list discriminator and
annotate the available-save DTO so TypeScript rejects this shape mismatch.
Production save handling and SQLite were unaffected.

The existing campaign, advance-time and navigation E2E tests cover this regression;
no duplicate test or timeout increase is needed.

Validation: TypeScript and ESLint passed. The full browser suite passed six of
eight journeys; campaign and advance-time timed out at the initial New Campaign
click, before reaching save-list assertions. Both passed on a one-worker rerun
with the unchanged 30-second timeout (1.1 and 1.4 seconds respectively). Thus all
eight journeys passed across the two runs, including all three reported reload
failures. No Playwright configuration or production code changed. Native tests
were not repeated for this test-fixture-only correction.
