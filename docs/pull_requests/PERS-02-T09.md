## Ticket

- PERS-02-T09: Implement formation templates and persistent billets.

## Summary

Formation creation now expands one shared content catalog into persistent formations,
teams and vacant personnel positions. Template revisions and existing armies remain
separate, so adding or changing content does not reorganize saved units.

## What I changed

- Added the shared [catalog](../../packages/domain/src/formation/catalog.json), strict
  TypeScript/native validation, an infantry military-type enum, and generic expansion.
- Added team echelon and schema 9, immutable formation template snapshots and billet
  records. Legacy identities, leaders, links and numeric targets survive without
  guessed templates, teams, assignments or equipment.
- Added atomic native creation, scoped snapshot/billet queries and template-aware
  hierarchy transfers. A caught creation error rolls back the entire new tree.
- New template IDs/revisions reference exact child revisions. `children` defines
  initial composition; `compatibleChildren` permits reviewed alternatives without
  spawning additional default children. Already used revisions
  cannot be changed in the same database. Different supported squad compositions need
  content changes, not new formation classes.
- Documented technical decisions and migration limits in the SDD and authoring guide.

## How to use / API examples

### TypeScript domain example

Run from a TypeScript test or developer script with this import adjusted to its location:

```ts
import { instantiateFormationTemplate } from './packages/domain/src';

let next = 0;
const tree = instantiateFormationTemplate({
  campaignId: 'campaign',
  countryId: 'country',
  templateId: 'infantry-rifle-company',
  revision: 1,
  name: 'Alpha Company',
  nextId: () => `example-${next++}`
});

console.log(tree.formations.length); // 31: company + 3 platoons + 9 squads + 18 teams
console.log(tree.billets.length); // 85 vacant positions, including direct leaders
```

The result is in-memory only. Supply persistent unique IDs from your application's
ID policy when integrating it. No personnel, weapon allocations or appointments are
created. `parseFormationCatalog` validates authored content and creation accepts a
`catalog` override; malformed references, unknown fields and runaway expansion reject.

### Native persistence example

Inside existing application/native code with an open, migrated `Database`, an existing
campaign `campaign` and country `country`:

```rust
use military_management_persistence::formation::CreateFormationTree;

let request = CreateFormationTree {
    campaign_id: "campaign".into(),
    country_id: "country".into(),
    root_id: "new-company-id".into(),
    name: "Alpha Company".into(),
    template_id: "infantry-rifle-company".into(),
    revision: 1,
};
let tree = database.create_formation_tree(&request)?;
assert_eq!(tree.formations.len(), 31);
assert_eq!(tree.billets.len(), 85);
let commander_positions = database.formation_billets("campaign", "new-company-id")?;
assert_eq!(commander_positions.len(), 1);
```

`TransactionContext::create_formation_tree` composes with other repository writes.
`create_formation_tree_from_catalog` accepts validated authored JSON within that
transaction. Root IDs must be new; collisions reject, never replace. Generated child
IDs are stable identity and must not be parsed to infer current parentage after moves.
`formation_template` reads the saved definition, not today's catalog entry.

### Adding content

Use [the worksheet](../build/formation_template_authoring.md), then author a catalog
entry or revision. Set default children and accepted alternative children separately.
Reference supported roles, equipment categories and exact child
revisions. For a revised child, provide a parent revision that accepts it. Tests
exercise rifle-team variants and prove older snapshots remain unchanged. New weapon
mechanics, military types and echelons still require deliberate supporting code.

## How to test / QA

- Run `corepack pnpm exec vitest run packages/domain/src/formation --coverage.enabled=false`.
- Run `corepack pnpm test:native` for persistence and desktop integration coverage.
- Inspect company creation, invalid catalog, rollback, incompatible transfer, custom
  composition and populated-schema migration tests in the formation test modules.
- No frontend flow was added. There is no new Tauri command or player creation screen;
  `pnpm dev` cannot manually exercise this internal API yet.

## Validation performed

- Final domain suite: 80 tests passed. Template module coverage: 100% statements,
  lines and functions; 93.97% branches.
- Full persistence suite before the final alternative-child additions: 93 unit tests,
  five CLI tests and one doctest passed, including populated legacy migration.
- Final native formation regression run: 19 tests passed, including accepted
  alternatives, revision checks, rollback, and populated migration.
- TypeScript/desktop type checking, root lint plus touched-file lint, Prettier,
  Rust formatting and diff whitespace checks passed. Local design links checked.
- Desktop `cargo check --offline --manifest-path apps/desktop/src-tauri/Cargo.toml`
  passed. The existing duplicate Cargo binary-target warning remains.
- Separately executed the displayed TypeScript company example with tsx: 31 formation
  records and 85 vacant billets. Its first sandboxed attempt hit esbuild spawn EPERM;
  the authorized retry passed. Native usage is exercised by file-backed tests.
- No manual Tauri, E2E, clean-environment build or complete frontend test suite run:
  no frontend/transport changes were introduced.

## Artifacts

- Shared catalog, domain/native APIs, schema 9 and authoring documentation.
- Native and TypeScript examples are covered by the corresponding formation tests;
  final handoff records whether the displayed example was separately executed.

## Limitations

- Legacy formations remain untemplated. Mixing legacy and template-controlled trees
  requires future explicit adoption/reorganization; no silent conversion.
- Migration is explicit; automatic upgrades of player saves remain SAVE-01-T05.
- Target personnel counts in newly templated records mean direct billets; totals
  require aggregation with descendants. Legacy target values are unchanged.
- Names are provisional numbered template labels, not the future official naming system.
- Assignment/qualification enforcement, inventory issuance, combat and UI remain
  their own tickets. The catalog records requirements; it does not execute those systems.

## Checklist

- [x] Behavior/property/migration coverage added
- [x] GDD / SDD / authoring guide updated
- [x] Final validation complete
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T08: design; PERS-02-T03: personnel assignment.
- TRAIN-01-T01 and PERS-03-T01: course and rank policy prerequisites.
- PERS-02-T07, INV-02 and COMBAT: naming, equipment and simulation integration.
