## Ticket

- ENV-02-T09 — Verify canonical Tauri HMR workflow.

## Summary

Verified that the root development command opens the native Tauri app and saved React edits appear without restarting or reloading it. Added a repeatable manual procedure and clarified the pending SQLite integration.

## What I changed

- Documented normal development, source edit/save/revert verification, shutdown, and recovery from an occupied port or orphaned build.
- Linked the workflow from README. No application or configuration changes were needed.
- Converted the user-supplied backlog's 59 plain-text tables to GitHub-compatible pipe tables. Preserved all 231 ticket IDs and statuses before advancing only ENV-02-T09 to Completed.

## How to test / QA

- Follow `docs/development/desktop_development.md`: run `corepack pnpm dev`, navigate to Military, change PlayerCard text, save, undo, and save again.
- Native Windows/WebView2 smoke passed: both edits appeared, the route and document lifetime were preserved, and no runtime errors occurred. The source was restored exactly afterward.
- Ctrl+C shutdown passed: native app exited and port 5173 was released.
- `corepack pnpm check` passed formatting, lint, strict TypeScript, and 40 tests.
- SQLite is not implemented; the ticket's conditional database-path check is not applicable yet. No claim of database connectivity is made.

## Artifacts

- Local ignored evidence: `.cache/ENV-02-T09-smoke.mjs`, `.cache/ENV-02-T09-native-hmr.png`.
- Native debug build produced by `corepack pnpm dev` in the existing Windows checkout.

## Checklist

- [x] Tests added / updated — repeatable manual workflow plus executed native smoke.
- [x] README / docs updated.
- [ ] Build verified on clean environment — existing prepared Windows checkout only.

## Related Tickets

- Dependencies ENV-02-T02 and ENV-02-T08 are complete.
- SQLite (ENV-03), packaged offline startup (ENV-02-T10), and the shared Playwright harness (ENV-04-T04) remain separate work.
