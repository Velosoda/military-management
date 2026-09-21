## Ticket

- PERS-02-T05 — Military Organization browsing

## Summary

Military Organization combines the formation hierarchy and serving personnel in one screen. Expand a formation to see its people and subordinate formations, with leader and staffing information on each row.

## What I changed

- Replaced the Personnel sidebar destination with Military Organization. Existing personnel links still work; History links to the former-service roster.
- Added immediate local search that exposes matching ancestor paths. Opening a person reuses the existing record view; returning restores search, expansion, focus and scroll position.
- Added the permanent Awaiting Assignment display group for current unassigned people. It is not a stored formation or an operational command target.
- Soldiers inside formations and Awaiting Assignment use the Personnel table's shared column definitions: Name, Rank, Career, Age, Status and Leadership. Name links and whole-row clicks open the same record; column sorting applies locally to the visible group.
- Added a read-only native transport for the selected save's player country. Formation totals come from the existing summary repository; React never calculates authoritative staffing or queries SQLite.
- Added `corepack pnpm dev:military-fixture`: a loadable development save with a real battalion hierarchy, nine assigned recruits and the existing personnel samples. Combat positions stay empty; qualification evidence denies all certificates and command eligibility rather than inventing them.
- Validate the native response before displaying rows. An older running backend now produces restart guidance instead of silently blank career/age/status/leadership cells.
- Updated GDD, SDD and this ticket's acceptance criteria to reflect the agreed screen responsibilities.

## How to use / API examples

In a desktop feature with an existing `SavedCampaign`, import the service from `apps/desktop/src/pages/military/military-service.ts`:

```ts
import { readMilitary } from './military-service';

const organization = await readMilitary(saved);
// organization.formations: stable IDs, parent IDs, name, leader ID,
// assigned count, slot count and vacancies (unknown counts are null).
// organization.people: current player-country service with formationId or null.
// Each person also includes rank, career, age, status and leadership for table rows.
```

The relative import above belongs beside the service. It invokes Tauri's `read_military` command with `fileName`, `campaignId` and `simulationVersion`. No country ID comes from the UI. The Rust boundary is:

```rust
use military_management_persistence::military;

let organization = military::read(
    save_directory,
    &saved_file_name,
    &campaign.id,
    &campaign.simulation_version,
)?;
```

Here `save_directory` is a `&std::path::Path`, the filename is an existing selected save, and `campaign` is its loaded campaign record. The reader validates the file and campaign compatibility, uses one read-only snapshot, and rejects changed campaign IDs or unsafe/missing files without creating a save. No player country returns an empty organization. The native regression test executes this boundary against an isolated saved campaign and a catalog-created company; these snippets were reviewed against the code.

Search and expansion are page-local. Search does not change staffing totals or make a backend request per character. These totals describe filled positions, not combat readiness; equipment and location remain unavailable here.

## How to test / QA

1. Stop any existing development command with Ctrl+C. From the repository root, run `corepack pnpm dev:military-fixture`, then `corepack pnpm dev`. Restarting rebuilds the native backend; refreshing React alone cannot update an older native binary. The fixture command creates a fresh save without replacing your existing saves.
2. Load **Military organization fixture**. Open **Military Organization**. Expand **1st Infantry Battalion** and its descendants through company, platoon, squad and team. Operational billets are vacant. Expand **1st Recruit Squad**: nine assigned recruits appear in the personnel table, with 9/9 staffing and zero vacancies. **Awaiting Assignment** contains the original unassigned personnel samples.
3. Type part of a visible person's name. Matches update while typing; the group's total stays unchanged. Open the person's name, then **Back to Military Organization**. Search and expansion remain, and keyboard focus returns to that name.
   Rows match the Personnel table. Repeat by clicking the Rank cell instead of the name, and click a column heading to sort the visible group.
4. Clear search; type a name that does not exist. Expect the no-matches message and the permanent Awaiting Assignment group.
5. Open **History → Former personnel**. The existing roster opens with the former-service filter. The old separate Personnel sidebar item is absent.
6. A new campaign without personnel/formations shows an empty organization. Browsing does not mutate its save.

The populated Battalion → Company → Platoon → Squad → Team → person flow is currently reproducible through the browser test fixture:

```powershell
corepack pnpm exec playwright test tests/e2e/military.spec.ts tests/e2e/personnel.spec.ts --project=chromium --workers=1 --timeout=90000
```

That test uses IPC doubles, not a playable generated army save. PERS-02-T06 owns the loadable scenario generator; this ticket adds neither formation editing nor qualification workarounds.

New development fixtures use distinct full names rather than numbered Alex Morgan copies. Existing saves retain their identities. The Add workflow is recorded as PERS-02-T10, following the approved TRAIN-01-T07 certificate-storage prerequisite.

## Validation performed

- TypeScript checks and root ESLint passed.
- Relevant Military, Personnel and navigation component suites: 27 tests passed; Military's updated count regression was rerun (4 passed). Campaign flow regression: 5 passed.
- Chromium E2E: both organization navigation/state restoration and existing personnel filtering/paging passed. Initial two-worker run timed out while creating browser pages; retry with one worker and a 90-second timeout passed.
- `corepack pnpm test:native` passed: 113 persistence unit tests, 5 CLI tests, 1 doctest and 3 desktop transport tests. The strengthened organization test also passed separately after that full run.
- Prettier, Rust formatting and `git diff --check` passed. Clippy passed for both native manifests with all targets and `-D warnings -A clippy::too_many_arguments`; the exemption is for the existing personnel reader's argument-count warning. No lint configuration was weakened.
- UI production build succeeded as part of Playwright startup.
- Table refinement: 23 Military/Personnel component tests passed, and the native organization regression validates age, career, health display and leadership data. Both browser regressions passed after the table change; Military was rerun successfully after correcting row-click focus restoration.
- Development fixture and stale-backend refinement: five Military component/service tests passed; the native fixture save/load regression passed; persistence Clippy passed with the existing exemption. Executed `corepack pnpm dev:military-fixture` successfully to create a local save. The generator is limited to development UI testing, not the later playable scenario pipeline.
- Manual Tauri walkthrough and clean-environment build were not performed.

## Artifacts

- No distributable build or generated save is committed.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T04: authoritative formation summaries.
- PERS-02-T06: future loadable PeacefulSmallArmy scenario.
