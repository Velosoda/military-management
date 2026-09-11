# Frontend utility foundation (ENV-02-T06)

The desktop package owns these dependencies. Domain, simulation, and persistence code do not import them.

| Dependency        | Role and ownership                                                                                                                                | Removal impact                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Zustand 5         | Shared UI interaction preferences only. Subscribe to individual fields; keep state local to React when sharing is unnecessary.                    | Replace UI preference stores and subscriptions. |
| React Hook Form 7 | Transient form values, submission, and field errors.                                                                                              | Replace form registration and submission logic. |
| Zod 4             | Typed boundary validation. Infer TypeScript types from schemas and use parsed output.                                                             | Replace schema validation and inferred types.   |
| TanStack Table 9  | Headless table models and presentation interaction state. Use v9 `tableFeatures`, `useTable`, and `table.FlexRender`; opt into required features. | Replace table models and interaction APIs.      |
| Recharts 3        | Supporting charts over read-only presentation data, with semantic colors and an accessible textual equivalent.                                    | Replace chart rendering.                        |
| react-is 18.3.1   | Recharts peer dependency, aligned with the desktop React version.                                                                                 | Review with any React/Recharts upgrade.         |

## State boundaries

Authoritative campaign data stays in the domain/application/persistence stack. Zustand must not own campaign records, turns, inventories, or simulation results. Store only justified UI state such as density, selections, and open panels. Form values belong to React Hook Form; table sorting belongs to TanStack Table. Do not mirror those states into another store without a concrete requirement.

The typed fixture in `apps/desktop/src/dev/UtilityPreview.tsx` integrates all five libraries. A separate control and table share one disposable density preference through Zustand. A form validates and normalizes a label with Zod and reports field errors through React Hook Form. TanStack Table sorts static synthetic rows, and Recharts displays the same values. No campaign state, persistence, or new product screens are introduced. `?preview=utilities` is development-only and its JavaScript is excluded from the production shell.

## Redux dependency decision — 2026-09-06

The user approved Redux as an internal Recharts dependency, while explicitly rejecting its use as a direct project dependency. Recharts 3 requires `@reduxjs/toolkit` and `react-redux`; the older Recharts 2 line is deprecated. Keep Recharts 3 and allow that transitive implementation detail. Do not add Redux packages to project manifests, import them in application source, create Redux stores, or wrap the application in a Redux provider. ESLint rejects direct Redux imports. Review the dependency tree with `corepack pnpm --filter @military-management/desktop why redux react-redux @reduxjs/toolkit` when updating Recharts.

This is a narrow clarification of SDD §2.2 and the ENV-02-T06 wording, not approval to use Redux for application state.

## Verification

Run `corepack pnpm dev:ui` and open `http://127.0.0.1:5173/?preview=utilities`.

1. Submit a blank or whitespace-only label: a field error appears and the input receives focus. Submit `  Alpha  `: the accepted label is `Alpha`. More than 40 characters is rejected.
2. Toggle Compact rows: the control's pressed state, table caption, and row padding update together.
3. Activate Value in the table header: numeric ascending/descending sorting changes the rows and `aria-sort`.
4. Verify the chart shows the three synthetic values using the semantic line color. Resize the viewport and check the chart still fits.
5. Reload: the disposable UI preference resets. The normal shell remains available without a preview query.

Run `corepack pnpm check` and `corepack pnpm build:ui`. The form boundary has automated validation tests; the fixture supports browser integration smoke without adding the later React Testing Library or Playwright infrastructure tickets.

References: [TanStack Table v9 quick start](https://tanstack.com/table/latest/docs/framework/react/quick-start), [Zod basics](https://zod.dev/basics), [Recharts LineChart](https://recharts.github.io/en-US/api/LineChart/).
