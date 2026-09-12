## Ticket

- WORLD-01-T03 — Implement campaign load/save metadata

## Summary

Campaigns can now be listed, loaded and saved to their current local file. Healthy saves remain visible alongside per-file errors; unsupported or incomplete saves are rejected without migration or replacement. Save confirms current committed SQLite state rather than creating a checkpoint or writing a frontend snapshot.

## What I changed

- Added native listing/loading with schema-history, campaign-version, simulation-label and metadata validation. Missing files are never recreated and unsafe paths/links are rejected.
- Added current-file Save with campaign identity verification, WAL checkpointing and file sync. It returns fresh persisted metadata after success and preserves other campaign files.
- Added an application session that retains only filename/ID selection, preserves selection on failure, and rejects overlapping load/save operations.
- Added typed Tauri commands and a desktop adapter. Seeds remain exact decimal text in transport and bigint in domain records.
- Documented the accepted current-file Save behavior and initial compatibility policy in the GDD/SDD, with a practical usage guide. No migration, new dependency, UI screen or cloud service was added.

## How to use / API examples

In desktop application code under `apps/desktop/src/`, running in Tauri:

```ts
import { createDesktopCampaignSession } from '@/app/campaign-files-service';

const session = createDesktopCampaignSession();
const entries = await session.list();
const available = entries.find((entry) => entry.status === 'available');
if (available) {
  const loaded = await session.load(available.fileName);
  const saved = await session.save();
  console.log(saved.fileName === loaded.fileName); // true
}
```

Reuse the session across navigation. Save before load rejects; a failed load preserves the previous selection. Entries with `status: 'unavailable'` carry an actionable `error` rather than campaign metadata. After creating a campaign, load its returned filename to select it.

The example was reviewed against the API; application/adapter tests exercise the calls with controlled responses, and native tests exercise real files separately. See [the usage and testing guide](https://github.com/Velosoda/military-management/blob/WORLD-01-T03/docs/persistence/campaign_loading.md) for expected results, compatibility rules and failure cases.

## How to test / QA

1. From the repository root, run `corepack pnpm exec vitest run packages/application/src/campaign-session.test.ts apps/desktop/src/app/campaign-files-service.test.ts --coverage.enabled=false`. Expect six passing tests for selection, errors, overlapping operations and transport.
2. Run `corepack pnpm test:native`. The file-backed fixtures verify current progress survives save/reopen, other files remain unchanged, WAL data reaches the main file, and damaged/incompatible/missing/replaced saves fail safely. A competing-writer case verifies retry.
3. Run `corepack pnpm check` for the full gate. All database fixtures use temporary data; no development/player saves need resetting.

No new frontend controls exist yet. WORLD-01-T04 will supply title-screen/Home controls and manual create/save/quit/reopen/load instructions.

## Validation performed

- `corepack pnpm check` passed: formatting, lint, strict TypeScript, 137 Vitest tests, 51 native tests and one Rust documentation example. The desktop test target compiled successfully.
- Rust formatting, documentation formatting and `git diff --check` passed.
- Manual Tauri UI interaction and browser E2E were not run for this backend ticket. Loading currently returns campaign metadata, not a populated world; only the installed schema and supported simulation label are accepted.

## Artifacts

- `docs/persistence/campaign_loading.md` — API usage, errors and test guide.
- Generated coverage/native outputs remain ignored.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated, including pertinent GDD/SDD decisions
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment — hosted CI supplies clean-checkout validation

## Related Tickets

- WORLD-01-T02 — creation/native save boundary (merged dependency).
- WORLD-01-T04 — title-screen, campaign entry and Home controls.
- DOCS-01-T03 — title-screen planning PR; implementation here records the accepted current-file Save decision.
