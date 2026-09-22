## Ticket

- PERS-02-T12

## Summary

Military Organization now uses a full-width, country-named formation overview and drill-down. Top-level cards provide context; selecting a formation shows its children and complete roster without a competing sidebar.

## What I changed

- The card area fits roughly two rows before scrolling; Awaiting Assignment is the last card at every level. Formation types use readable display labels.
- Formation cards show actual type, leader, assigned/total positions and vacancies. Accent borders, chevrons and hover/focus states make navigation visible.
- Breadcrumbs return to ancestors or the country-named military overview. Selecting a child narrows the roster to direct assignments plus every descendant; other formations and unassigned people stay excluded.
- The country-named military overview shows all serving personnel; Awaiting Assignment has its own card and preserves the existing Add action.
- Search offers Open formation and Locate person actions without refetching. Locating a person selects their formation, highlights their row and focuses their name.
- Person inspection preserves selected view, search and return position. Table headings and values are left-aligned.
- Real history is not exposed by the formation read model yet. The formation summary states that limitation; no achievements or dates are invented.
- GDD/SDD and backlog reflect the final single-panel interaction.

## How to use / API examples

No new backend commands or schema. The military response now includes nullable `countryName` from the saved player country; restart Tauri after updating. `OrganizationBrowser.tsx` consumes the existing military read model and derives local navigation. `formationPersonnel(data, formationId)` in `military-service.ts` returns direct and descendant personnel without mutating campaign data; recursive inclusion/exclusion is exercised through the page tests.

Formation creation/transfers remain PERS-02-T11, richer person history PERS-01-T07, and country inspection MAP-01-T05. Officer eligibility is unchanged.

## How to test / QA

1. Run `corepack pnpm dev` on PERS-02-T12. Load your PeacefulSmallArmy save; no new save is required.
2. Open Military Organization. Expect top-level formation cards showing leaders, staffing and vacancies, an Awaiting Assignment card at every level, and the full serving roster.
3. Select a battalion: expect its full descendant roster (162 assigned enlisted in the default scenario) and immediate child cards. Drill down to narrow the roster; use breadcrumbs to return.
4. Search for a formation and choose Open, or a soldier and choose Locate. The selected person's row is highlighted and focused. Open their record and return: the view and search remain intact.
5. Select the country-named military overview, then Awaiting Assignment. Add still opens the existing assignment dialog; cancelling restores focus. Full scenario battalions may have no eligible vacancies.
6. Use Tab/Enter on cards and breadcrumbs. Resize the window: cards wrap and the roster uses the available width with horizontal scrolling where needed.

## Validation performed

- Eleven military component/service tests passed, covering search, keyboard drill-down, breadcrumbs, recursive roster narrowing, empty/error/stale responses and assignment dialogs.
- TypeScript checks passed. ESLint passed. All three browser journeys passed, including assignment/reload, person-return context and narrow layout. The browser run built the production frontend successfully. Overview screenshot inspected; formatting and diff checks passed.
- Native military read regression passed, including the saved player-country name and unchanged-save assertions.
- No manual native Tauri walkthrough or clean-environment build claimed. Browser tests use the existing transport fixture.

## Artifacts

- `apps/desktop/src/pages/military/OrganizationBrowser.tsx`
- `apps/desktop/src/pages/military/SoldierTable.tsx`
- `tests/e2e/military.spec.ts`

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T06 / PR #67 supplies the larger scenario. The scenario is merged; this PR targets main.
- PERS-02-T11, PERS-01-T07, MAP-01-T05 remain separate follow-ups.
