# WORLD-02-T04 - Cardinal geography connections and deterministic routes

## Ticket

- WORLD-02-T04

## Summary

Geography graphs now validate explicit up/down/left/right connections and find deterministic minimum-hop routes. Diagonal destinations require connected intermediate nodes; touching corners never permits direct movement.

## What I changed

- Organized domain code into campaign, country, and geography feature folders, with colocated tests. Geography separates hierarchy, cell metadata, and connections; existing root exports remain available. Updated direct imports and documentation paths.
- Added immutable, campaign-scoped graphs for either cells or sectors, with bidirectional cardinal edges and stable-ID neighbor/path ordering.
- Reject duplicate IDs/positions, invalid coordinates, mixed campaign/level nodes, absent endpoints, self-links, reversed duplicates, distant links and diagonals.
- Return all intermediate nodes in a route, null for disconnected valid nodes, and errors for unknown nodes. No implicit edges are created from grid proximity.
- Added behavior-focused tests for blocked corners, alternative routes, detached immutable input, boundary connections, graph-order independence and minimum-hop properties across rectangular grids.
- Updated GDD/SDD and backlog for cardinal routing. As explicitly approved, this PR also carries the previously unmerged two-country MVP generation plan: Epic 17, supporting relationship/ceasefire tickets and generated-world MVP exit criteria. These are documentation-only follow-ups; this ticket does not implement generation or diplomacy.

- Made full-world save/load preservation explicit in GDD/SDD and added later connection persistence, civilian presence and populated-world continuation tests to their owning stories. Existing military-location and movement tickets retain their responsibilities; no civilian representation or gameplay policy is invented here.

## How to use / API examples

From a domain test or application module (import relative to repository root):

```ts
import { createGeographyConnections } from './packages/domain/src/geography/connections';

const graph = createGeographyConnections({
  campaignId: 'campaign',
  level: 'cell',
  nodes: [
    { id: 'start', campaignId: 'campaign', level: 'cell', column: 1, row: 1 },
    { id: 'left', campaignId: 'campaign', level: 'cell', column: 0, row: 1 },
    { id: 'target', campaignId: 'campaign', level: 'cell', column: 0, row: 0 }
  ],
  connections: [
    { from: 'start', to: 'left' },
    { from: 'left', to: 'target' }
  ]
});
graph.route('start', 'target'); // ['start', 'left', 'target']
graph.neighbors('left'); // ['start', 'target']
```

A direct start-to-target edge is rejected as diagonal. Removing either connection makes this route null. Connections work in reverse as well. Equal endpoints return a one-node path; unknown IDs throw. Examples were reviewed against the implementation and equivalent routes run in tests.

Node coordinates must share one graph-wide frame. Parent-local sector coordinates must be translated by the caller before constructing a cross-region/country graph; a sector graph does not automatically open any cell-level border. This ticket does not define cells-per-sector scaling or country placement.

The graph is an in-memory topology model, not an OperationalCell persistence API. It writes no save data and needs no database cleanup. Terrain/capability eligibility and weighted costs belong to later GRID work; the current query minimizes hop count only. There is no Tauri command or frontend route planner yet.

## How to test / QA

1. Run `corepack pnpm test -- packages/domain/src/geography/connections.test.ts` from repository root for the focused behavior/property tests.
2. Run `corepack pnpm check` for the full quality gate.
3. No new UI needs manual testing. `corepack pnpm dev` remains the existing campaign shell; the map and live movement remain later work.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, all 162 Vitest tests, 60 native tests and one doctest.
- After the feature-folder reorganization, formatting, lint and TypeScript passed again. The sandbox blocked Vitest from spawning esbuild; rerunning the test commands outside the sandbox passed all 162 Vitest tests, 60 native tests and one doctest.
- Domain statement and branch coverage: 100%.
- Backlog check: 272 unique ticket rows with consistent columns and valid new generation dependency references; `git diff --check` passed.
- No frontend behavior changed; browser/desktop E2E and a clean-machine build were not run.

## Artifacts

- Generated coverage report: `coverage/index.html` (ignored).
- No new UI or release artifact.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-02-T02: fixed hierarchy/grid positions
- WORLD-02-T03: cell terrain/infrastructure metadata
- WORLD-02-T05: next authored geography scenario
- GRID-01-T01 / GRID-01-T04: later cell persistence and movement-cost integration
- GEN-01: planned generated playable two-country worlds
