# WORLD-03-T02 - Transactional time-advance shell

## Ticket

- WORLD-03-T02

## Summary

Time advancement now runs fixed 15-minute clock transitions and commits each tick
independently to the selected save. A 24-hour request commits 96 ticks unless
interrupted or failed, preserving all previously acknowledged progress.

## What I changed

- Added the TypeScript application orchestrator with a fixed target, interrupt
  checks, contiguous tick traces, explicit failure results and an overlap guard.
- Added native SQLite clock commits against an existing compatible save. Identity,
  version and expected timestamp are checked in an immediate transaction; stale
  requests cannot overwrite later advancement. Missing files are never created.
- Added the Tauri command and desktop adapter. No database transaction crosses
  the bridge or remains open between ticks.
- Added full-day, interruption, failure, deterministic trace, native reopen and
  bridge precision tests; documented the application/persistence contract in SDD.

## How to use / API examples

From a desktop application module (import relative to repository root):

```ts
import { createDesktopAdvanceTime } from './apps/desktop/src/app/advance-time-service';

const advance = createDesktopAdvanceTime(); // reuse this instance in the session
let interrupted = false;
// Supply an existing compatible save filename from the campaign listing.
const result = await advance('campaign-example.sqlite', 1440, () => interrupted);
// completed: 96 committed ticks, campaign time increased by 1440 minutes
// interrupted: only ticks committed before interruption are included
// failed: inspect result.error and reload the save before retrying
```

This is an integration example for the Tauri runtime, not a browser-console or
shell command. Replace the example filename with an existing save; this API
**persists the time change** in that file. Use a disposable test campaign for
experiments. No automatic reset is performed. A control/event handler can set
`interrupted = true` while native commits are awaited; interruption takes effect
after the in-flight tick completes. Pause/resume lifecycle controls remain later.

`createAdvanceTime(repository)` in `packages/application/src/advance-time.ts`
accepts a repository with `load(fileName)` and atomic
`commitTick(fileName, expectedCampaign, nextCampaign)`. Its executable tests show
the full loop and interrupt callback; the desktop adapter tests verify transport
arguments and uint64 seed precision. Native tests commit 96 ticks and reopen SQLite.
No end-to-end Tauri runtime invocation was manually performed.

Durations must be non-negative whole multiples of 15 minutes. Zero reads without
writing. Invalid input/load errors reject the promise; failures after loading
return the last acknowledged campaign and trace with reason `failed`. A lost
commit response means actual persisted time may be ahead of that result: reload
before retrying. Trace data is diagnostic and is not yet persisted event history.

## How to test / QA

1. Run `corepack pnpm test -- packages/application/src/advance-time.test.ts apps/desktop/src/app/advance-time-service.test.ts`.
2. Run `corepack pnpm test:native` for real save-file commit/reopen validation.
3. Run `corepack pnpm check` for the complete quality gate.

There is no new frontend control to test. WORLD-03-T04 will connect the UI, refresh
the displayed campaign and coordinate advancement with save/load navigation.
This shell advances only time; DAY-01 will add simulation phases and their atomic
write sets. It does not yet move forces, issue directives or step scenarios.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, 196 Vitest tests, 61 native tests and one doctest.
- Rust formatting applied; `git diff --check` passed. Backlog validation confirms only WORLD-03-T02 changed and all 276 ticket rows remain well formed.
- Browser/desktop E2E and clean-machine build were not run.

## Artifacts

- Ignored coverage output under `coverage/`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-03-T01: pure clock
- WORLD-03-T03: injected failed-tick rollback regression
- WORLD-03-T04: frontend controls and interruption display
- DAY-01-T01: gameplay phase integration
