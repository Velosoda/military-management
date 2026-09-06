## Ticket

- ENV-02-T03 — Configure Tailwind v4 and semantic design tokens

## Summary

The desktop shell now uses a shared semantic palette through plain CSS and Tailwind v4 utilities. This completes only ENV-02-T03.

## What I changed

- Added Tailwind v4 and its Vite plugin.
- Centralized surface, text, border, operational-state, and intelligence-state colors in `apps/desktop/src/tokens.css`. Inline theme aliases expose utilities such as `bg-panel`, `text-muted`, and `text-danger`; the default color palette is disabled.
- Migrated shell colors to these tokens, preserved heading typography under Preflight, and gave the Preview badge neutral semantic colors.
- Recorded ticket completion and clarified the one-ticket-per-branch/PR rule in `AGENTS.md`.

## How to test / QA

- `corepack pnpm build:ui` — passed.
- `corepack pnpm check` — formatting, lint, type checking, and all 22 existing tests passed.
- `corepack pnpm dev:ui` — inspect the shell at `http://127.0.0.1:5173`. Headless Edge smoke confirmed all 11 required tokens exist, semantic utilities respond to runtime token changes, and the desktop layout has no horizontal overflow. Screenshot reviewed.

## Artifacts

- Frontend output: `apps/desktop/dist/` (ignored).
- Local smoke screenshot: `.cache/ENV-02-T03-desktop.png` (ignored).

## Checklist

- [x] Existing tests and ticket-required style/build smoke passed; no new test dependencies needed.
- [x] Ticket status and process documentation updated.
- [x] Frontend build verified in the current development environment.
- [ ] Fresh-PC/bootstrap verification — outside this ticket's scope.

## Related Tickets

- Depends on ENV-02-T01. No other ticket is completed by this PR.
