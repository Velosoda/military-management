# Scenario framework

ENV-06-T01 implements the typed scenario contract in `packages/scenarios/src/index.ts`, following SDD §25.1. It uses the shared seeded RNG and invariant registry without UI, Tauri, SQLite or new dependencies.

A `ScenarioDefinition<State>` supplies stable ID, name, description, tags, unsigned 64-bit default seed, a fresh-state builder, a single-step callback, nonempty invariants and an optional `stopWhen` predicate. Fixture data can live inside the builder. Registries share a state type; future campaign scenarios can use their common campaign state.

```ts
const scenarios = createScenarioRegistry<CampaignState>();
scenarios.register(definition);
const metadata = scenarios.list();
const session = scenarios.build(definition.id, 42n);
const result = session.run(100);
session.reset();
```

This is an API sketch; campaign types/builders arrive in later tickets. Run the executable framework fixtures from the repository root with `pnpm test -- packages/scenarios/src/scenario.test.ts`.

`build` immediately builds and checks initial state. `run(maxSteps)` advances an existing session by at most the supplied non-negative integer budget. Results include scenario ID, effective seed, cumulative steps, state, invariant report and stop reason. Failed invariants take priority over the optional condition, which takes priority over the step limit. Checks and conditions run before any advancement and after every step, including the final allowed step. A zero budget only inspects current state. A step has no prescribed game-time duration.

Reset rebuilds fresh state and recreates the RNG from the same effective seed and `['scenario', scenarioId]` context. Builder and steps share that stream; identical definitions, seed and inputs reproduce results, including across split runs. Independent sessions have independent streams. `checkInvariants()` reruns checks on the current state without advancing or drawing randomness (ENV-06-T03). Definition callbacks must use the supplied RNG, avoid ambient time/randomness and external mutable inputs, and return owned state. Snapshots are readonly views, not deep clones; callers must not mutate them, and steps should return new state to preserve earlier snapshots.

Builder/step/condition exceptions propagate to the caller. After a step or condition exception, the session refuses to advance until reset succeeds, since random draws may already have been consumed. Invariant exceptions instead become failed reports through the shared invariant framework. There is no automatic persistence rollback.

This synchronous in-memory harness establishes the contract only. [Placeholder factories](scenario_factories.md) provide composable fixture data (ENV-06-T02). Persistence fixtures retain their existing native repository test harness (ENV-04-T03); production entities, persistence adapters, Simulation Lab controls and EmptyWorld belong to later tickets. Those integrations must respect application/repository boundaries and resource cleanup. No player campaign is loaded, saved or reset by this framework.

For a working export into a loadable SQLite campaign, see [scenario save generation](scenario_saves.md). PeacefulSmallArmy uses this registry and shared domain builders, then a native persistence adapter. The generic in-memory framework itself still does not write saves.
