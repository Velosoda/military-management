## Ticket

- ENV-02-T04 — Install shadcn/ui with Base UI primitives

## Summary

Establish in-repository Button, Dialog, Tabs, and Tooltip components adapted from shadcn's Base UI registry. The shell uses the shared Button, and a development-only fixture demonstrates and exercises all four primitives.

## What I changed

- Added Base UI and the class-composition utilities used by the wrappers, with a `base-nova` shadcn configuration and matching TypeScript/Vite aliases.
- Kept component source, upstream license, generation instructions, and dependency ownership under `apps/desktop/src/components/ui`.
- Applied existing semantic colors, React 18 ref forwarding for Button composition, explicit tab orientation, and Base UI disabled-state styling.
- Added `?preview=ui` in development for component smoke checks; its JavaScript is excluded from production builds.
- Completed only ENV-02-T04 in the backlog.

## How to test / QA

- `corepack pnpm check` passed: formatting, lint, type checking, and all 22 existing tests.
- `corepack pnpm build:ui` passed, including after the final style adjustments.
- `corepack pnpm dlx shadcn@4.21.0 add --cwd apps/desktop button --dry-run` successfully targets the existing component and reports the proposed overwrite/dependency. Local customization instructions explain how to review and adapt that output.
- Headless Edge smoke passed: Button mouse/keyboard activation and disabled behavior; horizontal/vertical tab navigation and disabled activation prevention; dialog naming, focus containment, Escape/Close dismissal and focus return; tooltip focus/hover/Escape; 390px viewport fit; normal shell rendering. No browser errors or React ref warnings. Screenshots reviewed.
- Repeat the component checks with `corepack pnpm dev:ui` at `http://127.0.0.1:5173/?preview=ui`; detailed steps are in the primitive README.

## Artifacts

- `apps/desktop/dist/` — frontend build (ignored).
- `.cache/ENV-02-T04-primitives.png` and `.cache/ENV-02-T04-dialog.png` — local smoke screenshots (ignored).

## Checklist

- [x] Component smoke fixture and repeatable QA instructions added.
- [x] Existing tests and frontend build passed.
- [x] Generation convention and ticket status documented.
- [ ] Fresh-PC environment verification — not performed for this UI ticket.

## Related Tickets

- Depends on completed ENV-02-T03. No other ticket status changes.
