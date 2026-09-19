## Ticket

- PERS-02-T03: Implement personnel assignment service.

## Summary

People can occupy persistent formation positions and transfer without losing identity.
Assignments check explicit completed-certificate evidence; the old `trainingStage`
flag cannot qualify a soldier. Mock evidence makes ready-squad tests possible before
TRAIN implements real certificates and training progression.

## What I changed

- Added the native [assignment service](../../packages/persistence/src/repositories/formation/assignment/mod.rs)
  and a separate [eligibility policy](../../packages/persistence/src/repositories/formation/assignment/policy.rs).
- Schema 10 stores one primary assignment per person, one occupant per billet, and
  immutable assignment history. Transfers and leader projections commit atomically.
- Added expected-previous-slot checks, safe release, availability/country/track checks,
  certificate and command-rank evidence boundaries, and rollback safeguards.
- Person search can filter direct assignments or unassigned people; history has a
  bounded cursor API. Existing soldiers, formations and template snapshots survive
  migration without inferred assignments or certificates.
- Updated GDD/SDD/backlog to keep certificate implementation with TRAIN and use mocks
  for assignment tests. Rank configuration remains PERS-03.

## How to use / API examples

These are native Rust APIs for application services and tests, not frontend commands.
Use an isolated migrated database with a campaign, country, person and template-created
formation. The following excerpt belongs inside the assignment test module, where
`setup`, `tree` and `MockQualifications` are test-only helpers:

```rust
let fixture = setup();
let database = fixture.database();
tree(database, "squad", "infantry-rifle-squad");
let evidence = MockQualifications::trained();

let command = AssignPerson {
    campaign_id: "campaign".into(),
    country_id: "home".into(),
    person_id: "leader".into(),
    expected_billet_id: None,
    billet_id: Some("squad/child/0/billet/0".into()),
    reason: "Fill team leadership vacancy".into(),
};
database.assign_person(&command, &evidence)?;
assert_eq!(
    database.person_assignment("campaign", "leader")?.as_deref(),
    Some("squad/child/0/billet/0")
);
```

For other native modules, import `AssignPerson` and `AssignmentQualifications` from
`military_management_persistence::formation::assignment`. Implement the evidence
interface using authoritative data. It has no default approval implementation;
do not expose it as client-supplied flags. Production providers are later work.
The mock identifies certificate owner, campaign, course and completion; a full test
creates nine stronger soldiers, attaches explicit certificates and fills a rifle squad.
Those fixed attributes are fixture inputs, not new generation tuning.

To transfer, set `expected_billet_id` to the current billet and `billet_id` to a vacant
compatible destination. Set `billet_id: None` to release. A stale expected assignment,
occupied destination, missing certificate or unavailable person returns an error.
`TransactionContext::assign_person` composes with other writes; a caught operation
failure rolls back its entire transfer. Outer transaction failure rolls everything back.

Search through `PersonSearch` with `PersonFilter::AssignedTo { formation_id }` or
`PersonFilter::Unassigned`. AssignedTo matches direct positions, not descendants.
`assignment_history(campaign, person, after_sequence, limit)` returns ascending records
with previous/new slots, campaign time and reason; limits are 1–200. Follow a full page
using its last sequence. Assigning an unchanged slot produces no duplicate history.

## How to test / QA

From the repository root run `corepack pnpm test:native`.
The [assignment tests](../../packages/persistence/src/repositories/formation/assignment/tests.rs)
exercise ready squads, transfers, scope, certificate completion, rank evidence,
unavailability, rollback, history and search. A populated schema-9 migration test
verifies template preservation without inventing a roster.

No frontend changed: `corepack pnpm dev` has no new assignment control. Do not expect
newly populated armies in existing campaigns. Do not reset saves to test this ticket;
native tests create and clean up isolated temporary databases.

## Validation performed

- `corepack pnpm test:native` with `RUST_TEST_THREADS=2`: 106 persistence unit tests,
  five CLI tests, one doctest and three desktop tests passed. This includes ten new
  assignment tests and a populated schema-9 migration regression.
- An earlier default-parallelism run passed 104 of 105 unit tests but hit
  `DatabaseBusy` in the existing concurrent-migration test. The full rerun above
  included that test and passed; no retry logic or timeout configuration was changed.
- Installed the missing Clippy toolchain component. Strict all-target Clippy found
  the existing eight-argument `saves::personnel::read` API (confirmed unchanged from
  HEAD). All library/test targets passed with only `clippy::too_many_arguments`
  excluded on the command line; no repository lint rules were weakened.
- Rust formatting, PR Markdown formatting and diff whitespace checks passed.
  Checked that only this ticket's backlog status changed.
- The usage excerpt was reviewed against the same APIs exercised in assignment
  tests; it is not a separately executed standalone script.
- No frontend/E2E/manual Tauri or clean-environment test was run. Native desktop
  tests passed; the existing duplicate Cargo binary-target warning remains.

## Artifacts

Schema 10, native assignment APIs, eligibility boundary, test fixtures and design notes.

## Limitations

TRAIN still owns real certificates, course records and graduation. PERS-03 owns rank
configuration. Legacy training stage remains present until TRAIN migrates/derives it,
but assignment ignores it. There is no new generation command, weapon issuance,
training progression, gameplay UI or automatic save upgrade. Program-specific trainee
enrollment and capacity remain TRAIN. Existing legacy commands require explicit release
before billet assignment; history is assignment-specific until HIST integration.

## Checklist

- [x] Tests added / updated
- [x] GDD / SDD / backlog updated
- [x] API examples reviewed against tested implementation
- [x] Final validation complete
- [ ] Build verified on clean environment

## Related Tickets

PERS-02-T09, PERS-02-T04/T05/T06, TRAIN-01-T01/T02, PERS-03-T01, HIST-02, SAVE-01-T05.
