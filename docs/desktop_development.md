# Desktop development workflow (ENV-02-T09)

From the repository root, run `corepack pnpm dev` (or `pnpm dev` with the pnpm shim enabled). Tauri starts Vite and opens the native application window. Save React component edits to see them update in that window. Compatible component edits preserve React state; edits that change module boundaries or hooks may reset state or reload. Rust/native changes may rebuild and restart the shell.

This uses the existing [Tauri/Vite integration](https://v2.tauri.app/start/frontend/vite/): `beforeDevCommand` starts Vite, `devUrl` points to its fixed loopback port, and the React plugin handles frontend refresh. Browser preview uses the same React source and provides no separate gameplay implementation.

## Repeatable manual check

1. Stop any existing browser preview or desktop development session with Ctrl+C in its terminal. Port 5173 must be free; Vite intentionally fails rather than silently choosing another port.
2. Run `corepack pnpm dev` and wait for the Military Management desktop window.
3. Navigate to Military.
4. In `apps/desktop/src/components/layout/PlayerCard.tsx`, temporarily change `Commander not assigned` to `HMR verification active` and save.
5. Confirm that the native window shows the new text without a manual refresh or restart, while Military stays selected.
6. Undo the temporary change and save. Confirm the original text returns.
7. Stop the development command with Ctrl+C. Check that the app closes and port 5173 is released before starting another session.

If an interrupted session leaves a server or build running, identify its command and confirm it belongs to this checkout before stopping it. Do not terminate every Node or Cargo process on the machine. A Cargo build lock can indicate another build is still running.

## Persistence boundary

SQLite is not implemented yet. `.env.example` reserves `./dev-data/military-management-dev.db`, but the native shell does not consume that setting or open a database. `corepack pnpm db:status` reports this explicitly. ENV-02-T09 verifies the development database path only when persistence is available, as its acceptance scope specifies; real connection/migration/seed validation belongs to ENV-03 and the bootstrap integration tickets. There is no mock database or alternate browser persistence path.

## Agreed scope

The user requested conventional development behavior without additional custom workflow requirements. This ticket verifies root-command launch and frontend hot reload in the native app. Native packaged offline startup remains ENV-02-T10; bootstrap and the shared Playwright harness remain separate tickets.

## Verification evidence (2026-09-06)

The root command compiled and opened a responsive native Military Management window on Windows. A local CDP check connected to its WebView2 instance and verified `window.__TAURI_INTERNALS__`, then changed and restored PlayerCard source text. Both updates appeared automatically while the selected Military route, a document sentinel, and `performance.timeOrigin` remained unchanged. No runtime errors were reported. The temporary source edit was restored exactly. Ctrl+C closed the native app and released port 5173.

The check used a process-scoped `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9334`; no debug port was added to application configuration. Local evidence is in ignored `.cache/ENV-02-T09-smoke.mjs` and `.cache/ENV-02-T09-native-hmr.png`. The manual procedure above requires no debug port. The existing configuration passed without application-code changes. `corepack pnpm check` passed formatting, lint, strict type checks, and all 40 tests.
