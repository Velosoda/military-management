# Application navigation (ENV-02-T08)

## Agreed layout

Home is the initial summary screen, with the inbox queue first, followed by military totals and space for ongoing work and branches. The Inbox remains a separate destination accessible from every screen through the top bar. It does not appear in the core left navigation.

The player/command summary occupies the top left. Core navigation contains Home, Strategic Map, Operations, Military, Personnel, Logistics/Procurement, and History. Global controls are ordered Help, Settings, Inbox, then Advance Day. The Inbox has an accessible unread count when supplied by its read model. Visiting a page or opening a report does not mark an item read, handled, or dismissed; those semantics belong to future inbox/gameplay requirements.

The shell keeps the global controls outside the scrolling content area. On narrow windows the core navigation becomes a horizontal strip while global controls remain accessible. Links expose the current page, page headings receive focus after navigation, and a skip link moves to content.

## Scope and structure

- `src/app/`: route definitions, location subscription, and inbox presentation contract.
- `src/components/layout/`: persistent player card, sidebar, and top bar.
- `src/pages/home/` and `src/pages/inbox/`: page-specific compositions of shared game components.
- `src/pages/shared/PlaceholderPage.tsx`: honest placeholders for the other destinations, including Settings and Help.

Fragment URLs (`#/home`, `#/inbox`, etc.) support reload and back/forward navigation without server-side routes in the desktop bundle. The location is the navigation source of truth; there is no duplicate selected-page store or new router dependency. Unknown URLs show a recovery link. Simulation Lab is registered only under `import.meta.env.DEV`; production removes its navigation entry and route, and direct `#/simulation-lab` access is unavailable.

The normal shell has no campaign: commander details, totals, and branch data are unavailable, the inbox queue is empty, and Advance Day is disabled. No sample figures are shown as real campaign state. Settings/Help are reachable placeholders; Simulation Lab has no scenario or time controls yet. Only ENV-02-T08 is delivered here.

Home and Inbox receive the same read-only `InboxView`. The unread count is supplied, not inferred from category or report priority. `?preview=navigation` supplies two clearly labeled sample reports in development for testing the shared queue and unread badge; this fixture is excluded from production.

## Future report reading experience

User feedback after navigation review: navigation is smooth and accepted. For later inbox work, prefer a full report reading experience over the current modal. An email-style inbox is a candidate: a subject/sender list on the left, with the selected report's full message and relevant links on the right. A dedicated report page is also acceptable. Confirm the final choice and reading workflow at the owning ticket's kickoff; this preference does not expand ENV-02-T08.

## Validation procedure

Run `corepack pnpm dev:ui` and open `http://127.0.0.1:5173/`. Visit every core screen, then Help, Settings, and Inbox from the top bar. Reload a deep link and use back/forward. Verify current-link markers and heading focus. Check that the top controls remain visible while page content scrolls.

Open `?preview=navigation#/home` to verify the Home queue, unread badge, and report dialogs; navigate to Inbox and confirm the same reports remain. Build with `corepack pnpm build:ui` and serve the built frontend to verify Simulation Lab is absent and its direct URL cannot open it. Component/route tests run through `corepack pnpm check`; browser navigation smoke covers development and production.
