# React engineering standards

These are project conventions informed by Kent C. Dodds' published guidance, adapted to our approved stack. They are not a claim that Kent prescribes this repository's architecture. The GDD, SDD, and active ticket remain authoritative.

## State ownership and placement

Start with local component state. Lift it only to the nearest owner that actually needs to share it. Prefer composition and explicit props before adding a provider or store. Keep related components, hooks, schemas, and tests close to their feature. A shared directory is for demonstrated reuse, not every new function. See [State Colocation](https://kentcdodds.com/blog/state-colocation-will-make-your-react-app-faster).

Compute values from existing props/state rather than maintaining synchronized copies. Keep one owner for each piece of information. For example, derive selected-row counts from selection and available rows rather than updating a second counter in an effect. See [Don't Sync State. Derive It!](https://kentcdodds.com/blog/dont-sync-state-derive-it).

In this project, campaign truth belongs to domain/application/persistence. React consumes presentation data and issues application commands. Zustand is only for justified shared UI interaction state. Form state belongs to React Hook Form; table interaction state belongs to TanStack Table. Do not duplicate these into another store. The existing Recharts-only internal Redux exception does not authorize application Redux use.

## Components and abstractions

Prefer focused function components with explicit, typed props. Split a component when it has distinct responsibilities or becomes hard to understand, not at an arbitrary line count. Use composition rather than a growing collection of mode flags. Extract a custom hook when related behavior has a coherent reusable purpose; do not move every hook into a separate file by default.

Follow AHA: allow small duplication while learning actual use cases, then extract a stable common responsibility. Do not build a universal game table, form engine, or speculative component API before its consumers are understood. Existing `components/ui` primitives should be reused; `components/game` abstractions should grow from the scoped game requirements. See [AHA Programming](https://kentcdodds.com/blog/aha-programming).

## Directory organization

Organize by feature ownership, then by page section when that feature grows. `components/ui/` holds shadcn/Base UI primitives. `components/game/shared/` holds game presentation used across features; `components/game/inbox/`, `activity/`, and `military/` hold their respective feature components. Pages compose those pieces. Keep a page-only section beside its page when real page modules are introduced; promote it to a shared location only when another consumer needs it. A feature folder can gain subsection folders when there are enough related components to justify them, rather than creating empty hierarchies in advance.

Colocate focused tests with their component or feature. Cross-feature composition/contract tests may live in `components/game/__tests__/`. Use direct imports so ownership remains visible; avoid blanket barrel exports and miscellaneous `common` or `helpers` dumping grounds.

## Rendering, effects, and performance

Keep rendering pure. Put actions triggered by the user in event handlers. Use effects for synchronization with external systems, including cleanup for subscriptions and protection against stale asynchronous results. Do not use effects to derive values or orchestrate chains of local state updates. Respect hook dependency semantics rather than suppressing warnings to force a lifecycle pattern. These are project implementation rules supporting the state-ownership principles above.

Use `useMemo`, `useCallback`, and `React.memo` when measurement identifies a worthwhile optimization or a library contract requires stable identity. Record that reason near a non-obvious optimization. Do not blanket-memoize components or callbacks. See [When to useMemo and useCallback](https://kentcdodds.com/blog/usememo-and-usecallback).

## Accessibility and testing

Build semantic, keyboard-operable interfaces with visible labels, meaningful focus behavior, and understandable errors. Use our Base UI primitives, semantic tokens, and Lucide convention. Plan loading, empty, error, and disabled states where the feature needs them.

Test observable behavior rather than hook calls, private state, component structure, or CSS class strings. Favor integration tests for user workflows, focused unit tests for domain rules and boundary validation, and a small set of critical end-to-end journeys. Mock external boundaries when needed, not React itself or every child component. See [How to know what to test](https://kentcdodds.com/blog/how-to-know-what-to-test).

For React Testing Library, prefer `screen` queries by role and accessible name, user-event interactions, `findBy*` for asynchronous appearance, and `queryBy*` for absence. Keep side effects outside retrying assertions. Avoid snapshots as the primary proof of behavior. Use the current APIs of the installed versions; Kent's older examples explain principles, not a mandate to copy historical APIs. See [Common mistakes with React Testing Library](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library).

## Applying the standards

Apply these conventions to new work and code touched by the active ticket. Existing development previews demonstrate dependencies; they do not mandate production state placement or component boundaries. For example, the utility fixture uses Zustand to demonstrate integration, but a real density control shared only by a parent and its table should usually start with local lifted state.

Review each React change for understandable responsibilities, minimal state, justified abstractions, accessible behavior, and tests that protect the user's outcome. Introduce missing test/lint tooling in its owning ticket, or explicitly adjust scope with the user if the current feature cannot be validated without it. Do not mark those tooling tickets complete based on manual smoke checks.
