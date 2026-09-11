## Ticket

- ENV-02-T08 — Add base application navigation.

## Summary

The app now opens on Home with an inbox queue and military summary placeholders. A persistent player card, core navigation, and global Help, Settings, Inbox, and Advance Day controls provide access across screens.

## What I changed

- Added fragment routes for all required screens, with reload/history support, current-page markers, heading focus, and unknown-route recovery.
- Composed Home and Inbox from the same inbox presentation data; added an accessible unread indicator and report dialogs. Development preview data demonstrates the queue without inventing campaign state.
- Organized shell components under `components/layout`, page compositions under `pages`, and route/read-model contracts under `app`.
- Restricted Simulation Lab and sample previews to development. Gameplay controls remain placeholders or disabled until their owning tickets.
- Recorded the user-approved layout in SDD §20 and `docs/frontend/application_navigation.md`. Only ENV-02-T08 is completed.

## How to test / QA

- `corepack pnpm check`: formatting, lint, strict TypeScript, and all 40 tests passed.
- `corepack pnpm build:ui`: production frontend build passed.
- Headless Edge navigation E2E passed against isolated Vite development and production servers: every route, reload, back/forward, recovery, heading focus/current links, shared Home/Inbox reports, unread badge, report dialog dismissal/focus return, and persistent controls without page overflow at 390px width.
- Production E2E confirmed Simulation Lab is absent and direct access shows the recovery page, including with `?preview=navigation`. Built JavaScript contains neither its route nor sample queue strings.
- For manual review, run `corepack pnpm dev:ui`. Open `/` for the normal empty campaign shell or `/?preview=navigation#/home` for the sample queue. Navigate to Inbox and open a report.

## Artifacts

- Production frontend: `apps/desktop/dist/` (generated, ignored).
- Local browser evidence: `.cache/ENV-02-T08-smoke.mjs` and `.cache/ENV-02-T08-home.png` (ignored). Reproducible manual steps are in `docs/frontend/application_navigation.md`; the shared Playwright harness remains ENV-04-T04.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Build verified on clean environment — verified in the existing Windows checkout; fresh-machine provisioning is outside this ticket.

## Related Tickets

- Dependency: ENV-02-T04.
- Tauri HMR, packaged offline startup, and Simulation Lab behavior remain ENV-02-T09, ENV-02-T10, and ENV-06-T03 respectively.
