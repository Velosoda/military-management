# PERS-01-T04 - Personnel lifecycle invariants

## Ticket

- PERS-01-T04

## Summary

Invalid personnel assignment snapshots now produce precise invariant failures.
Unavailable personnel cannot occupy active positions, and a person cannot hold two
active primary assignments. Historical assignments remain valid.

## What I changed

- Added pure [lifecycle checks](../../packages/domain/src/person/lifecycle-invariants.ts)
  using the existing invariant registry. No React, Tauri, SQLite or randomness is
  involved in checking a snapshot.
- Validate existing Person records, unique identities and campaign-scoped assignment
  references before accepting a snapshot. Failure reports include stable invariant
  IDs, entity IDs and paths such as `assignments[1].primary`.
- Require available status for every active position, including non-primary ones.
  Wounded, recovering, retired, discharged and killed people may retain inactive
  history. Completing an old primary assignment before starting the new one passes.
- Added exact-report, generated-assignment and named invalid-scenario regression
  tests. The scenario runner stops invalid initial state before taking a step.
- Documented the validation projection and its integration boundary in the SDD.

## How to use / API examples

This example belongs in TypeScript at the repository root (or adjust relative
imports for a consuming module). The API is synchronous and never changes a save.
Equivalent setup and assertions run in
[lifecycle-invariants.test.ts](../../packages/domain/src/person/lifecycle-invariants.test.ts).

```ts
import { generateRecruit, personnelLifecycleInvariants } from './packages/domain/src/index';
import { createInvariantRegistry } from './packages/shared/src/invariants';

const person = generateRecruit(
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
const checks = createInvariantRegistry(personnelLifecycleInvariants);
const primary = {
  id: 'first',
  campaignId: 'campaign',
  personId: person.id,
  active: true,
  primary: true
};
const state = { campaignId: 'campaign', people: [person], assignments: [primary] };
checks.run(state).passed; // true
const invalid = checks.run({
  ...state,
  assignments: [primary, { ...primary, id: 'second' }]
});
// invalid.passed === false
// personnel-single-primary-assignment reports entityId 'alex',
// path 'assignments[1].primary', and the conflicting IDs first and second.
```

Consumers may pass the report to `assertInvariants` to throw an
`InvariantViolationError` carrying the complete report. Merely running a check does
not roll back a transaction: future command/tick owners must run and enforce it
before committing state.

## How to test / QA

1. From the root, run:
   `corepack pnpm exec vitest run packages/domain/src/person/lifecycle-invariants.test.ts`.
2. Expect invalid statuses and duplicate primary positions to fail their exact
   invariant assertions; inactive history and completed transfers pass.
3. The generated test explores 100 reproducible active/primary combinations; the
   named retired-person scenario must stop at zero steps with `invariant-failed`.

There is no new UI or manual assignment action in this ticket. The input type is a
small read-only projection, not a persisted assignment or formation implementation.
PERS-02-T03 will connect assignment commands, and DAY-01-T03 will connect tick checks.
Rank compatibility, certificates and formation rules remain their existing tickets.

## Validation performed

- Personnel model/lifecycle, shared invariant registry and scenario runner: all
  30 tests passed, including 11 lifecycle cases and 100 generated examples.
- TypeScript, targeted lint, formatting and diff checks passed.
- Lifecycle checks have 100% statement/line/function and 96.29% branch coverage
  in the focused run. Documentation links and ticket status scope validated.
- No database/schema or UI changes; native and browser suites were not rerun.

## Artifacts

- Exact invariant reports are asserted in the colocated regression tests.

## Checklist

- [x] Tests added / updated
- [x] Relevant documentation updated
- [x] API example reviewed against executable test coverage
- [x] No new UI; automated procedure and integration limits documented
- [ ] Clean-environment build (not performed)

## Related Tickets

- PERS-01-T01, ENV-04-T06: existing person model and invariant runner.
- PERS-02-T03, DAY-01-T03: production command and tick integration.
