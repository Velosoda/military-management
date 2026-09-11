## Ticket

- ENV-02-T06 — Configure approved frontend utility libraries

## Summary

Install Zustand, React Hook Form, Zod, TanStack Table v9, and Recharts, with a typed development fixture proving their integration. Shared state is limited to a disposable UI density preference; synthetic table/chart data never enters Zustand.

## What I changed

- Added the five approved libraries and Recharts' React 18-compatible `react-is` peer.
- Added `?preview=utilities`: validated form submission, shared row density, numeric table sorting, and a responsive chart. The fixture's JavaScript is excluded from the production shell.
- Documented library ownership and the user-approved exception allowing Redux only inside Recharts dependencies. Direct Redux imports are rejected by ESLint; no Redux packages are direct project dependencies.
- Updated SDD §2.2, AGENTS.md, the audit, and this ticket's wording to reflect that decision. Only ENV-02-T06 is completed.

## How to test / QA

- `corepack pnpm check` passed: formatting, lint, strict type checking, and 24 tests, including two new form-validation tests.
- `corepack pnpm build:ui` passed; production JavaScript excludes the utility fixture.
- Headless Edge integration smoke passed: blank/overlong/trimmed form values, accessible field errors and focus, shared density updates, numeric sorting in both directions, three chart points and semantic stroke, narrow viewport fit, and disposable state reset on reload. No browser errors; screenshot reviewed.
- Dependency-tree inspection confirmed Redux is transitive through Recharts only. Lint probes confirmed direct Redux imports are rejected in both UI and domain code.
- To inspect manually, run `corepack pnpm dev:ui` and open `http://127.0.0.1:5173/?preview=utilities`. Detailed checks are in `docs/frontend/frontend_utilities.md`.

## Artifacts

- `apps/desktop/dist/` — frontend build (ignored).
- `.cache/ENV-02-T06-utilities.png` — local smoke screenshot (ignored).

## Checklist

- [x] Typed integration fixture and validation tests added.
- [x] Quality gate, build, and browser integration smoke passed.
- [x] Dependency ownership, approved exception, and ticket status documented.
- [ ] Fresh-PC verification — not performed for this frontend ticket.

## Related Tickets

- Depends on completed ENV-02-T04. ENV-02-T07 remains unstarted.
