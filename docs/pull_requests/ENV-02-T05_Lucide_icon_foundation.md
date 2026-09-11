## Ticket

- ENV-02-T05 — Add Lucide icon foundation

## Summary

Add Lucide as the desktop interface icon family, with seven navigation icons and an informational Preview icon in the existing shell.

## What I changed

- Added `lucide-react` and selected Lucide in shadcn's `components.json`.
- Used explicit named imports, consistent 16px sizing and 2px strokes, inherited semantic colors, and decorative accessibility attributes beside visible labels.
- Documented icon usage and dependency ownership in `docs/frontend/ui_icons.md`.
- Completed only ENV-02-T05. Navigation and Advance Day remain disabled as before.

## How to test / QA

- `corepack pnpm check` passed: formatting, lint, strict type checking, and all 22 existing tests.
- `corepack pnpm build:ui` passed.
- Headless Edge smoke against the production frontend verified all eight inline SVGs render at 16px, inherit their parent text color, and carry decorative accessibility attributes. Navigation labels and disabled controls remain intact; semantic token overrides work; desktop layout has no horizontal overflow. Screenshot reviewed.
- To inspect manually, run `corepack pnpm dev` for Tauri or `corepack pnpm dev:ui` and open `http://127.0.0.1:5173/`.

## Artifacts

- `apps/desktop/dist/` — frontend build (ignored).
- `.cache/ENV-02-T05-desktop.png` — local smoke screenshot (ignored).

## Checklist

- [x] Ticket-required component smoke passed.
- [x] Existing tests and frontend build passed.
- [x] Icon convention and ticket status documented.
- [ ] Fresh-PC verification — not performed for this icon ticket.

## Related Tickets

- Depends on completed ENV-02-T04. No other ticket status changes.
