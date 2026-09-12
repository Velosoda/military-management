# WORLD-01-T04 - Campaign title screen and Settings save controls

## Ticket

- WORLD-01-T04

## Summary

The desktop now starts at a title screen with New Campaign, Load Campaign and Quit. Creating or loading enters Home; Settings displays the selected campaign and provides Save and Quit to title screen.

## What I changed

- Added accessible creation and local-save selection screens, including optional names/seeds, validation, loading states, retryable errors and damaged-save reporting.
- Kept campaign persistence behind the existing application/native services. Save updates the selected file; returning to title is navigation, while title-screen Quit exits Tauri.
- Moved the game shell behind explicit creation/loading, so startup and reload never silently resume a campaign.
- Added UI/service coverage, browser journeys and a real Windows WebView2 create/save/exit/reopen/load test with isolated storage. Its separate executable uses the same app entry point without replacing a running development executable.
- Updated GDD, SDD and backlog to reflect the agreed Settings placement.

## How to use / API examples

Inside desktop application code, create one service per UI session. This example writes a new local campaign file; use an isolated development database when experimenting.

```ts
import { createCampaignUiService } from './app/campaign-ui-service';

const campaigns = createCampaignUiService();
const saved = await campaigns.create({ name: 'Practice', seed: '42' });
// saved.fileName identifies the selected file; saved.campaign.seed is 42n.
await campaigns.save(); // Confirms committed state in that same file.
const entries = await campaigns.list(); // Available or unavailable per file.
await campaigns.load(saved.fileName); // Explicitly selects and opens a save.
```

The import is relative to `apps/desktop/src`. Reviewed against implementation; the service tests execute the equivalent flow through mocked IPC, and desktop E2E exercises real storage. Invalid seeds reject creation; a file created successfully but failing to open raises `CreatedCampaignError`, which the UI recovers through Load Campaign rather than creating a duplicate. `quit()` invokes native application exit; Settings navigation must not call it.

Online/shared seeds, world-time advancement and other Settings preferences remain future work. The browser fixture is test-only; real save operations require Tauri.

## How to test / QA

1. From this branch at repository root, run `corepack pnpm dev`. Expect the title screen even if saves already exist.
2. Choose New Campaign. Enter `Practice` and seed `42`; Create campaign opens Home. Blank name/seed also work using defaults; `-1` must show a validation error.
3. Open Settings in the top bar. Expect the campaign name, 1 January 2005, seed and filename. Select Save; expect `Campaign saved.`
4. Select Quit to title screen. The window stays open and shows the three title actions. Select Quit there; the application closes.
5. Run `corepack pnpm dev` again. Select Load Campaign and load Practice. Home opens; Settings shows the same identity/date/seed/file. Saving again must not add a copy.
6. Repeat with another campaign if desired; each creation intentionally adds a separate local file. No database reset is required. Keyboard Tab/Enter should operate the controls and headings should receive focus after navigation.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, Vitest coverage and native tests (51 tests plus one doctest).
- `corepack pnpm test:e2e`: all six browser journeys passed.
- `corepack pnpm exec playwright test --config playwright.desktop.config.ts`: real Tauri workflow passed after rebuilding the separate binary with normal Windows application resources and allowing time for WebView startup.
- Lint and TypeScript were rerun after test/config edits. The native build and UI production build passed; this was the existing workstation, not a clean environment.

Reviewer steps above are repeatable manual QA instructions, not a claim of an agent-performed manual session.

## Artifacts

- Native automated screenshots and diagnostics: `test-results/desktop/` (generated, ignored).
- Browser report: `playwright-report/` (generated, ignored).

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-01-T02: campaign creation/storage
- WORLD-01-T03: local load/save metadata and persistence
