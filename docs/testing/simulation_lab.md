# Simulation Lab shell (ENV-06-T03)

Run `pnpm dev` to open the canonical Tauri development window, then select **Simulation Lab** in the left navigation.

[EmptyWorld](empty_world.md) is available for baseline campaign-fixture loading and invariant checks (ENV-06-T04). Its time controls are disabled until the campaign clock exists. The steps below exercise the separate diagnostic scenario.

1. Select **Lab controls diagnostic**. Leave Seed override empty for seed 42, or enter an unsigned 64-bit decimal integer.
2. Select **Load scenario**. Check the effective seed, completed steps, diagnostic summary and invariant results.
3. Use **Advance 1 day**, or enter a whole number from 1 to 365 and select **Advance N days**.
4. Select **Check invariants** to inspect the current state without advancing.
5. Select **Reset scenario** to rebuild with the loaded seed. Repeat the same advances to reproduce the same seeded draw.

Changing the selection or seed input does not change an already loaded scenario; select Load to apply it. Reset retains the loaded seed. Navigation away and back preserves the session, while a full app reload starts a fresh development session. Invalid inputs and callback failures display an error and leave recovery controls available. Failed invariants are displayed with their descriptions and issue messages.

The diagnostic is deliberately not EmptyWorld: it owns only a day counter and seeded number, uses one step per diagnostic day, and changes no campaign or database. The authoritative 15-minute clock, AdvanceTime command and actual gameplay scenarios remain in their owning tickets. The 365-day limit bounds this synchronous developer control; it is not a gameplay time limit.

## Ownership

`packages/application/src/simulation-lab.ts` validates Load/Reset/Advance/Check commands and owns the active adapter. Its injected `LabScenario` boundary accepts day requests; a future campaign adapter will translate those requests through the real application clock. The application service does not depend on React, Tauri or the scenario framework.

`apps/desktop/src/dev/simulation-lab-service.ts` composes the diagnostic registry with that boundary. State remains in its scenario session; React holds only form fields, errors and the returned diagnostic presentation. No SQL or filesystem access is introduced. The page and diagnostic are behind a development-only dynamic import and are excluded from production output. Production also rejects the Lab route.

The UI is synchronous at this foundation stage. Long-running/native adapters will need an asynchronous command contract with busy/cancellation behavior in their owning tickets; they must not run expensive campaign simulations in React handlers.

## Automated validation

- `pnpm check`: application command validation, component interactions/errors and all existing checks.
- `pnpm test:e2e`: production navigation/exclusion tests on port 4176 and the development Lab workflow on port 4177. Playwright owns both servers and refuses port reuse. The development project allows 90 seconds for the workflow, including cold Vite dependency optimization on first navigation; production retains its 30-second timeout.
- The Lab browser test covers seed override, advance 1/N days, navigation continuity, reset/replay, invariant checks and invalid-seed recovery using the same code that runs inside Tauri.

The browser tests are frontend/application integration evidence, not native persistence or a real game-clock test. No production environment flag was added to expose developer tools.
