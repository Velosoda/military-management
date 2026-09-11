## Ticket

- ENV-02-T07 — Create reusable game component layer

## Summary

Establish shared game presentation components around the user's command-overview priorities: previous-advance inbox, ongoing work across activity types, military totals, and branch drill-down. A development-only composition demonstrates these contracts with sample data; home-screen placement remains undecided.

## What I changed

- Added DataTable, StatusBadge, ReadinessIndicator, IntelConfidence, InboxSummary, MilitarySummary, and WorkQueue under `components/game` using the approved UI stack.
- Organized game components into inbox, activity, military, and shared folders, with cross-feature contract tests kept separately. Documented how page-specific sections should be colocated as screens grow.
- Kept state local: category filtering, selected branch, and selected report. Derived displayed rows instead of duplicating campaign data in stores.
- Preserved unknown readiness, observation timestamps, explicit metric units, blocked work, and extensible activity categories.
- Added `?preview=command` with Army, Navy, Air Force, and a custom Coast Guard branch; procurement, military orders, projects, training, and maintenance; report dialogs and branch selection.
- Recorded the kickoff agreement and contracts in `docs/frontend/game_component_contracts.md`. Settings/help/advance controls remain disabled in this fixture; no gameplay or canonical navigation is implemented.

## How to test / QA

- `corepack pnpm check` passed: formatting, lint, strict type checking, and 36 tests. Twelve new component-rendering cases cover status text, unknown/invalid/zero readiness, intelligence timestamps, interval inboxes, named report actions, custom/blocked activity, empty tables, and unavailable totals.
- `corepack pnpm build:ui` passed; production JavaScript excludes the command fixture.
- Headless Edge integration smoke passed: inbox-first layout and interval, report dialog/Escape/focus return, totals, all activity categories, filtering and sorting, branch/custom-branch drill-down, missing readiness, reported timestamp, disabled future controls, narrow layout, and no browser errors. Full-page screenshot reviewed.
- Run `corepack pnpm dev:ui` and open `http://127.0.0.1:5173/?preview=command` for review. See the contracts document for detailed steps.

## Artifacts

- `apps/desktop/dist/` — frontend build (ignored).
- `.cache/ENV-02-T07-command.png` — local full-page smoke screenshot (ignored).

## Checklist

- [x] Shared components and repeatable sample composition added.
- [x] Component rendering tests, quality gate, build, and browser smoke passed.
- [x] Kickoff decisions, component contracts, and ticket completion documented.
- [ ] Fresh-PC verification — not performed for this component ticket.

## Related Tickets

- Depends on completed ENV-02-T04 and ENV-02-T06. Only ENV-02-T07 is completed here. Navigation and test-infrastructure ticket statuses remain unchanged.
