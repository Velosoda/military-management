## Ticket

- DOCS-01-T03 — Define title-screen and Home save scope

## Summary

The existing campaign UI ticket only required New Campaign and Load Campaign. It now explicitly covers Load/Quit on the title screen and Save on Home, with a create/save/quit/reopen/load validation flow.

## What I changed

- Updated the GDD and SDD with the requested control placement; Options/settings are outside the initial title-screen scope.
- Startup always shows the title screen, even when saves exist; it does not automatically resume a campaign.
- Recorded online campaign storage/shared-seed browsing as post-MVP work under REL-02-T01. Local seed entry must distinguish starting a new campaign from resuming stored progress; seeds are not unique save identifiers.
- Expanded WORLD-01-T03 to own the agreed save operation and WORLD-01-T04 to expose it through Home and test the complete workflow.
- Save updates the current campaign file; the entry point for the existing New Campaign requirement remains a kickoff question. No manual-only persistence policy or extra title-screen action is assumed.
- Preserved all existing ticket statuses. No runtime code changed.

## How to use / API examples

No API changed. Use the updated campaign ticket criteria when implementing WORLD-01-T03 and WORLD-01-T04; resolve their remaining workflow questions before dependent implementation.

## How to test / QA

1. Compare GDD §21, SDD §24 and the WORLD-01-T03/T04 rows: title screen has Load/Quit; Home has Save.
2. Confirm New Campaign is retained, Options/settings are excluded from this scope, and the Save decision and remaining New Campaign question are documented.
3. Confirm future QA explicitly covers create/save/quit/reopen/load in Tauri and verifies that reopening lands on the title screen even with existing saves. There is no new screen to test in this documentation PR.

## Validation performed

- Reviewed agreement between design documents and backlog; both edited campaign rows retain their Not yet started statuses and ten-column table structure.
- Prettier passed for the PR writeup; `git diff --check` passed. Authoritative build documents retain their established formatting. Runtime tests are not applicable.

## Artifacts

- Updated authoritative documents and backlog.

## Checklist

- [ ] Tests added / updated — documentation only
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation — no runtime change
- [ ] Build verified on clean environment — no build required

## Related Tickets

- WORLD-01-T03, WORLD-01-T04
