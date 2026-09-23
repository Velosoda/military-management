## Ticket

- PERS-02-T11

## Summary

Players can create an empty infantry battalion and transfer checkbox-selected enlisted personnel into compatible team vacancies. A preview explains who fits and who stays; confirmation rechecks the current save and reports partial results.

## What I changed

- **Create Battalion** instantiates the existing infantry battalion template and its child formations/billets atomically. It creates no personnel or equipment. Names are provisional system-generated labels; official naming allocation remains T13.
- Clicking an enlisted row toggles selection, with larger checkboxes and a selected-row highlight; officers are disabled. Names are plain text and a trailing Info icon opens the soldier record without toggling selection. Selection persists while drilling through formations. **Transfer selected** opens a destination/preview dialog, with no movement until confirmation.
- Selection updates preserve table column identities and reuse the current formation roster. This avoids remounting cell controls on every click; checkbox focus and Space-key toggling are covered by a regression test. No native save read or write is performed for selection alone.
- Every row shows the same Actions controls: plus for assignment and Info for the personnel record. Unavailable assignment actions remain visible, focusable and disabled with hover/accessibility explanations (officer appointments, unavailable status, already assigned, or read-only view). Certificates and destination vacancies remain validated by the backend dialog/preview.
- With a selection, the row plus opens the bulk preview for exactly those selected people; with no selection it assigns only that row's person. Its hover description shows the selection count. A regression test verifies selecting two people then clicking one plus previews both.
- Military rows expose `healthStatus` directly from persisted health, displaying Healthy/Wounded/Recovering/Unknown under Health. Health no longer becomes `available` in this API. Existing `woundSeverity` remains a separate person field (minor/major/severe/null); no wound mechanics or save migration are added. Restart Tauri after updating this IPC contract.
- Native planning uses shared certificate and billet eligibility, reserves each vacancy once and processes people in stable ID order. Existing members of the destination, officers, unavailable people, unqualified people and capacity overflow remain in place.
- Confirmation includes the source billet observed in the preview. Changed assignments are skipped; vacancies and qualifications are checked again. Every successful transfer records old/new billet, campaign time and a readable reason through the ordinary assignment service.
- All writes share one transaction: partial eligibility is deliberate, but unexpected failures roll back every assignment/history write. Foreign-country or invalid-save requests fail rather than partly applying.
- The explicit interim policy treats the current unlocated starter army as undeployed and co-located. If any player formation has a real cell location, these new commands fail closed until location/deployment integration replaces that policy. No location is changed and no map work is introduced.
- The existing single-person Add behavior remains intact. Formation absorption, hierarchy moves, officer appointments and real movement remain separate work.

## How to use / API examples

In a desktop page or test beside the military feature, use the typed service:

```ts
import { organizationService } from './organization-service';

// saved is the currently selected SavedCampaign; use a disposable test campaign.
const destination = await organizationService.create(saved);
const plan = await organizationService.preview(saved, destination.id, selectedPersonIds);
// Display the plan first; call only when the player confirms and at least one person fits.
const movedOrSkipped = await organizationService.transfer(saved, destination.id, plan);
```

`transfer` submits only preview-approved people and their expected source billets.
The UI combines backend outcomes with people already rejected in the preview.
Do not treat the preview as a reservation: another command may fill a vacancy.
The service validates IPC responses with Zod; errors leave the dialog available
for a new preview. A failed creation response refreshes the roster before retrying.

Native entry points are `military_management_persistence::military::organization::{create, preview, transfer}`.
They take the save directory, filename, campaign ID and simulation version; preview
also takes destination battalion ID and person IDs. Transfer takes `Selection`
records containing person ID and expected source billet. They open the selected
existing compatible save and own their transactions. No migration/reset is needed.
Native regression tests execute these APIs with isolated fixture saves; component,
transport and browser tests exercise the frontend flow. Examples above are reviewed
against those calls, not a standalone terminal command.

## How to test / QA

1. Restart `corepack pnpm dev` on PERS-02-T11 to load the new native commands. Load PeacefulSmallArmy or another current military fixture save. Use a disposable save because these commands persist immediately.
2. Open **Military Organization** and click **Create Battalion** once. Expect a new infantry battalion card with zero assigned people and a complete empty child hierarchy. Existing personnel totals stay unchanged.
3. Select a few enlisted people by clicking rows or checkboxes, including people currently assigned to another battalion. Officers' checkboxes are disabled. Navigating to another formation preserves the selection count. Open a soldier using the trailing Info icon and return; selections remain checked.
4. Click **Transfer selected**, choose the new battalion and click **Preview transfers**. Review names and the move/remain counts. **Cancel** changes nothing; no confirmation is available before a valid preview.
5. Confirm. Expect a summary, updated staffing, moved people in the destination, and skipped people still selected. Expand **Why personnel remained** for explanations. Drill back to the source to verify its vacancies increased.
6. To see partial eligibility, select a certified enlisted soldier and a recruit without Basic Training, then preview the new battalion. Expect only the certified soldier to qualify. A full destination should report no compatible vacancies; same-battalion selections remain in place.
7. Return to title, load the save again and verify the new formation and transfers remain. Service history is persisted; its fuller frontend display remains PERS-01-T07.

## Validation performed

- Seventeen military component/service tests passed; the shared-table test also passed earlier, including row selection, preview-before-confirmation, partial results, failed-submit recovery and expected-source IPC guards.
- Nine native military-related tests passed, including empty creation, repeated transfer history, stale-source rejection, capacity reservation, certificate/country/path checks, existing Add concurrency and rollback after an injected second-person history failure.
- Four browser military journeys passed, including creation, partial transfer, retained selection and reload. Browser transport is a test fixture; native persistence is verified separately.
- Root/desktop TypeScript and targeted ESLint passed. Native Tauri `cargo check` passed; all-target persistence Clippy passed with the existing `too_many_arguments` exemption. Rust/Prettier formatting and diff checks passed; inspected the browser overview screenshot.
- User confirmed assignment fills correctly and new battalion creation works. No agent-performed manual native Tauri walkthrough or clean-environment build claimed.

## Artifacts

- `apps/desktop/src/pages/military/TransferDialog.tsx`
- `apps/desktop/src/pages/military/organization-service.ts`
- `apps/desktop/src-tauri/src/organization_commands.rs`
- `packages/persistence/src/saves/military/organization.rs`

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T09/T10/T12; TRAIN-01-T07; PERS-02-T13/T14; PERS-01-T07.
