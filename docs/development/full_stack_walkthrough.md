# Full-stack walkthrough: populating a personnel table

This guide follows the implemented PERS-01-T03 Personnel screen and PERS-01-T05 shared identity/service model. The
[SDD](../build/Military_Management_Software_Design_Document.md) remains authoritative.

## The request and response

```text
Personnel page: player applies filters or changes sort/page
    |
TypeScript service: searchPersonnel(savedCampaign, query)
    |
Tauri IPC: search_personnel(request)
    |
Rust command: decode DTO, run blocking database work
    |
Native roster boundary: validate save, campaign ID and player-country scope
    |
Person repository: filter + sort full result + select 25 rows
    |
SQLite save file
    |
Person records -> JSON DTOs -> validated TypeScript people -> DataTable rows
```

Tauri connects the web interface to Rust in the same desktop app; this is not a
hosted server. SQLite is a local database file. React never runs SQL directly,
and its displayed rows are a snapshot, not the authoritative campaign state.

For the native folder structure, see [persistence source layout](../persistence/source_layout.md).

## Actual files to read, in order

| File                                                                             | Responsibility                                                       |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [GameShell](../../apps/desktop/src/app/GameShell.tsx)                            | Routes Personnel using the loaded campaign                           |
| [PersonnelPage](../../apps/desktop/src/pages/personnel/PersonnelPage.tsx)        | Requests rows, handles loading/errors, composes roster/detail        |
| [PersonnelFilters](../../apps/desktop/src/pages/personnel/PersonnelFilters.tsx)  | React Hook Form inputs become composable filters                     |
| [personnel-service](../../apps/desktop/src/pages/personnel/personnel-service.ts) | Tauri call, response validation and route serialization              |
| [personnel_commands](../../apps/desktop/src-tauri/src/personnel_commands.rs)     | Typed transport requests/responses and blocking work                 |
| [personnel](../../packages/persistence/src/saves/personnel.rs)                   | Existing-save compatibility, ownership enforcement and read snapshot |
| [person/search](../../packages/persistence/src/repositories/person/search.rs)    | Validated SQL filters and backend sorting/pagination                 |
| [person schema](../../packages/persistence/migrations/0005_person.sql)           | SQLite constraints and initial persistent columns                    |
| [DataTable](../../apps/desktop/src/components/game/shared/data-table.tsx)        | TanStack table renders rows/columns                                  |
| [PersonDetail](../../apps/desktop/src/pages/personnel/PersonDetail.tsx)          | Identity, attributes, Career and Health Report                       |

The [death-date migration](../../packages/persistence/migrations/0006_person_death.sql) adds the nullable campaign timestamp used in killed biographies.

## Identity and military service

A returned `Person` holds shared identity, attributes and health. Its
`militaryService` is either `null` or an object containing rank, serving country,
career track, training stage, entry date and optional separation reason.
`person.militaryService?.rankId` replaces the old `person.rankId`.

[Migration 7](../../packages/persistence/migrations/0007_person_service.sql) stores
these in `person` and `military_service`, joined by stable person/campaign IDs.
The repository joins them for reads; React receives one composed object. The
Personnel roster still includes only current/former service in the player's country.
Use `personStatus(person)` for its existing Status column, and `healthStatus` for
health. A retired person can separately be wounded. `serviceState(person)` returns
`none`, `current` or `former`; absence of service is not retirement.

See [PERS-01-T05 examples](../pull_requests/PERS-01-T05.md) for creation and search.

## Calling the real UI service

Inside desktop TypeScript code, using paths relative to the repository root:

```ts
import { searchPersonnel } from './apps/desktop/src/pages/personnel/personnel-service';

// saved is the selected SavedCampaign, not a newly invented campaign.
const result = await searchPersonnel(saved, {
  filters: [
    { kind: 'nameContains', value: 'Alex' },
    { kind: 'range', field: 'leadership', min: 20, max: null }
  ],
  sort: 'leadership',
  descending: true,
  page: 0
});
// result.people: up to 25 validated Person records
// result.hasMore: whether a following page exists
```

The service sends the filename, campaign identity, simulation version and query to
Rust. Rust opens only an existing compatible save and restricts results to the
player's country. It does not create personnel or alter a save while searching.
Filters combine with AND; choices within a category filter use OR. Backend sorting
happens before pagination, so sorting Leadership means the full matching roster,
not just the visible 25 people. Invalid inputs reject and the page offers recovery.

React then holds the returned rows for display:

```tsx
// Simplified excerpt; see PersonnelPage for its full lifecycle and required props.
const result = await searchPersonnel(saved, query);
setData(result);
// On render:
<DataTable
  caption="Personnel"
  rows={data.people}
  columns={columns}
  getRowId={(person) => person.id}
  emptyMessage="No matching personnel."
  remoteSort={{
    column: query.sort,
    descending: query.descending,
    // navigate writes the query to the hash route, triggering a fresh backend read.
    onChange: (sort, descending) => navigate({ ...query, sort, descending, page: 0 })
  }}
/>;
```

`columns` defines labels and cell rendering. `getRowId` uses permanent identity.
Column headings delegate sorting to the backend across the full filtered roster. Applied filters/sort/page live in the
hash route; the detail URL carries them, so Back restores the table state. Stale
responses are ignored when navigation or the selected campaign changes.

The service example is reviewed against code; bridge and component tests execute
equivalent behavior. [The standalone teaching file](examples/PersonnelTableExample.tsx.txt)
illustrates a smaller injected-service component. Its `.txt` suffix keeps it out
of compilation. It is not the production screen or an interchangeable service API;
use the real files above for current working code.

## Where game rules fit

[Person](../../packages/domain/src/person/person.ts) defines valid attributes,
status and birthdays. [Recruit generation](../../packages/domain/src/person/recruit.ts)
creates deterministic in-memory records; it does not save them or debit population.
[AdvanceTime](../../packages/application/src/advance-time.ts) coordinates a game
operation. These TypeScript domain/application modules are independent of React
and Tauri. Rust currently owns native persistence; a backend-owned simulation loop
is planned, not implemented. Not every read needs simulation: a roster query is
primarily a validated repository read.

## Tools around the stack

- React/TypeScript build screens; Tailwind, shadcn/ui and Lucide supply styling,
  controls and icons. TanStack Table renders tables; React Hook Form owns forms.
- Vite builds the frontend and supports fast development updates. pnpm workspaces
  manage JavaScript packages and root commands. Cargo builds Rust.
- rusqlite provides SQLite access behind repositories and transactions. Each
  campaign has its own save database; migrations evolve its schema.
- Vitest/React Testing Library test rules and UI behavior; fast-check supplies
  generated test inputs. Rust tests exercise native SQLite. Playwright tests
  browser and real desktop workflows. ESLint, Prettier and TypeScript check code.
- Other approved tools include Zod and Recharts. Zustand is for justified shared
  UI state, not authoritative campaign truth.

## Try it with actual saved people

1. Run `corepack pnpm dev:personnel-fixture` from the repository root. It explicitly
   creates a new **Personnel development fixture** save beside the development
   database, containing 60 player personnel and one foreign person for visibility
   checks. It never overwrites existing saves. Values are curated test data, not
   the live recruitment pipeline.
2. Run `corepack pnpm dev`, choose Load Campaign and load that fixture.
3. Open Personnel. Apply a name filter, click the Leadership heading twice for descending order, then Next
   page. Open a name or row to see Identity, Career and Health Report.
4. Back to personnel restores filters, direction and page. Browser Back works too.
5. The foreign person is absent, including direct-ID requests. A normal new campaign
   may have no people; that should show an empty state rather than invented data.

The roster is read-only. Assignment, certificates, detailed history and past wound
records remain later work. See [the ticket handoff](../pull_requests/PERS-01-T03.md)
for validation evidence and additional reviewer checks.
