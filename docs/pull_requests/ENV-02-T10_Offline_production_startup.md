## Ticket

- ENV-02-T10 — Verify offline production startup.

## Summary

Verified that the production desktop shell starts and navigates with external WebView networking blocked and no development server. Added a repeatable offline startup procedure and documented the test boundary; saves remain later work as agreed with the user.

## What I changed

- Added `docs/development/offline_startup.md` and linked it from README.
- Recorded release startup, navigation, reload, and close/reopen evidence. No application or runtime configuration changes were needed.
- Marked only ENV-02-T10 Completed after its smoke checks passed.

## How to test / QA

- Run `corepack pnpm build`; production executable, MSI, and NSIS builds passed on the prepared Windows machine.
- Follow the manual procedure in `docs/development/offline_startup.md` using the release executable with networking unavailable.
- Automated native smoke used a fresh WebView profile and unreachable proxy. An external request failed with `ERR_PROXY_CONNECTION_FAILED`. Home, every navigation destination, cache-disabled reload, and repeat startup passed; Simulation Lab was absent and no application runtime errors occurred.
- No listeners were present on the proxy, development, or preview ports. The app loaded its embedded Tauri origin.
- `corepack pnpm check`: formatting, lint, strict TypeScript, and all 40 tests passed.
- Test limitation: external WebView HTTP/HTTPS was blocked; the PC's adapter stayed connected. Blanket CDP offline emulation also blocked the embedded origin, so it was not used for acceptance. Native code contains no application networking.

## Artifacts

- `apps/desktop/src-tauri/target/release/military-management-desktop.exe`.
- MSI and NSIS installers under `apps/desktop/src-tauri/target/release/bundle/`.
- Local ignored smoke scripts and screenshot listed in `docs/development/offline_startup.md`.

## Checklist

- [x] Tests added / updated — documented manual procedure and executed native smoke.
- [x] README / docs updated.
- [ ] Build verified on clean environment — prepared Windows checkout only; installer execution not tested.

## Related Tickets

- Dependency: ENV-02-T02.
- Fresh-machine provisioning, persistence, saves, and packaged gameplay smoke remain with their owning bootstrap, ENV-03, SAVE, and REL tickets.
