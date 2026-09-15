# WORLD-03-T04 - Live clock advancement screen

## Ticket

- WORLD-03-T04

## Summary

With a campaign loaded, Advance Time now opens a screen that updates as native
SQLite ticks commit. Stop finishes the in-flight tick before returning Home.
Completing the internal one-day batch shows a review with Continue advancing.

## What I changed

- Added [AdvanceTimePage](../../apps/desktop/src/pages/advance-time/AdvanceTimePage.tsx)
  for confirmed clock progress, campaign summary, completion and failure states.
- Connected the top-bar action and App lifecycle to the existing generic
  orchestrator through the desktop campaign service. Game navigation is outside
  the advancement screen; unmount requests cancellation. Save/load/create/quit
  and advancement share an operation guard.
- Added an optional committed-progress observer to `createAdvanceTime`. Each
  update follows a successful native commit, and rejected ticks publish nothing.
- Updated displayed campaign metadata as commits arrive and removed the stale
  Home claim that no time has advanced. Save/reopen uses real persisted time.
- Added component, service and browser coverage; extended the existing native
  campaign journey to advance a day and verify the same time after reopening.

## How to use / API examples

The optional fourth parameter on the generic advance command receives committed
progress. With imports relative to repository root:

```ts
import { createDesktopAdvanceTime } from './apps/desktop/src/app/advance-time-service';

const advance = createDesktopAdvanceTime();
let stopRequested = false;
const result = await advance(
  'campaign-example.sqlite', // replace with a real selected save
  1440,
  () => stopRequested,
  ({ campaign, ticksCompleted, targetTime }) => {
    // Present these committed values; this callback does not calculate game time.
    console.log(campaign.gameTimeMinutes, ticksCompleted, targetTime);
  }
);
```

Use the shared `CampaignUiService.advance(interrupted, onProgress)` for normal UI
integration so advancement cannot overlap save/load operations. App owns only
presentation state and stop intent; SQLite remains authoritative. The native
adapter requires Tauri. Browser E2E uses an explicit test-only IPC fixture.
Equivalent observer behavior is executed in application and service tests.

This API changes the selected save's clock. Use a disposable campaign when
experimenting. A failed/unknown commit response shows last confirmed time; reload
before retrying. The new UI does not offer Continue after an error, and each new
advancement request reloads the selected file before starting.

## How to test / QA

1. Run `corepack pnpm dev`. Create a disposable campaign or load a compatible save.
2. Click **Advance Time** in the top bar. The screen opens directly, with no
   duration picker. Confirm the displayed time and progress increase while running.
3. Click **Stop** while running. The control becomes **Stopping…**, then Home
   appears after the current tick finishes. Settings shows the retained timestamp.
4. Advance again and let the batch finish. **Advancement complete.** appears;
   the clock has advanced one day from that run's starting time. **Continue
   advancing** starts another batch; **Return Home** leaves the review screen.
5. Open Settings, Save, Quit to title screen, then load the same campaign. Its
   advanced date/time must remain. Quit/relaunch the app to verify the same result.
6. Stop is available by keyboard. No activity reports are invented: the summary
   says none are available. Errors are displayed as alerts, with no uncommitted
   clock jump and no automatic retry.

For automated checks, use `corepack pnpm check`, `corepack pnpm test:e2e` and
`corepack pnpm test:e2e:desktop`. Native E2E owns disposable saves and closes only
its own app process. It does not touch the normal development campaign files.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, 201 Vitest tests, 63 native tests and one doctest.
- `corepack pnpm test:e2e`: seven browser tests passed.
- `corepack pnpm test:e2e:desktop` built the production UI/native test executable; its initial test failed on the harness's five-second WebView2 page-startup wait before exercising gameplay. Extended that startup wait to 30 seconds, then `corepack pnpm exec playwright test --config playwright.desktop.config.ts` passed the native advancement/save/quit/reopen/load journey using the same built executable.
- Inspected the native advancement screenshot. The user also manually tested advancement and confirmed that time persists.
- Backlog validation: 277 unique, well-formed ticket rows; WORLD-03-T04 is Completed and all other existing statuses are preserved. `git diff --check` passed.
- No clean-machine build performed.

## Artifacts

- Native screenshots under ignored `test-results/desktop/` (including advancement).
- Test traces/reports under ignored `test-results/` and `playwright-report/`.

## Limits

Only the clock currently advances. Combat/event feed, full overview, Pause/Resume,
automatic continuation countdown and Decision Point producers remain TIME-01/CMD
work. This ticket supplies incremental progress and Stop, not a second simulation
engine. No schema migration is needed.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Save compatibility planning follow-up

Added SAVE-01-T05 for safe player-facing save upgrades, with explicit MVP exit
and packaged-release validation dependencies. GDD/SDD now require backup,
validation and recovery while leaving data transformations to each migration.
This is planned work: this PR still rejects older save schemas and does not
upgrade existing files. Existing backlog statuses were preserved.

## Organization and advancement planning

The advancement page and its component tests are colocated under
`apps/desktop/src/pages/advance-time/`; shared UI primitives remain in components,
application orchestration remains in `packages/application`, and browser/native
journeys remain in their existing test directories.

Recorded the shared master clock and future backend-owned loop in the GDD/SDD
and TIME-01-T02/T03 scope. Future delivery batches committed results with bounded
buffering so the UI stays close to world time. Pause/Stop settle at tick boundaries;
new orders affect subsequent ticks. This PR retains the current clock-only loop.

## Related Tickets

- WORLD-03-T02/T03: atomic clock commits and rollback protection
- TIME-01-T02/T03: full advancement lifecycle and live feed/overview
- CMD-02-T02: Decision Point interruption
