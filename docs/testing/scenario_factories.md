# Scenario factories

## Planned scenario save generation

The agreed developer workflow is a scenario definition under `packages/scenarios/src`
that assembles its required initial world through reusable builders and production
creation APIs. A larger definition can occupy a directory such as
`packages/scenarios/src/peaceful-small-army/`. Keep shared factories outside individual
scenario definitions so tests and other scenarios can reuse them.

Proposed command (not available yet):

```powershell
corepack pnpm scenario:generate peaceful-small-army --seed 12345
```

PERS-02-T06 owns the first command/save integration. It should validate the scenario,
write a new independent save using the current schema, and print its name and path.
Then launch Tauri and select the save through Load Campaign. Failed generation must
not publish a partial save; repeat runs must not replace previous saves.

Promote useful test setup helpers into shared builders, not test suites into runtime
dependencies. Use production formation/personnel/assignment APIs and invariants.
Test-only mock certificates are not a substitute for persisted qualification evidence
in a loadable operational army. TRAIN must supply that evidence first. Keep focused
unit fixtures small; not every test needs a complete world. Scenario definitions grow
with supported features; full-loop readiness remains SCEN-01's capability contract.

## Existing in-memory factories

ENV-06-T02 provides FactoryBot-style fixture construction through `createScenarioFactories(seed)` in `packages/scenarios/src/index.ts`. Since WORLD-01-T01 the campaign factory creates the real validated, immutable Campaign entity, defaulting to schema version 2, simulation label `fixture-v1`, the agreed 2005-01-01 date and active status. Other families remain **in-memory placeholder types**. None of these builders write SQLite records.

```ts
const factory = createScenarioFactories(42n);
const campaign = factory.campaign({ name: 'Forest encounter' });
const country = factory.country(campaign.id);
const region = factory.region(country);
const sector = factory.sector(region);
const cell = factory.cell(sector, { name: 'Forest' });
const person = factory.person(campaign.id, { name: 'Alex' });
const formation = factory.formation(cell, { personIds: [person.id] });
const inventory = factory.inventory(campaign.id, 'test-rifle', {
  quantityAvailable: 12
});
const supplier = factory.supplier(campaign.id);
const operation = factory.operation(campaign.id, {
  formationIds: [formation.id]
});
```

Parents are explicit: building a formation does not silently create a country or personnel. Collect the returned objects into a `ScenarioFixture`, with arrays for countries, regions, sectors, cells, people, formations, inventory, suppliers and operations. The executable example is `packages/scenarios/src/factories.test.ts`.

Each factory has defaults and a typed, shallow override object. Relationship arrays are copied; calls produce fresh objects. IDs use the seed, entity kind and scope-local sequence. A fresh factory scope with the same seed and call order reproduces the same IDs. Keep one factory scope per build; combining independently restarted scopes can duplicate IDs. IDs are fixture identities, not a production ID-generation policy. Use explicit ID overrides when a fixture needs an identity independent of construction order.

Supply `fixtureInvariants` to a scenario definition or the shared invariant registry. Checks cover nonblank identities/names, unique IDs, campaign ownership, geography/formation/operation references, duplicate references, unsigned 64-bit campaign seed and non-negative integer inventory quantities. Overrides intentionally permit invalid fixtures for negative tests; run invariants before treating a composed fixture as valid. The item-model ID is an external catalog reference and is only checked for a nonblank value until catalog entities exist.

Create the factories inside the scenario's `build` callback using the effective `seed`, so seed overrides and reset work correctly. No ambient randomness, clock, global counter or database is used. Randomized future builders must use the explicit scenario RNG. Traits, bulk creation and persistence should be added when a feature needs them.

These placeholders omit unimplemented gameplay fields such as age, rank, readiness, terrain costs, side ownership, mission queues and procurement rules. They cannot prove those future domain invariants. Production entities should replace the relevant placeholders in their owning tickets; keep fixtures behind application/repository boundaries when persistence is introduced. No migrations, game rules, baseline EmptyWorld registration or Simulation Lab controls are added here.

Run `pnpm test -- packages/scenarios/src/factories.test.ts` for the builder, invariant and scenario lifecycle tests, or `pnpm check` for the full quality gate.
