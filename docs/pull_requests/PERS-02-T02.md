## Ticket

- PERS-02-T02 — Transactional formation hierarchy service

## Summary

Formations can now be attached, detached and transferred between compatible parents.
For example, moving a platoon from Alpha Company to Bravo Company changes that
platoon's parent while its squads stay attached. Detaching makes it standalone;
it does not delete or disband it, move it across the map or reassign personnel.

## What I changed

- Added [pure hierarchy validation and edits](../../packages/domain/src/formation/hierarchy.ts)
  for simulation/scenario callers. Rejects duplicate identities, missing parents,
  self/cycles, skipped levels and mixed campaign/country/purpose hierarchies.
- Added [native transactional edits](../../packages/persistence/src/repositories/formation/hierarchy.rs)
  with campaign/country scope and an expected previous parent. A stale request
  fails instead of overwriting another transfer. Matching current/expected/new
  parents returns an unchanged receipt.
- A single stored child link defines both old and new parent membership; no lists
  or headcounts are independently maintained. Names, leaders, targets, descendants
  and stable IDs are preserved. Strength targets do not become hard membership limits.
- Documented organizational changes in the GDD and transaction/snapshot contracts
  in the SDD. No migration or save schema change: schema 8 remains current.

## How to use / API examples

The native `FormationRecord.kind` now uses `FormationKind::{Squad, Platoon,
Company, Battalion}` rather than unrestricted strings. SQLite still stores the
same lowercase text, so no migration is required. TypeScript retains its closed
string union. `purpose` means training versus operational use, independent of size.
For a native record initializer, use `kind: FormationKind::Squad` after importing
`military_management_persistence::formation::FormationKind`.

### Pure domain example

This example belongs in a root-level TypeScript script, scenario or domain test.
It validates data in memory; it does not save it or make a Tauri call.

```ts
import {
  createFormation,
  INFANTRY_FORMATION_TARGETS,
  reparentFormation
} from './packages/domain/src/index';

const platoon = createFormation({
  id: 'platoon',
  campaignId: 'campaign',
  countryId: 'home',
  name: 'Alpha Platoon',
  kind: 'platoon',
  purpose: 'operational',
  parentId: null,
  leaderId: null,
  locationCellId: null,
  targets: INFANTRY_FORMATION_TARGETS.platoon
});
const squad = createFormation({
  id: 'squad',
  campaignId: 'campaign',
  countryId: 'home',
  name: 'First Squad',
  kind: 'squad',
  purpose: 'operational',
  parentId: null,
  leaderId: null,
  locationCellId: null,
  targets: INFANTRY_FORMATION_TARGETS.squad
});
const result = reparentFormation(
  {
    campaignId: 'campaign',
    countryId: 'home',
    formations: [platoon, squad]
  },
  {
    formationId: squad.id,
    expectedParentId: null,
    parentId: platoon.id
  }
);
// result.change.changed === true; the returned squad has parentId 'platoon'.
// The original squad still has parentId null.
// Detach by passing expectedParentId: 'platoon', parentId: null next.
```

The snapshot must contain the complete hierarchy for the selected country,
including referenced parents. Pass `validateFormationHierarchy(snapshot)` when
validating a fixture without editing. This checks formation structure and parent
links, not unchanged leader eligibility; personnel validation remains separate.

### Native storage example

Use `Database::reparent_formation` from a native application service or repository
test, after the campaign, country and formations exist:

```rust
use military_management_persistence::formation::ReparentFormation;

let change = db.reparent_formation(&ReparentFormation {
    campaign_id: "campaign".into(),
    country_id: "home".into(),
    formation_id: "platoon".into(),
    expected_parent_id: Some("company".into()),
    parent_id: Some("other-company".into()),
})?;
assert!(change.changed);
```

This fragment assumes a `db` and compatible records; the complete disposable
database setup is in the [native hierarchy tests](../../packages/persistence/src/repositories/formation/hierarchy/tests.rs).
They exercise this API and reopening the saved result. IDs refer to the test data,
not formations guaranteed to exist in a development save.

Use `tx.reparent_formation(&request)` inside an existing `db.transaction(...)` when
combining related work. Propagate errors with `?` to roll back the whole operation.
Do not call the database-level wrapper inside a transaction. A transaction-context
receipt is provisional until the outer transaction commits.

If another command changed the parent, refresh before retrying. Repeating an old
transfer with its original expectation is rejected as stale. The same target with
a matching current expectation is a no-op. Invalid SQL updates cannot leave a
formation temporarily detached, even if the caller catches the error.

### Current boundaries

- These are backend/domain APIs, with no Tauri command or new UI control yet.
- No assignment, rank, combat, physical movement, naming generator or disbandment rules.
- Cell locations remain reserved for GRID-01-T03.
- Change receipts describe the transition; they are not persistent history events.
  HIST-01 will supply durable causal history through the same transaction boundary.

## How to test / QA

There is no new frontend manual workflow. From the repository root:

1. `corepack pnpm test -- packages/domain/src/formation --maxWorkers=1 --minWorkers=1`:
   validates construction, hierarchy edits, immutable snapshots and generated
   sequences of transfers with reference/identity/cycle invariants.
2. `corepack pnpm test:native`: verifies persisted membership, save reopening,
   stale writes from a second connection, invalid references and rollback when
   a later operation fails. Uses temporary databases; no development save reset.

## Validation performed

- Enum follow-up: all 12 targeted native formation/migration tests passed,
  including enum/text round-trips and rejection of unknown database values.
  Earlier full native results below predate this type-only follow-up.

- Formation domain suites: 56 passed (35 construction tests and 21 hierarchy/edit
  tests). Both formation modules have 100% statement, branch, function and line
  coverage in that targeted run; this is not whole-application coverage.
- Type checking, ESLint, repository Prettier check, Rust formatting and
  `git diff --check`: passed.
- `corepack pnpm test:native`: 85 persistence tests, five CLI tests, one doctest
  and three desktop tests passed; desktop compiled successfully.
- Extracted and executed the TypeScript example with `tsx`, asserting the returned
  parent link and unchanged input. Native example exercised by file-backed tests.
- No manual frontend or E2E run: no UI/transport changes. No clean-environment
  build performed. The existing duplicate Cargo binary-target warning remains.

## Artifacts

- Domain and persistence APIs only; no new UI or save migration.

## Checklist

- [x] Tests added / updated
- [x] GDD / SDD updated
- [x] API examples verified against final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T01: formation structure and schema
- PERS-02-T03/T04/T05: personnel assignment, aggregation and formation UI
- HIST-01: durable causal event infrastructure
