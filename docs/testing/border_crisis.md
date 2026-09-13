# BorderCrisis geography fixture

WORLD-02-T05 adds a static authored map for later movement, contact and control
tests. It is available through `packages/scenarios/src/index.ts`.

```text
             West country          East country
column       0     1     2          3     4     5
row 0      [Base]-[Wood]-[Wood]----[Open]-[Open]-[Base]
              |     |     |          |     |     |
row 1      [Open]-[Wood]-[Wood]----[Open]-[Air ]-[Open]
```

Every drawn line is an explicit bidirectional connection. There are 12 cells and
16 edges, including two border crossings. Wood means forest; both bases and the
airfield occupy open terrain. Each country has one region and one sector for
this compact fixture. This is an authored test override, not a change to the
default country layout or a decision about production cells per sector.

The campaign, countries, layouts, regions, sectors and cell metadata use existing
domain constructors. `BorderCell` adds fixture-only cell identity, parent and
map-wide coordinates; it is not a persistent OperationalCell. General-purpose
placeholder factories remain available for other tests. West is player-controlled,
East is AI-controlled, balances are zero, and government references remain null.
These are fixture inputs, not government or starting-resource generation rules.

## Use from a test or application module

With imports relative to the repository root:

```ts
import {
  borderCrisis,
  borderCrisisGraph,
  createScenarioRegistry,
  type BorderCrisisState
} from './packages/scenarios/src/index';

const registry = createScenarioRegistry<BorderCrisisState>();
registry.register(borderCrisis);
const session = registry.build('border-crisis', 42n);
const snapshot = session.snapshot();
snapshot.invariants.passed; // true

const westBase = snapshot.state.cells.find((cell) => cell.name === 'Cell 0,0')!;
const eastBase = snapshot.state.cells.find((cell) => cell.name === 'Cell 5,0')!;
const route = borderCrisisGraph(snapshot.state).route(westBase.id, eastBase.id);
route?.length; // 6 cells, including both endpoints

session.reset(); // fresh identical state for this seed
```

Equivalent API calls and route results run in `border-crisis.test.ts`. The seed
controls deterministic fixture identities; it does not randomize the authored
map. Rebuild/reset produces independent objects. Derive a graph from the current
state after editing a fixture so queries cannot use stale connection data.

For a variation, wrap `borderCrisis.build` in a new scenario definition, modify
the freshly built state, and retain its invariants. Do not mutate live snapshots
in application code. Regression tests deliberately corrupt fixtures to exercise
the invariant checks. Removing one border edge leaves a detour; removing both
disconnects the countries without making the graph structurally invalid.

The invariant set checks identity, parent references, campaign scope, country
rules, layouts, terrain/infrastructure and cardinal edges. It does not simulate
movement eligibility, contact, ownership changes or terrain costs. There are no
soldiers, civilians, orders or primary-base designation records yet; base terrain
markers alone do not implement those systems.

## Validation and limitations

Run `corepack pnpm test -- packages/scenarios/src/border-crisis.test.ts` for the
scenario regression, or `corepack pnpm check` for the full gate.

`session.run(0)` inspects the fixture. Positive advancement throws an explicit
geography-only error until simulation systems exist. No SQLite data is written,
no cleanup is required, and there is no new UI or Simulation Lab registration.
Launching `corepack pnpm dev` will not display this map. GRID-01-T02 should reuse
this authored geometry when adding the persisted reference-grid integration.
