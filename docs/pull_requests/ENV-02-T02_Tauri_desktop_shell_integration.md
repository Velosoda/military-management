# ENV-02-T02 — Tauri desktop shell integration

Ticket status: **Completed**. The desktop shell is verified; this is not a gameplay release.

## Ticket

ENV-02-T02

## Summary

The React preview is wrapped in Tauri. The audit corrected the missing development URL, matched the fixed Vite port, removed the unused shell plugin, and replaced build-time source-icon mutation with static assets.

## How to test

From the repository root, run `corepack pnpm run doctor`, `corepack pnpm check`, `corepack pnpm dev`, and `corepack pnpm build` on a supported MSVC environment. Verify the native window, edit/save HMR, and packaged offline startup.

## Validation

See [project audit](../audits/project_audit.md) for actual results. The full quality gate passes 22 tests. The root development command served the React entry point through Vite and opened a responsive Tauri debug window. Native release build produced the executable and both MSI/NSIS installers; the release executable launch smoke confirmed a responsive process and the expected window title. HMR edit/reload, visual rendering, installer execution and networking-disabled startup remain separate follow-up validation.

## Expected artifacts

`apps/desktop/src-tauri/target/release/` and its `bundle/` directory, after a successful native build.
