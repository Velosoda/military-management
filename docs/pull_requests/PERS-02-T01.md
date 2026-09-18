## Ticket

- PERS-02-T01 — Formation entity and persistence

## Summary

Armies can now store formations with stable identities and a validated Battalion →
Company → Platoon → Squad hierarchy. Training and operational formations share the
structure, but cannot be mixed in one hierarchy. Empty and understrength formations
are valid: intended strength is configuration, not an invented roster.

## What I changed

- Added the [formation domain model](../../packages/domain/src/formation/formation.ts)
  with explicit infantry targets and immutable construction. A standalone squad
  supports the agreed future small-team operations without requiring empty parent units.
- Added the [native repository](../../packages/persistence/src/repositories/formation/mod.rs)
  and schema 8. Parent links are stored on children; reads preserve campaign/country
  scope. Invalid references and hierarchy changes fail at the SQLite boundary too.
- Optional leaders must be healthy and currently serving the formation's country.
  Citizenship may differ. Clear leadership before making that person unavailable;
  later lifecycle/appointment commands will coordinate those changes transactionally.
- Recorded squad-level combat and selectable mission formation levels in the GDD,
  plus ownership and persistence contracts in the SDD. Operations are not implemented here.
- Initial targets: nine people per rifle squad; four squads per rifle platoon;
  three rifle platoons per company; three rifle companies per battalion. The upper
  targets describe the rifle core, not complete headquarters/support composition or
  total troop strength. The GDD links the US Army references. Targets can differ for
  future unit types and are stored explicitly to survive later default changes.

### Follow-up design and readability notes

Recorded the user's practice-based attribute growth direction in GDD/SDD and added
future design ticket PERS-04-T01. Skill gains do not automatically grant promotions;
rates, activity credit and promotion rules still need their own design review.
No progression behavior was implemented in this formation ticket.

Also recorded future generated official formation names, historical establishment
numbering, separate earned nicknames and searchable disbanded formation records.
PERS-02-T07 and HIST-02-T07 are design follow-ups; naming scope, nickname criteria,
player nickname permissions and disbandment rules remain unresolved. No naming
generator, regiment type or disbandment behavior was added. These follow-up changes
are documentation-only; checked table continuity and `git diff --check`.

Strengthened AGENTS.md so long conditional ladders, nested ternaries and deep
branching require refactoring or a concrete readability justification. Split the
formation field validator into identity, classification and target validation,
preserving the existing checks. Short guard clauses remain appropriate.

## How to use / API examples

This TypeScript example belongs in domain tests or a scenario/application builder.
It does not save anything by itself. This example was extracted and executed with
`tsx`; construction and rejection paths are also exercised in
[formation tests](../../packages/domain/src/formation/formation.test.ts).
The import below is relative to a repository-root TypeScript script.

```ts
import { createFormation, INFANTRY_FORMATION_TARGETS } from './packages/domain/src/index';

const platoon = createFormation({
  id: 'platoon-alpha',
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
const squad = createFormation(
  {
    id: 'squad-one',
    campaignId: 'campaign',
    countryId: 'home',
    name: 'First Squad',
    kind: 'squad',
    purpose: 'operational',
    parentId: platoon.id,
    leaderId: null,
    locationCellId: null,
    targets: INFANTRY_FORMATION_TARGETS.squad
  },
  { parent: platoon }
);
// squad.targets.personnel === 9; no people were created or assigned.
// Changing the squad's purpose to 'training' rejects this parent link.
```

Native callers use `military_management_persistence::formation::FormationRecord`.
After creating a campaign and country in an isolated database, insert parents
before children inside `Database::transaction`:

```rust
db.transaction(|tx| {
    tx.insert_formation(&platoon_record)?;
    tx.insert_formation(&squad_record)?;
    Ok(())
})?;
let saved = db.formation("campaign", "squad-one")?;
let country_formations = db.formations("campaign", "home")?;
```

This fragment assumes explicit `FormationRecord` inputs with snake_case fields,
`target_personnel: Some(9)` and `target_children: 0` for the squad. It is not a
terminal command. See the [file-backed repository tests](../../packages/persistence/src/repositories/formation/tests.rs)
for complete campaign/country/person setup, records, insertion, reopening and cleanup.
Those tests execute the API above. Use transaction-context reads inside a
transaction; calling database reads there returns an error instead of deadlocking.
Duplicate IDs, absent parents, skipped levels, mixed countries/purposes and invalid
leaders fail. Propagating an insertion failure rolls back the whole transaction.

### Current boundaries

- Cell location must remain null until GRID-01-T01/GRID-01-T03 provide persistent
  cells and starting-base rules. No unvalidated cell IDs or substitute sector IDs.
- No generic container type, formation edit command, personnel assignment,
  replacement/cycling loop, full order-of-battle generator, aggregation or new UI.
- No rank/certificate or unique leadership-billet policy ahead of PERS-02-T03/PERS-03.
- Schema 8 migration preserves prior data, but automatic upgrades of player saves
  remain SAVE-01-T05. Existing older saves still get the compatibility message;
  this ticket does not reset or silently upgrade them.

## How to test / QA

There is no new frontend manual workflow. From the repository root:

1. Run `corepack pnpm test -- packages/domain/src/formation/formation.test.ts`.
   Expect valid hierarchy construction and invalid-reference rejection checks to pass.
2. Run `corepack pnpm test:native`. Formation integration tests use disposable
   databases, prove rollback and reopen behavior, and leave development saves alone.
3. For a UI smoke check only, launch `corepack pnpm dev` and create a **new** campaign.
   Existing screens should behave as before; formations are not yet exposed there.
   This is a suggested reviewer check, not a claimed manual test.

## Validation performed

- Follow-up validation refactor: all 35 formation tests passed again. No native
  code changed in this follow-up; earlier native validation remains applicable.

- `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm format:check`,
  Rust formatting and `git diff --check`: passed.
- Full `corepack pnpm test`: 275 passed; two existing campaign/advance-screen tests
  timed out at the unchanged five-second limit during the parallel run. Retried
  those two files with one worker and coverage disabled: all eight tests passed,
  including the previously timed-out cases in 1.35 seconds and 0.49 seconds.
  All 277 tests therefore passed across the two runs, not in one clean full run.
- New formation domain module: 35 tests; 100% statement, branch, function and line
  coverage in the full run.
- Final targeted native formation/migration run: six passed, including unchanged
  geography/funds after migrating schema 7 and repeated migration safety.
- Native checks: 80 persistence tests, five CLI tests and one doctest passed in
  `corepack pnpm test:native`. Its slow sandboxed desktop build was stopped and
  rerun outside the sandbox with `cargo test --locked --manifest-path
apps/desktop/src-tauri/Cargo.toml`: build and all three desktop tests passed.
  The six-test targeted run above also covers the final migration test and scoped
  constraint queries added after the initial persistence compilation.
- Executed the TypeScript example above with `tsx` and asserted the parent
  reference and target strength in the returned object (no database writes).
- No manual Tauri, browser/native E2E or clean-environment build was performed;
  this ticket adds no frontend behavior. Existing duplicate Cargo target warning remains.

## Artifacts

- No new player-facing build artifact. Schema migration and repository/domain APIs only.

## Checklist

- [x] Tests added / updated
- [x] GDD, SDD and backlog updated
- [x] Applicable API examples verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T02: hierarchy mutation service
- PERS-02-T03 / PERS-03: assignments and appointments
- PERS-02-T04/T05: aggregation and formation screens
- GRID-01-T01/T03: cell persistence and formation locations
- TRAIN-02: later replacements; SAVE-01-T05: player-save upgrades
