# Offline production startup (ENV-02-T10)

## Scope

The user agreed that this ticket covers the built desktop app reaching Home and navigating without internet, a hosted backend, an account, an external browser, or a running development server. Campaign saves and gameplay are later work. The current empty campaign screen is the expected result.

## Manual verification

1. On a prepared development machine, run `corepack pnpm build` from the repository root. Building and provisioning dependencies may need internet; this ticket covers runtime startup.
2. Stop any running development/preview servers. Locate `apps/desktop/src-tauri/target/release/military-management-desktop.exe`.
3. Disconnect networking on the test machine, or use an isolated test environment with network access disabled. Do not interrupt a shared machine's connection without coordinating first.
4. Launch the release executable directly. Confirm it opens its own Military Management window and displays Home with the empty inbox and unavailable campaign totals.
5. Visit each core navigation destination, then Help, Settings, and Inbox. Confirm headings and content render. Simulation Lab must be absent.
6. Close and reopen the executable while still offline. Confirm the shell loads again. Restore networking after the test.

The WebView2 runtime must already be installed. Fresh-machine prerequisites and installer provisioning belong to the bootstrap/release tickets; successfully building installers does not prove their installation on a clean offline machine.

## Architecture

Tauri bundles `apps/desktop/dist` through `frontendDist`. The release app serves those embedded assets through Tauri's custom protocol; its Windows `tauri.localhost` origin does not represent a hosted backend or a Vite server. `devUrl` and `beforeDevCommand` are development settings. The production React entry point excludes development previews and Simulation Lab. The native entry point starts Tauri without application networking or account services.

## Verification evidence (2026-09-06)

`corepack pnpm build` produced the release executable, MSI, and NSIS installers. `corepack pnpm check` passed formatting, lint, strict TypeScript, and all 40 tests. No application changes were needed.

The release executable was launched with a fresh WebView2 profile and a process-scoped unreachable HTTP proxy (`--proxy-server=http://127.0.0.1:9`). An external fetch failed with `net::ERR_PROXY_CONNECTION_FAILED`, confirming the block. Ports 9, 5173, and 4173 had no listeners. The app loaded embedded assets at `http://tauri.localhost/`, reached Home, and rendered all core screens plus Help, Settings, and Inbox. Simulation Lab was absent. A cache-disabled reload and a close/reopen cycle also passed, with no application runtime errors.

This test blocked external WebView requests, not the entire machine's network adapter. The native entry point has no application networking. WebView's blanket CDP offline emulation was unsuitable here: it prevented its local custom-origin navigation from loading, leaving a blank page. The successful proxy test preserved that local handling while denying external HTTP/HTTPS access. `navigator.onLine` therefore remained true; it was not used as evidence of connectivity.

Temporary WebView arguments and profiles were scoped to the test process, and no debug port or proxy was added to application configuration. Local ignored evidence: `.cache/ENV-02-T10-smoke.mjs`, `.cache/ENV-02-T10-network-probe.mjs`, and `.cache/ENV-02-T10-offline.png`. The network probe's expected failure was checked separately from application runtime errors. Installer execution on a fresh offline PC, saves, and gameplay were not tested.
