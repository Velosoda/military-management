## Ticket

PERS-02-T04: Create formation aggregation read model.

## Summary

Formation summaries now calculate direct and combined staffing from persistent slots
and assignments. A squad with its leader, four soldiers in Team A and two in Team B
reports 7 of 9 personnel and two vacancies without counting leaders twice.

## What I changed

- Added [native formation summaries](../../packages/persistence/src/repositories/formation/summary/mod.rs)
  with direct/total staffing, command vacancies, own leader/location and child counts.
- Reads use two batched queries in one consistent snapshot and aggregate through
  parent links in memory. No schema migration, stored totals or duplicate roster.
- Staffing status is separate from combat readiness; inventory is unavailable.
  Legacy formations retain their targets but report unknown slot/vacancy counts.
- Added [behavior tests](../../packages/persistence/src/repositories/formation/summary/tests.rs)
  for nested counts, 7-of-9 staffing, leader handling, scope, transfers, reparenting,
  legacy records, rollback, read-only behavior and invalid hierarchy protection.
- Recorded the agreed staffing presentation and read-model contract in GDD/SDD.

## How to use / API examples

In native application code with an existing migrated `Database`:

```rust
use military_management_persistence::formation::summary::StaffingStatus;

let rows = database.formation_summaries("campaign", "home")?;
let squad = rows.iter().find(|row| row.formation.id == "squad")
    .ok_or("Squad not found")?;
assert_eq!(squad.total.assigned, 7);
assert_eq!(squad.total.slots, Some(9));
assert_eq!(squad.total.vacancies, Some(2));
assert_eq!(squad.staffing_status, StaffingStatus::Understaffed);
```

The assertions assume the seven-person fixture described above; this query creates
no formations or soldiers. The named `seven_of_nine_counts_the_squad_leader_once_and_survives_reopen`
test builds that state and exercises these reads. This excerpt is reviewed against
that test, not a separately executed script. The same method on `TransactionContext`
includes uncommitted assignment/hierarchy changes in the caller's transaction.

Use `direct` for the formation's own positions and `total` for the complete subtree.
`child_count` excludes deeper descendants; `descendant_count` includes all levels.
`formation.leader_id` identifies its own leader; `total.vacant_command_slots` counts
missing commands throughout the subtree. Unknown counts are `None`, not zero.
Do not sum every row's total to find army strength: sum roots, or sum direct counts.
Country/campaign queries with no formations return an empty list. Results are ordered
by persistent ID. Inconsistent parent links reject rather than returning partial totals.

## How to test / QA

Run `corepack pnpm test:native` from the repository root. Tests create isolated files
and require no development-save reset. There is no new Tauri command or player screen
in this ticket; PERS-02-T05 will expose these summaries in the Military UI.

## Validation performed

- Persistence suite: 112 unit tests (including six new summary tests), five CLI tests
  and one doctest passed through `corepack pnpm test:native` with `RUST_TEST_THREADS=2`.
- All-target Rust Clippy passed with the previously documented
  `clippy::too_many_arguments` warning excluded for the existing personnel read API.
  No repository lint configuration changed.
- Rust formatting, Markdown formatting and diff whitespace checks passed. Only
  PERS-02-T04's backlog status changed.
- An initial compile exposed a SQLite signed-count conversion mismatch; it was
  corrected with checked conversion before the passing suite.
- All three desktop native tests passed. The existing duplicate Cargo binary-target warning remains. No manual Tauri, browser E2E or
  clean-environment build was performed.

## Artifacts

Native read model, behavior tests, GDD/SDD decisions and this usage guide.

## Limitations

No equipment readiness, readiness formula, inferred locations, new assignments or
automatic legacy adoption. Existing assignment records drive all personnel counts.
No frontend/E2E/manual testing applies yet; the player screen is the next ticket.

## Checklist

- [x] Behavior tests added
- [x] GDD / SDD updated
- [x] API example reviewed against behavior tests
- [x] Final validation complete
- [ ] Clean-environment build

## Related Tickets

PERS-02-T03, PERS-02-T05, PERS-02-T09, INV-02.
