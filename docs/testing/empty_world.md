# EmptyWorld (ENV-06-T04)

`packages/scenarios/src/empty-world.ts` exports the baseline `emptyWorld` definition. It uses the ENV-06-T02 factories to build one campaign fixture with a stable seeded ID and the name EmptyWorld. Since WORLD-01-T01 this is the real validated Campaign entity, including the default 2005-01-01 date, schema/simulation versions and active status. Countries, regions, sectors, cells, people, formations, inventory, suppliers and operations are all empty arrays.

```ts
const registry = createScenarioRegistry<ScenarioFixture>();
registry.register(emptyWorld);
const session = registry.build('empty-world', 99n);
const initial = session.snapshot();
session.checkInvariants();
session.reset();
```

Import these symbols from `packages/scenarios/src/index.ts` using the appropriate relative source path. The default seed is 42; overrides support the full unsigned 64-bit range. Identical seeds reproduce the same campaign identity and complete fixture state. Reset allocates fresh state and collections. Shared fixture invariants verify identity, scope and references; no gameplay entities exist to validate yet.

For manual testing, run `corepack pnpm dev`, open **Simulation Lab**, choose **EmptyWorld**, and select **Load scenario**. Inspect the effective seed, zero entity counts and passing invariants. Reset and Check invariants remain available. A seed input change takes effect only on the next Load.

Time advancement is explicitly unavailable until the authoritative campaign clock is implemented. Both Lab advance buttons are disabled with an explanation, and programmatic advance attempts fail rather than report fictitious elapsed time. The separate Lab controls diagnostic remains available for testing seeded step execution. The fixture now includes campaign calendar metadata, but the Lab does not write a save file or advance the game clock.

Validation includes scenario construction/reset tests at seed zero, a normal seed and uint64 maximum; application-boundary checks; and a browser workflow that loads EmptyWorld, verifies invariant results, resets and checks unavailable advancement. Run `corepack pnpm check` and `corepack pnpm test:e2e`.
