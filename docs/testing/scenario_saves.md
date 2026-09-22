# Generating a loadable scenario

From the repository root:

```powershell
corepack pnpm scenario:generate peaceful-small-army --seed 42
```

The command creates a new ordinary save in the configured development database's
`saves/` directory and prints its filename. Restart `corepack pnpm dev` after native
changes, choose **Load Campaign**, and load the newest **PeacefulSmallArmy** entry.
It does not change New Campaign's interim starter roster or overwrite other saves.

The default scenario has two countries. Each has three infantry battalion trees,
600 enlisted graduates, 40 officers and nine recruits: 649 people per country.
Current templates and rank rules place 486 enlisted soldiers and nine recruits,
leaving 114 enlisted and 40 officers awaiting assignment. Leadership positions stay
vacant pending PERS-03. Graduates have real stored Basic Training certificates;
recruits retain low generated attributes and no certificate. Initial placements
write ordinary dated assignment history.

Military Organization currently shows only the player country. The country overview
on Map, expanded person records, and checkbox formation transfers are planned in
MAP-01-T05, PERS-01-T07 and PERS-02-T11. Enemy armies are persisted now, but those UI
features are not part of this command.

## Country configuration

Write a JSON file, for example `dev-data/army-config.json`:

```json
{
  "countries": [
    {
      "id": "blue",
      "name": "Blue Republic",
      "controller": "player",
      "battalions": 3,
      "enlisted": 600,
      "officers": 40,
      "recruits": 9,
      "procurementBalanceMinor": "0"
    },
    {
      "id": "red",
      "name": "Red Republic",
      "controller": "ai",
      "battalions": 2,
      "enlisted": 400,
      "officers": 20,
      "recruits": 9,
      "procurementBalanceMinor": "-10000"
    }
  ]
}
```

```powershell
corepack pnpm scenario:generate peaceful-small-army --seed 42 --config dev-data/army-config.json
```

Counts may be asymmetric. IDs must be unique lowercase identifiers; exactly one
country is player-controlled. This developer exporter permits 1–8 countries, up to
10 battalions and 2,000 people of each category per country, and 5,000 people total.
These are tooling bounds, not promised gameplay scalability. Money is canonical
signed decimal text in minor units. Zero battalions is valid and leaves operational
personnel unassigned; training squads are created as needed, with nine positions
each. Invalid configuration or unknown fields are rejected.

## Developer API and persistence

Inside TypeScript tooling or a test:

```ts
import {
  createScenarioRegistry,
  peacefulSmallArmy,
  exportArmyPlan,
  type PeacefulArmy
} from '../../packages/scenarios/src/index';

const registry = createScenarioRegistry<PeacefulArmy>();
registry.register(peacefulSmallArmy());
const snapshot = registry.build('peaceful-small-army', 42n).snapshot();
if (!snapshot.invariants.passed) throw new Error('Invalid starting army');
const plan = exportArmyPlan(snapshot.state);
// A JSON-compatible native export plan; building it alone does not create a file.
```

The import above is relative to a file under `tests/integration`. The scenario unit
tests exercise the registry and export functions. The root command passes this plan
through stdin to `mm-scenario`; React never sees SQLite or a privileged import API.

For a native caller, deserialize the JSON as
`military_management_persistence::scenario::ScenarioPlan` and call:

```rust
let saved = military_management_persistence::scenario::create(
    directory, "campaign-example.sqlite", "unique-export-id", &plan,
)?;
```

`directory` is `&Path`. The call creates only a new safe filename, validates the plan,
and commits campaign/countries/geography/personnel/certificates/formations/history
and origin together. Invalid person data encountered after earlier inserts rolls
everything back and removes the incomplete file. Existing filenames are rejected.
The native tests execute this API, duplicate-file refusal and failure cleanup.
`db.scenario_origin(&saved.id)` reads its seed/version/configuration/capabilities.

The same seed, definition version and configuration reproduce starting content and
entity IDs. Each export receives its own campaign ID and filename. Loading restores
stored state; it never reruns generation or replaces player changes.

## Current limits

This is a personnel/formation test campaign. It has fixed two-by-two regions and
three-by-three sectors per region, but no operational cells or formation positions.
Governments, diplomacy, equipment, supplies, operations, combat and AI actions are
explicitly unpopulated. Peaceful means no authored active orders or fighting.
The existing game clock can advance, but this is not a complete combat scenario.

Schema 12 stores scenario origin. Existing schema-11 saves are not automatically
upgraded by Load Campaign; the player-facing upgrade workflow remains SAVE-01-T05.
Generate a fresh save for this branch's manual testing. Do not reset old saves.
