## Ticket

- PERS-02-T10 — Assign unassigned personnel to a battalion vacancy

## Summary

New Campaign now starts with a populated military instead of an empty roster. Compatible starting personnel fill vacancies automatically; officers without supported command eligibility remain unassigned. Awaiting Assignment now has an Add action on each person. It opens a battalion dropdown containing only destinations with a compatible vacant team position; Submit fills the first eligible opening and refreshes the organization.

## What I changed

- Added the dialog, empty/error/retry states, busy protection and success confirmation. Search and expansion remain intact; Cancel returns focus to Add, and a completed move returns focus to search when the old row disappears.
- Added read-only vacancy discovery scoped to the selected save's player country. The actual write rechecks person eligibility and free positions in an immediate transaction, then calls the existing assignment service. Occupied slots, stale people, wrong-country targets and invalid saves cannot overwrite assignments.
- Reuse real certificate evidence and assignment rules. Unavailable, uncertified or incompatible people see no eligible destination. Command billets remain blocked until the rank policy exists.
- Select in stable billet-ID order; no random shuffle, time advance, new schema or invented formation is involved. Assignment history records the chosen battalion at campaign time.
- Distinguish expected eligibility rejection from a storage error so the latter cannot silently turn into an empty list.

- Updated the military fixture to create 100 healthy, certified personnel: 80 enlisted privates and 20 second lieutenants, with distinct names. The existing nine recruits remain in their training squad. These are development examples, not recruitment or rank-policy rules. Officers remain unassigned while command eligibility is deferred. Existing saves are unchanged.

- Share the starting-roster builder between New Campaign and the developer fixture. Both new campaigns and the developer fixture fill compatible vacancies automatically. Only automated Add tests use an unassigned setup. The nine recruits join their training squad in both. The complete initial setup commits atomically with campaign metadata; loading never recreates people or assignments. This is a fixed interim roster, with two placeholder country records and no generated map, enemy army, governments or equipment; GEN-01 remains pending.

- Recorded the agreed small leadership model in GDD/SDD and the existing PERS-03 tickets: one leader position per operational formation, US Army baseline ranks, and separate promotion/appointment. Implementation remains PERS-03; no new command eligibility or agent/workflow rules are introduced.

## How to use / API examples

Frontend code beside `assignment-service.ts`, with the current `SavedCampaign` and person ID:

```ts
import { assignmentService } from './assignment-service';

const battalions = await assignmentService.choices(saved, personId);
// Render { id, name, vacancies } options. The player selects a battalion ID.
const receipt = await assignmentService.assign(saved, personId, selectedBattalionId);
// { battalionName, teamName }; refresh readMilitary(saved) after success.
```

These invoke `read_battalion_vacancies` and `assign_to_battalion`. Requests contain file/campaign/simulation/person IDs and, on submission, the battalion ID. They never contain country overrides, certificate claims, or a caller-selected billet.

For a trusted native caller using an existing selected campaign save:

```rust
use military_management_persistence::military::assignment;

let choices = assignment::choices(
    directory, file_name, &campaign.id, &campaign.simulation_version, person_id,
)?;
let selected = choices.first().ok_or("No eligible battalion")?;
let result = assignment::assign(
    directory, file_name, &campaign.id, &campaign.simulation_version, person_id, &selected.id,
)?;
```

`directory` is `&Path`; `file_name` names an existing compatible save. The example picks the first choice for an automated caller; the UI uses the player's choice. Reads never create/migrate files or write state. Submit opens an existing file without CREATE, validates the save and derives the player country inside its transaction. A missing/stale choice returns an error without moving the person. A remaining eligible slot may differ from the one available when the dialog first opened.

AI/application code with its own authorized country can use `tx.assign_to_battalion(campaign_id, country_id, person_id, battalion_id)` in an existing transaction. The native integration tests execute both the selected-save boundary and the shared assignment behavior; examples were checked against those APIs. No additional save click is required for durability after a successful submit.

For a new playable-development campaign, the existing Tauri `create_campaign_save`
command now calls the native starting-roster entry point:

```rust
use military_management_persistence::new_campaign;

let saved = new_campaign::create(directory, file_name, &campaign)?;
// 80 enlisted personnel assigned to team billets, 20 officers awaiting assignment,
// plus 9 recruits assigned to their training squad. No clock advancement.
```

The arguments match `campaign_save::create`: a save directory, new safe filename and
validated `CampaignRecord`. Metadata-only creation remains available for minimal
tests/scenarios. Native integration coverage executes starting creation, failure
cleanup, same-roster reproduction and loading after a later assignment change.
Existing filenames are rejected without changing their contents. The native
adapter is the only desktop integration change; UI and AI cannot submit forged
certificate claims or invoke this setup on a loaded save.

## How to test / QA

### New Campaign starting roster

1. Restart `corepack pnpm dev`, select **New Campaign**, enter an optional name/seed,
   and select **Create campaign**.
2. Open **Military Organization**. Expect **1st Infantry Battalion** with 80 assigned
   personnel, **1st Recruit Squad** with 9, and **Awaiting Assignment** with 20 officers.
3. Search **James Carter** to reveal his assigned team. Search **Olivia Carter** to
   find an unassigned officer; Add has no supported destination for her yet.
4. In Settings, Save and Quit to title screen; load the same campaign. The counts
   and assignments remain unchanged. Repeat loading to confirm no duplicates.
5. Loading an older compatible save preserves its existing roster, including an
   empty roster; this change does not retroactively populate saves.

### Developer fixture

1. Run `corepack pnpm dev:military-fixture` and load the newest **Military organization fixture**.
2. Expect the same assigned counts as New Campaign: 80 in the battalion, 9 recruits and 20 unassigned officers. Search James Carter to find his assigned team.
3. Search Olivia Carter and select Add. Expect no eligible destination while officer command eligibility remains deferred.
4. Older fixtures retain their original saved assignments; regenerate a fresh file to exercise this behavior. Existing saves are not rewritten.

The successful manual Add workflow requires an eligible unassigned enlisted person,
which this automatically filled starter roster no longer has. Automated native and
browser tests retain dedicated unassigned candidates to exercise selection, Cancel,
Submit, stale submissions and reload persistence.

Browser E2E uses an IPC double; native integration tests separately create real file-backed fixtures, perform the assignment, reopen the save and check counts/history. The race test makes two eligible people compete for one remaining billet and requires exactly one winner.

## Validation performed

- After adding New Campaign initialization, all 125 persistence tests, 5 CLI tests, 1 doctest and 3 desktop transport tests passed. New coverage checks automatic placement, full positions leaving surplus unassigned, failure cleanup/retry, campaign-scoped dates/IDs, and loading without regenerating released assignments. Fixture coverage verifies 100 unique healthy graduates, the 80/20 career mix and real certificate records.
- After correcting the developer fixture to auto-assign enlisted personnel too, its regression test and all three selected-save assignment tests passed. Persistence Clippy passed for all targets with the existing exemption.
- Nine Military component/service tests passed, including required selection, busy state, empty choices, read retry, stale submit refresh and request validation.
- Chromium full run passed seven tests and exposed a Cancel focus issue in the new test. After fixing focus restoration, both Military E2E tests passed, including the complete assignment/reload path. Production UI build passed.
- TypeScript, ESLint, Prettier, Rust formatting and diff checks passed. Clippy passed for both manifests/all targets with the existing `-A clippy::too_many_arguments` exemption for the personnel reader; other warnings are denied.
- No manual Tauri walkthrough or clean-environment build was performed.

## Artifacts

- UI: `apps/desktop/src/pages/military/AssignPersonDialog.tsx`.
- Starting campaign setup: `packages/persistence/src/saves/new_campaign/mod.rs`.
- Native selection/assignment: `packages/persistence/src/repositories/formation/assignment/vacancies.rs`.
- Selected-save boundary: `packages/persistence/src/saves/military/assignment.rs`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T03 assignment invariants; PERS-02-T05 organization screen; TRAIN-01-T07 certificate evidence.
