**MILITARY MANAGEMENT**

**SOFTWARE DESIGN DOCUMENT**

Version 0.3 — MVP1 Architecture / Operational Grid Revision

*Offline Desktop Military Management Simulation*

Companion source: Game Design Document v0.2

**Revision 0.3:** Retains the v0.2 engineering foundation and adds the locked small operational grid, cell-level formation location, route-aware movement Orders, proximity-based engagements, simplified Operation workspace, and MVP1 friendly-fire support boundary.

# 0. Purpose, Audience, and Authority

This SDD translates the GDD into an implementable MVP1 architecture. It is written as a development handoff for engineering, QA, technical design, and production. Where the GDD defines player-facing behavior, the GDD is authoritative. This document defines system boundaries, data ownership, state transitions, persistence, simulation sequencing, test strategy, and implementation constraints.

- Primary audience: gameplay/backend engineers, frontend engineers, QA/SDET, technical designer, producer/technical lead.

- MVP1 is a vertical slice proving the persistent institution → directive → operation → daily simulation → disruption → adaptation → consequence loop.

- Do not silently expand MVP1 to implement future-company economics, full diplomacy, detailed air/naval warfare, or a global economy.

- Unresolved numerical coefficients are prototype tuning parameters, not architectural gaps.

# 1. MVP1 Product Scope

MVP1 contains one small fictional conflict between a player nation and an enemy nation. It must prove that persistent people, formations, equipment, procurement, logistics, operations, combat, reporting, history, and a simple enemy controller can interact coherently over daily turns.

| **Included**     | **MVP1 Requirement**                                                                                                      |
|------------------|---------------------------------------------------------------------------------------------------------------------------|
| Desktop delivery | Native-feeling Windows desktop game window; no external browser and no hosted service required.                           |
| World            | 2 countries; approximately 3–5 strategically useful regions; each relevant Sector may contain a small operational grid.   |
| Time             | Unlimited Command Phase; Advance Day simulates the next 24 hours.                                                         |
| Personnel        | Hundreds to low-thousands of persistent service members.                                                                  |
| Hierarchy        | Squad → Platoon → Company → Battalion; optional Brigade/Task Force container if operations require it.                    |
| Government       | One leader; one active measurable Directive at a time.                                                                    |
| Operations       | Persistent objective/workspace with current simple Orders, optional routes, commander, decision points, reports/history.  |
| Combat           | Adjacent localized squad contacts and same-cell serious engagements using actual subordinate squads/personnel.            |
| Logistics        | Depots/bases, local unit inventory, shipment/transit, consumption, resupply.                                              |
| Procurement      | Persistent suppliers with HQ regions, stock, fixed price, production rate, max stock, FIFO Work Orders, partial shipment. |
| Information      | Truth/knowledge/presentation separation; MVP1 may initially mirror truth into perfect knowledge.                          |
| History          | Meaningful events, casualty attribution, persistent personnel records, In Memoriam.                                       |
| AI               | Simple enemy controller using same Orders/resources/rules.                                                                |
| Testing          | Automated layered tests plus reusable Scenario Library and interactive Simulation Lab.                                    |

## Explicitly Deferred

Dynamic company finances/R&D/factory investment, market supply-demand pricing, detailed diplomacy, elections, complex peace negotiation, naval warfare, sophisticated air warfare, full fog-of-war degradation, multiplayer, cloud backend, modding framework, and a full civilian economy.

# 2. Recommended Technology Baseline

The following stack is the approved MVP1 baseline. Overlapping framework/library substitutions require an explicit architecture decision and SDD update; coding agents must not drift the stack opportunistically.

| **Concern**              | **Approved baseline**                      | **Role / constraint**                                                                                 |
|--------------------------|--------------------------------------------|-------------------------------------------------------------------------------------------------------|
| Desktop shell            | Tauri                                      | Canonical desktop runtime and manual development environment.                                         |
| Frontend                 | React + TypeScript + Vite                  | Data-heavy UI rendered inside the Tauri WebView; Vite provides HMR in development.                    |
| Styling                  | Tailwind CSS v4                            | Utility layer driven by semantic design tokens, not arbitrary per-screen colors.                      |
| UI components            | shadcn/ui using Base UI primitives         | Open-code component source lives in-repo and may be customized.                                       |
| Icons                    | Lucide React                               | Default icon family.                                                                                  |
| Shared UI state          | Zustand                                    | Use only for justified cross-screen/UI interaction state; do not mirror authoritative campaign state. |
| Forms / validation       | React Hook Form + Zod                      | Form state and typed validation.                                                                      |
| Data grids               | TanStack Table v9                          | Headless foundation for personnel, logistics, procurement, history, and other dense tables.           |
| Strategic map            | React + SVG                                | MVP fictional map; do not introduce GIS/map frameworks until requirements justify them.               |
| Charts                   | Recharts                                   | Supporting trend and summary charts; not authoritative state.                                         |
| Simulation/domain        | TypeScript                                 | Domain and simulation remain framework-agnostic. Profile before introducing Rust.                     |
| Persistence              | SQLite                                     | Local relational campaign state with migrations and transactions.                                     |
| DB access                | Typed repository/data-access layer         | React components must not query or mutate SQLite directly.                                            |
| Unit/integration tests   | Vitest + React Testing Library             | Fast domain, application, component, and SQLite-backed testing.                                       |
| E2E tests                | Playwright                                 | Automates representative player workflows and captures traces/screenshots on failure.                 |
| Property/invariant tests | fast-check                                 | Property-based validation for invariants and state-machine behavior where valuable.                   |
| Package manager          | pnpm                                       | Workspace/monorepo package management and stable root commands.                                       |
| Code quality             | ESLint + Prettier + TypeScript strict mode | Required local/CI quality gates.                                                                      |

## 2.1 Frontend Design-System Rules

The intended presentation is military staff software + operations map + intelligence briefing + Football Manager information density. Avoid both a generic SaaS dashboard and a shooter HUD.

Use semantic tokens such as `--background`, `--panel`, `--panel-raised`, `--border`, `--text`, `--muted`, `--danger`, `--warning`, `--success`, `--intel-unknown`, and `--intel-confirmed`. Do not scatter arbitrary Tailwind palette classes across product screens when a semantic token should exist.

Low-level primitives belong under `components/ui/`. Reusable game-specific presentation belongs under `components/game/` (for example DataTable, StatBar, ReadinessIndicator, UnitBadge, IntelConfidence, FormationTree, OrderStatus, OperationTimeline, ReportCard, and SectorSummary). Product screens compose those layers instead of inventing new one-off UI patterns.

## 2.2 Frontend State Rule

Authoritative campaign state remains in the application/domain/persistence stack. Zustand is reserved for UI/application interaction state such as selected entities, sidebar state, open panels, table preferences, and Simulation Lab controls. Do not copy the campaign database into a frontend store. Redux is not approved for application state or direct imports/dependencies. Recharts may use Redux internally as a transitive dependency (ENV-02-T06 user decision, 2026-09-06); application code must not use it directly.

## 2.3 Dependency Governance

Do not introduce a new framework or library that overlaps an approved dependency without an explicit architecture decision. A new dependency must solve a concrete requirement not reasonably served by the approved stack and must document its role, ownership, and removal risk.

## Desktop Packaging Constraint

The application is a desktop game that uses web rendering technology internally. Production launch must open a dedicated game window from the executable/Steam client. No localhost-hosted website, external browser, account, or always-on network service is required for core play.

# 3. Architectural Principles

- Authoritative state is distinct from derived state.

- Simulation truth is distinct from actor/player knowledge, which is distinct from UI presentation.

- Domain rules live outside React components.

- Randomness is explicit and seedable; simulation code must not call uncontrolled global randomness.

- All important mutations occur through domain/application services with invariant checks.

- SQLite is persistence, not the combat inner loop. Load working state, simulate in memory, commit resulting mutations/events transactionally.

- Human and AI controllers issue the same domain commands wherever practical.

- Meaningful state changes create causal events/history; atomic activity such as individual bullets does not.

- IDs are stable and persistent across the lifetime of a campaign.

- Derived summaries may be cached for performance, but cache invalidation must never make them authoritative.

- Development tooling and scenario fixtures are production-quality engineering infrastructure, not disposable debug hacks.

# 4. High-Level Component Architecture

> Tauri Desktop Shell  
> └── React / TypeScript Presentation  
> ├── Inbox / Reports  
> ├── Strategic Map  
> ├── Operations  
> ├── Military / Personnel  
> ├── Logistics / Procurement  
> ├── History / In Memoriam  
> └── DEV: Simulation Lab  
> │  
> ▼  
> Application / Command Layer  
> ├── Player Commands  
> ├── Query / Read Models  
> ├── AdvanceDay Orchestrator  
> └── Scenario Loader  
> │  
> ▼  
> Domain / Simulation Layer  
> ├── World & Control  
> ├── Personnel & Formations  
> ├── Training  
> ├── Companies & Procurement  
> ├── Inventory & Logistics  
> ├── Orders / Projects / Operations  
> ├── Detection & Combat  
> ├── Commanders / Reporting  
> ├── Knowledge  
> ├── Enemy Controller  
> └── Events / History  
> │  
> ▼  
> Persistence Layer  
> ├── SQLite repositories  
> ├── Transactions  
> ├── Migrations  
> └── Save metadata/versioning

React may request commands and read models; it must not directly implement simulation rules or mutate database rows as gameplay behavior.

# 5. Domain Model and Ownership

| **Aggregate / Entity** | **Authoritative Responsibilities**                                                                                  |
|------------------------|---------------------------------------------------------------------------------------------------------------------|
| Campaign               | Seed, current date/day, schema/game version, countries, active wars, global metadata.                               |
| Country                | Government, military ownership, procurement funds, relations/threat fields needed by MVP1.                          |
| Region                 | Political owner, sectors/targets, connections, supplier HQ presence.                                                |
| Sector                 | Owns a small operational grid plus sector-level metadata/connections; control remains derived.                      |
| OperationalCell        | Stable cell identity/coordinate, terrain/features, targets/infrastructure references, defensive preparation.        |
| Person                 | Identity, career, status, skills/tendencies, health, experience, history references.                                |
| Formation              | Type, hierarchy, leader/members, Sector + OperationalCell location where maneuver-relevant, readiness, inventory.   |
| Company                | Identity, HQ region, product lines; future financial fields reserved but not simulated in MVP1.                     |
| ProductLine            | Item type, unit price, on-hand, max stock, production quantity/interval, production progress.                       |
| WorkOrder              | Customer, product line, original quantity, remaining, ready/reserved, queue sequence, destination/shipment history. |
| Inventory              | Owner/location, item quantities/condition/compatibility.                                                            |
| Shipment               | Source, destination, cargo, departure, ETA/progress, status, commercial/military type.                              |
| Directive              | Government objective, reason, urgency, completion predicate/status.                                                 |
| Operation              | Objective, commander, assigned scope/resources, current Orders, decision state, reports/history.                    |
| Order                  | Actor/formation, simple action, destination/target, optional route, parameters/policy, status, timestamps.          |
| Project                | Targeted construction/repair effort, resources, progress, status.                                                   |
| Engagement             | Participating squads, sector, tick state, effects, start/end/history.                                               |
| KnowledgeRecord        | Observer/owner, subject, estimate, confidence, observed/updated timestamps.                                         |
| Event                  | Meaningful immutable historical occurrence with references to involved entities.                                    |
| Report                 | Recipient/source, known facts/estimates, recommendations/requests, linked events/entities.                          |

## Identity and References

- Use stable opaque IDs (UUID/ULID or equivalent); never use display names as foreign keys.

- Historical records reference entity IDs even after retirement, death, dissolution, or destruction.

- Deletion of historically referenced campaign entities is generally prohibited; use status/deactivated flags.

- Formation hierarchy must be acyclic.

- A person may have only one active primary formation assignment at a time.

# 6. Truth, Knowledge, and Presentation

Simulation systems operate on truth. Observation/reporting systems produce KnowledgeRecords. Player-facing queries consume knowledge rather than directly querying enemy truth.

| **Layer**    | **Example**                                                                |
|--------------|----------------------------------------------------------------------------|
| Truth        | Enemy battalion is in Damos West with 742 present.                         |
| Knowledge    | Player estimate: Damos West, strength 742, confidence 100%, updated today. |
| Presentation | Enemy Battalion — Damos West — Estimated strength 742 — High confidence.   |

For MVP1, a PerfectKnowledgeAdapter may copy observable truth into knowledge at 100% confidence. The UI still queries the knowledge layer. Removing perfect intelligence later therefore changes observation/report generation, not every map/report screen.

# 7. Authoritative vs. Derived State

| **Authoritative**                 | **Derived / Computed**            |
|-----------------------------------|-----------------------------------|
| Person health/status/skills       | Squad combat proficiency          |
| Formation membership and location | Formation readiness summary       |
| Inventory quantities              | Ammo readiness percentage         |
| Sector presence                   | Sector military control           |
| Order status/dependencies         | Operation progress summary        |
| Actual casualties/events          | Commander/player casualty summary |
| Company stock/work orders         | Estimated fulfillment time        |

Derived values should be pure calculations where practical. Cached projections must carry invalidation/version metadata and be safely rebuildable.

# 8. State Machines

## Order State

> PLANNED → READY → ACTIVE → COMPLETED  
> ↘ STALLED → ACTIVE / FAILED / CANCELLED  
> PLANNED/READY → BLOCKED → READY  
> ANY NONTERMINAL → CANCELLED  
> Emergency is an origin/authority flag plus normal execution state, not a contradictory second status.

- Blocked Orders cannot execute.

- Dependencies are evaluated before activation.

- Terminal states are Completed, Failed, Cancelled.

- History records every state transition with cause and actor.

## Work Order State

> QUEUED → PRODUCING/ALLOCATING → READY_PARTIAL → COMPLETE_READY → CLOSED  
> ↘ partial shipment leaves same queue sequence and reduces remaining/ready quantities

- Original quantity is immutable historical data.

- Partial shipment does not create a new queue position.

- Ready/reserved goods are not simultaneously counted as general company on-hand inventory.

- Completed/closed Work Orders cannot receive new production.

## Shipment State

> PLANNED → IN_TRANSIT → DELIVERED  
> ↘ DELAYED / LOST / CANCELLED (future rules)

MVP1 commercial shipment risk may be simplified. Destination eligibility is enforced before dispatch.

# 9. Company, Procurement, and Production

MVP1 companies are persistent suppliers, not static stores. Each ProductLine continuously produces at a fixed rate until max unreserved on-hand inventory is reached, except outstanding Work Orders have priority over replenishing shelf inventory.

## Purchase Algorithm

1.  Validate procurement funds, product availability, company operational status, and safe eligible destination.

2.  Allocate as much requested quantity as possible from unreserved on-hand inventory.

3.  Create immediate commercial Shipment for allocated stock and deduct cost according to the defined purchase accounting rule.

4.  If request remains unfilled, create one FIFO WorkOrder for the unmet quantity using a monotonically increasing queue sequence.

5.  Production output first fills the oldest eligible WorkOrder. Only when no WorkOrders require output does production replenish general on-hand stock up to max inventory.

6.  Ready WorkOrder quantity is reserved for that order. Player may request a partial shipment at any time.

7.  Partial shipment subtracts from ready and remaining quantities while preserving original quantity, order ID, and queue sequence.

## Illustrative Record

> WorkOrder  
> original_quantity = 250  
> remaining_quantity = 50  
> ready_quantity = 0  
> shipped_quantity = 200  
> queue_sequence = 14  
> status = PRODUCING

## Future-Proofing Without MVP Scope Creep

- Company and ProductLine are separate entities so future factories/facilities can be added.

- WorkOrder customer is a generic entity reference, not hard-coded to 'player'.

- Do not implement company cash, R&D, factory investment, dynamic pricing, raw materials, or competition in MVP1.

- Reserve extension points for future product generations/upgrades and production-capacity changes.

# 10. Inventory and Logistics

All material exists in an inventory, reserved allocation, shipment, or explicit loss/destruction record. Resource conservation is a core invariant.

> Company/HQ → Commercial Shipment → Safe Base/Depot → Military Shipment/Resupply → Formation Local Inventory → Consumption

- Commercial supplier destinations must be safe/eligible military facilities; no direct commercial delivery to active/contested frontline units.

- Military logistics handles onward movement into operational areas.

- MVP1 route edges may expose travel time and daily throughput without simulating trucks.

- Compatible ammunition/fuel is consumed from actual local inventory.

- Transfers must be transactional: source decrement/reservation and shipment creation cannot partially succeed.

# 11. Personnel, Training, and Formation Model

## MVP1 Person Fields

Minimum useful set: identity, age, career track, rank, fitness, combat skill, discipline, resolve/tendency inputs, leadership, judgment, experience, health/status, formation assignment.

## Formation Composition

- Squad is the primary combat participant.

- Higher formations contain child formation IDs; do not duplicate descendant personnel lists as authoritative state.

- Queries may materialize descendant rosters for UI/performance.

- Leaders are Person IDs occupying command positions.

- Dead/retired/unavailable personnel cannot occupy active formation positions.

## Training

Training is a timed domain process that consumes facility capacity and creates skill/status changes. Completion applies pass/fail rules and routes graduates to compatible vacancies or replacement pools.

# 12. Operational Grid, Orders, and Command Model

## Operational Grid

Each operationally modeled Sector owns a small grid, initially approximately 5×5 or 6×6 for MVP1 scenarios. `OperationalCell` is the lowest authoritative geographic unit. Do not introduce authoritative sub-cell coordinates.

The grid is authoritative Truth. Terrain/features, infrastructure/targets, defensive preparation, and true maneuver-relevant formation locations are persisted or deterministically scenario-generated before observation. Knowledge records may reveal, hide, estimate, or stale those facts independently.

MVP1 should first ship a handcrafted reference grid/scenario. General procedural operational-grid generation is not a prerequisite for the vertical slice.

### Suggested authoritative relationships

- `Sector` → ordered set of `OperationalCell`.
- `OperationalCell` → terrain/features and target/infrastructure references.
- maneuver-relevant `Formation` → `sector_id` + `cell_id`.
- `OrderRoute` → ordered cell IDs associated with a movement-related Order.
- knowledge/observation records → subjects that may include cells, features, targets, routes, defenses, or formations.

Coordinates are suitable stable presentation/topology identifiers, not meters.

## Order Domain

Operational Orders should remain deliberately small. MVP1 core verbs are `Move`, `Recon`, `Attack`, `Hold`, `Withdraw`, and `Support`. Institutional/logistics actions may use separate command/order types.

A movement-related Order contains:

- responsible formation;
- destination cell/target;
- optional ordered route of valid neighboring cells;
- engagement policy / small execution parameters;
- source of route selection (`player` or `commander`) where useful for history/debugging.

If no explicit route is supplied, a commander routing service selects/proposes a route using the actor's Knowledge. MVP1 routing may use deterministic shortest/weighted-path logic over valid neighboring cells with terrain movement cost and known-enemy-risk weighting. It must not inspect hidden enemy Truth.

The player may override the proposed route before commitment. Once active, movement follows the route until completed, stalled, blocked, interrupted, cancelled, or changed by permitted emergency behavior.

## Operation Aggregate

Operation remains the player-authored wartime aggregate, but MVP1 should not require a large rigid dependency graph. It owns/references:

- objective;
- real officer commander;
- assigned forces/resources;
- current/planned Orders;
- optional future intent/dependencies;
- reports;
- decision-point state;
- historical Order/outcome records.

The primary execution loop is `Situation → Orders → Commit → AdvanceDay → Outcome/Report → Decision → Revised Orders`.

Completed/failed/cancelled Orders remain historically visible. Existing Order state-machine concepts remain valid; dependency support should be simple and optional rather than the dominant player interaction.

## Decision Points

A Decision Point is derived from meaningful events that materially affect operational assumptions or require higher-command choice. Candidate triggers include consequential Order completion/failure, important recon discovery, unexpected contact, major casualty/readiness threshold, blocked route, stalled attack, supply crisis, target/control change, commander request/recommendation, and Emergency Order.

Do not pause/interrupt for every minor adjacent skirmish. Decision significance should be configurable/testable. The Operation read model should surface the event, affected Orders/formations, commander assessment/recommendation, and available player actions.

## Commander Authority

Commanders:

- select routes when the player delegates routing;
- execute tactical/local decisions beneath the Order abstraction;
- report meaningful developments;
- request/recommend changes;
- use only their available Knowledge;
- may create narrow Emergency Orders under existing authority rules.

Commander competence affects route choice quality, assessment, reporting, anticipation, coordination, and emergency judgment rather than applying a generic combat multiplier.

# 13. Advance Day Simulation Pipeline

AdvanceDay is a single application-level transaction boundary conceptually, but implementation may use staged in-memory processing and one or more safe persistence transactions. The update order must be deterministic and documented because system ordering changes outcomes.

| **Phase**                         | **Responsibility**                                                                                                      |
|-----------------------------------|-------------------------------------------------------------------------------------------------------------------------|
| 0\. Snapshot/seed                 | Load required working set; derive deterministic day RNG streams; capture pre-day state for debugging.                   |
| 1\. Scheduled completions         | Training/project/production clocks that mature at day start; allocate company production to FIFO queues.                |
| 2\. Controller decisions          | Enemy controller issues/updates permitted Orders using start-of-day knowledge/state.                                    |
| 3\. Logistics movement            | Advance commercial/military shipments and apply eligible deliveries/stock changes.                                      |
| 4\. Movement/orders               | Advance formations and non-combat Orders; update sector presence.                                                       |
| 5\. Observation/detection         | Generate observations from positions/activity/terrain/recon; update knowledge.                                          |
| 6\. Contact/engagement            | Create/update engagements among eligible actual squads.                                                                 |
| 7\. Combat ticks                  | Resolve small-arms fire, suppression, cohesion, casualties, ammo consumption, withdrawal/position effects.              |
| 8\. Emergency reactions           | Commanders/subordinate logic may create allowed emergency actions based on same-day crises.                             |
| 9\. Projects/training/maintenance | Advance ongoing non-combat timed work not already resolved at day start.                                                |
| 10\. Control/world consequences   | Recompute sector/region control and Directive conditions; apply civilian/government/world reactions implemented in MVP. |
| 11\. Aggregation                  | Recompute/calculate readiness, formation summaries, operation status, shortages.                                        |
| 12\. Reports/events               | Generate commander/system reports from events + knowledge; finalize historical records.                                 |
| 13\. Validate/commit              | Run global invariants; persist authoritative state/events atomically; increment campaign day.                           |

Exact sub-day combat tick size remains prototype-configurable. The player-facing turn remains one day.

## RNG Strategy

- Campaign has a root seed.

- Each day/system derives deterministic sub-seeds (e.g., campaign seed + day + system + stable entity IDs).

- No Math.random()/unseeded randomness inside simulation code.

- A replay record stores root seed, day, commands, and relevant scenario/version metadata.

- Changing formula versions may intentionally change results; regression tests pin behavior to a declared simulation version.

# 14. Proximity and Small-Arms Combat Prototype

The combat prototype uses the operational grid to determine interaction scale while continuing to resolve actual subordinate squads/personnel beneath the maneuver abstraction.

## Proximity Rules

- **Separated cells:** no routine direct small-arms engagement. Eligible long-range support/recon may act according to capability rules.
- **Adjacent hostile cells:** generate bounded localized-contact opportunities. Select small actual subordinate elements (normally squads; occasionally larger as tuning allows) for patrol/skirmish outcomes. Adjacency is not continuous company-scale combat.
- **Same contested cell:** enables serious formation-scale engagement. Select a materially larger set of eligible subordinate squads from the formations contesting the cell.

Orders, engagement policy, detection/knowledge, terrain, readiness and RNG affect whether contact occurs/escalates. Same-cell occupancy is not permission for the UI to position squads tactically.

## Support Eligibility

For MVP1, an indirect artillery/air strike target cell is ineligible when friendly ground forces occupy that cell. This is a simple hard friendly-fire boundary.

- `friendly_ground_present(target_cell) == true` → normal indirect/air strike command rejected/unavailable.
- Direct attached/assigned ground support such as tanks may participate in same-cell engagement.
- Danger Close is a future rule and must not be silently implemented as an MVP1 probability.
- Sophisticated air warfare remains deferred; artillery support is optional for the first vertical-slice combat scenario.

## Combat Inputs

- eligible actual soldiers/squads from participating formations;
- proximity/contact scale;
- weapons/ammunition;
- training/experience;
- cohesion/suppression;
- leadership;
- terrain/cover and defensive preparation;
- fatigue/readiness where implemented;
- current Order and engagement policy;
- eligible direct/support capabilities.

## Resolution

Use aggregate fire/suppression/casualty resolution and attribute resulting casualties/equipment losses to actual eligible entities. Adjacent skirmish participation/intensity must be bounded below same-cell serious-engagement participation/intensity under equivalent conditions.

Outputs include suppression/cohesion change, casualties, ammunition consumption, equipment damage, halted movement, withdrawal, Order stall/failure, cell occupancy changes, and meaningful events/reports.

Prototype coefficients remain centralized/configurable and deterministic under seeded RNG.

# 15. Enemy Controller

The MVP enemy controller evaluates a deliberately small action set using the same domain commands as the human side: Hold, Advance, Attack, Withdraw, Reinforce, Resupply, and limited operation construction if required.

- Inputs: current knowledge, Directives, formation readiness, supply, geography, threats, leader/commander tendencies.

- Outputs: domain commands; controller cannot directly mutate world state.

- No hidden resources or combat bonuses.

- Every AI choice can emit a debug score breakdown in development builds.

Exact scoring weights are prototype parameters and should be visible in Simulation Lab traces.

# 16. Reporting and Inbox

Reports are generated from events and the source commander's available knowledge, not from presentation-layer prose inspecting omniscient truth.

| **Report Section** | **Source**                                                     |
|--------------------|----------------------------------------------------------------|
| What happened      | Observed/known events and subordinate reports                  |
| What it means      | Commander assessment derived from knowledge + judgment/skills  |
| What is needed     | Resource/readiness deficits and current Orders                 |
| Recommendation     | Rule/scoring output conditioned by commander tendencies/skills |

MVP text may be template-generated. Generative text is not required for correctness.

# 17. Events and Historical Persistence

Live state and historical events are separate. The current game should not be reconstructed solely by replaying every event. Events record meaningful changes and references for history, reports, debugging, and archives.

- Events are append-oriented/immutable after creation except explicit migration/repair tooling.

- Events include campaign day/time slice, type, actor/source, affected entity references, operation/order context, and structured payload.

- High-volume counters such as shots fired remain aggregates unless an event is historically meaningful.

- In Memoriam is a query over persistent Person + death/casualty event/history, not a separate duplicate person table.

# 18. Persistence and SQLite Strategy

ENV-03-T01 implementation decision: use rusqlite with bundled SQLite in the native `packages/persistence` crate, with private connections and future typed repository methods. Tauri owns lifecycle wiring; React receives no raw-SQL IPC or database bindings. Development setup opens the configured local database with foreign keys enabled. This selects the SQLite adapter only, not a domain/simulation language or campaign schema. See [SQLite foundation](../sqlite_foundation.md).

Each campaign is stored locally. The preferred save model is one SQLite database per campaign plus lightweight metadata/thumbnail files if useful. An alternate single database containing multiple campaigns is acceptable only if it materially simplifies packaging; one-file-per-campaign is easier to back up, copy, inspect, and recover.

## Persistence Rules

- Enable foreign keys.

- Use migrations with explicit schema version.

- Use transactions for gameplay commands that span multiple tables.

- Index foreign keys and high-frequency query dimensions: campaign/day, formation parent/location, person assignment/status, operation/order, company/product/work-order queue, event type/day/entity references.

- Avoid storing UI-specific denormalized blobs as authoritative game state.

- Use JSON payloads only for flexible event/debug metadata, not as a substitute for relational core entities.

- Back up or checkpoint before destructive migrations in development.

## Save Compatibility

Every save records game build and schema/simulation version. Migration strategy must distinguish schema migration from intentional simulation-rule changes. MVP1 may support forward migration only; backward compatibility is not required.

# 19. Application Commands and Read Models

Write operations are explicit commands; UI reads use purpose-built query/read models.

> Examples:  
> PlacePurchaseOrder  
> RequestPartialWorkOrderShipment  
> CreateOperation  
> CreateOrder  
> CancelOrder  
> AssignCommander  
> AllocateFormation  
> IssueResupplyOrder  
> AdvanceDay  
> PromotePerson  
> StartTraining
>
> Read models:  
> InboxView  
> StrategicMapView  
> OperationDetailView  
> FormationDetailView  
> PersonnelSearchView  
> CompanyCatalogView  
> WorkOrderQueueView  
> LogisticsView  
> HistoryView

- Commands validate authorization/domain rules and return structured success/failure.

- Read models may join/cache aggressively because they are not authoritative.

- UI must not infer gameplay state transitions from visual state.

# 20. UI / Screen Architecture

ENV-02-T08 user decision: Home is the landing summary and includes the inbox queue. The player summary sits at top left; core game screens use left navigation. A persistent top bar provides Help, Settings, Inbox with an unread indicator, and Advance Day, in that order. Inbox remains a dedicated screen outside core navigation. Home summarizes military totals, ongoing work, and branches as their campaign read models become available. This ticket establishes navigation and placeholders only; campaign behavior remains with its owning tickets. See [application navigation](../application_navigation.md).

| **Screen**              | **MVP1 Responsibilities**                                                                                                   |
|-------------------------|-----------------------------------------------------------------------------------------------------------------------------|
| Inbox                   | Reports, requests, warnings, links to relevant operation/map/entity.                                                        |
| Map                     | Strategic regions/sectors plus operational-cell grid view, known terrain/targets, formations, routes, control, uncertainty. |
| Operations              | Objective + operational grid workspace, current Orders/routes, commander, decision points, reports/history.                 |
| Military                | Formation tree, readiness, inventory, leaders, location.                                                                    |
| Personnel               | Search/filter/compare; career/assignment/history; promotion/appointment.                                                    |
| Logistics & Procurement | Depots, shipments, shortages, suppliers, catalogs, Work Orders, partial shipment.                                           |
| History / In Memoriam   | Events, operations, casualties, persistent personnel history.                                                               |
| Simulation Lab (DEV)    | Load scenarios, inspect state, advance/batch-run, trace RNG/events/AI, assert invariants.                                   |

# 21. Testing and Validation Strategy

Testing is a first-class product requirement. The goal is high automated coverage of domain behavior and easy manual inspection of intentionally prepared states, minimizing repetitive manual setup.

## Test Pyramid / Layers

| **Layer**                     | **Purpose**                        | **Examples**                                                                  |
|-------------------------------|------------------------------------|-------------------------------------------------------------------------------|
| Pure unit                     | Fast rules/calculations            | Order transition, production allocation, combat factors, control calculation. |
| Domain invariant/property     | Impossible-state prevention        | No negative inventory; casualties ≤ participants; hierarchy acyclic.          |
| Repository/SQLite integration | Real persistence behavior          | Migrations, transactions, queue ordering, entity relationships.               |
| System integration            | Multiple domain services           | Purchase → work order → production → shipment → depot.                        |
| Daily simulation              | Full AdvanceDay orchestration      | Movement + detection + combat + reports + commit.                             |
| Scenario regression           | Named reproducible worlds          | Ammo shortage, stalled operation, partial WorkOrder.                          |
| E2E                           | Player workflows through UI        | Create operation; buy rifles; advance day; inspect report.                    |
| Batch/statistical             | Balance and probabilistic behavior | 10k firefights across terrain/skill/ammo conditions.                          |
| Soak/performance              | Long-run stability/scaling         | Years of simulation, thousands of people/events.                              |

## Core Invariants

- Inventory quantity is never negative.

- Material cannot be simultaneously present in company stock, reserved WorkOrder stock, shipment cargo, depot, and unit inventory.

- Company unreserved on-hand stock never exceeds configured maximum.

- WorkOrder ready quantity never exceeds remaining quantity.

- Partial WorkOrder shipment preserves queue sequence.

- Closed/completed WorkOrders receive no production.

- Dead/retired personnel cannot occupy active positions.

- A person cannot have conflicting active primary assignments.

- Formation hierarchy contains no cycles and no formation contains itself.

- Blocked Orders do not execute.

- An Order cannot occupy incompatible statuses simultaneously.

- Casualties cannot exceed eligible participating personnel.

- Ammo consumed cannot exceed compatible ammo available.

- Commercial shipment destination satisfies safe-destination rule.

- AI cannot mutate or spend another country's resources except through explicit capture/transfer mechanics.

- Sector control is derived from valid presence and cannot reference destroyed/nonexistent formations.

- Every meaningful mutation that requires history has a linked causal event.

## Scenario Library

Scenarios are reusable code/data fixtures shared by automated tests and the development Simulation Lab. They are analogous to personas/fixtures: named worlds that put the application immediately into a meaningful state.

| **Initial Scenario**     | **Purpose**                                                         |
|--------------------------|---------------------------------------------------------------------|
| PeacefulSmallArmy        | Baseline training, assignments, procurement and readiness.          |
| BasicFirefight           | Equal squads in open terrain; combat sanity.                        |
| DefendedPosition         | Attacker vs prepared defender.                                      |
| LowAmmoFirefight         | Verify reduced effectiveness/consumption and resupply pressure.     |
| CompanyBacklog           | 750 on hand, 1,000 requested, 250 FIFO WorkOrder.                   |
| PartialWorkOrderShipment | Ready partial quantity ships without losing queue position.         |
| SupplierHQContested      | Supplier availability/shipping restrictions when HQ becomes unsafe. |
| StalledOperation         | Active advance stalls and blocks downstream Orders.                 |
| EmergencyReinforcement   | Commander inserts emergency Order and report.                       |
| UnderstrengthCompany     | Replacement/consolidation behavior.                                 |
| EncircledBattalion       | Local supplies drain without valid route.                           |
| HeavyCasualties          | Persistent casualty/history/In Memoriam integrity.                  |

## Simulation Lab — Development Feature

- List/search scenarios with description and default seed.

- Load/reset a scenario into an isolated development campaign.

- Advance 1 day, N days, or until a condition.

- Run N simulations across fixed/changing seeds.

- Inspect authoritative state, knowledge state, derived summaries, event log, reports, inventories, WorkOrder queues, and AI score breakdowns.

- Display current root/day/system RNG seeds or replay token.

- Run invariant checker on demand and after each simulated day.

- Allow development-only state controls: set inventory, force detection, change cohesion, complete production, spawn formation, alter sector presence, etc.

- Export a compact reproducible scenario/replay descriptor for bug reports where practical.

## Statistical Combat Harness

The combat harness runs a scenario thousands of times without UI rendering and aggregates KIA/WIA, suppression, ammo consumption, engagement duration, withdrawal/surrender, and positional outcome. Balance acceptance should use distributions and confidence bands rather than one anecdotal battle.

## Regression Policy

Every material simulation bug should, where feasible, become a named regression test or Scenario Library case before/with the fix. Fixed seeds reproduce defects. Tests should assert exact results only when exactness is semantically required; probabilistic systems should prefer invariants, ranges, distributions, and deterministic-seed snapshots.

## E2E Policy

- E2E tests validate player workflows, not every domain formula.

- Use stable semantic test IDs; avoid selectors coupled to styling.

- Critical happy paths: start/load campaign, purchase/partial fulfillment, create operation/order dependency, Advance Day, receive report, inspect casualty/history.

- Critical failure paths: insufficient funds, invalid destination, blocked Order, unavailable formation, invalid partial shipment.

- Desktop packaging smoke test launches built executable and reaches main menu without network access.

## Coverage and CI Expectations

- High coverage is expected in domain/application code; line coverage alone is not the quality metric.

- Every domain command requires happy-path and rejection-path tests.

- Every state machine transition requires tests.

- Every database migration is tested against a representative prior schema fixture.

- Fast unit/integration suite runs on each change; E2E and scenario regression suite runs in CI; heavier statistical/soak suites may run scheduled/nightly.

- CI fails on invariant violation, nondeterministic deterministic-test output, migration failure, or critical E2E regression.

# 22. Performance and Scaling Strategy

MVP1 should optimize for correctness and observability before premature micro-optimization. The architecture must nevertheless avoid obvious N+1 database and per-person inner-loop costs.

- Simulate only relevant active entities at high frequency; inactive personnel do not need combat-tick processing.

- Combat works primarily at squad level, attributing casualties afterward.

- Load sector/operation working sets into memory for AdvanceDay.

- Batch database writes and event inserts.

- Use indexed read models for personnel/history searches.

- Profile representative 1k, 10k, and later 100k-person synthetic scenarios before changing languages/architecture.

- Rust/native simulation extraction is an optimization option only after profiling identifies a real bottleneck.

# 23. Error Handling and Data Integrity

- Domain errors are typed/structured and player-safe; unexpected exceptions are logged with campaign/day/replay context.

- AdvanceDay failure must not leave a half-simulated committed day.

- On unrecoverable simulation error, preserve pre-day save/checkpoint where practical.

- Development builds fail loudly on invariant violations.

- Production builds should surface a recoverable error and retain diagnostic logs without exposing internal stack traces as normal UI.

# 24. Offline, Security, and Privacy

- Core game is fully playable without network access.

- No local HTTP server is required for production gameplay.

- Treat save files as untrusted input when loading: validate schema/version and critical invariants.

- Do not execute code from save/event payloads.

- Future Steam/cloud/telemetry integrations must be optional layers around core simulation, not dependencies of AdvanceDay.

# 25. Development Build Tooling

- Simulation Lab and scenario loader.

- Entity inspector by ID.

- Raw event/replay trace.

- AI decision-score inspector.

- Knowledge-vs-truth comparison view.

- Invariant checker.

- Time controls: 1/N days, run until predicate.

- Seed override/replay.

- Database diagnostics and migration version.

- Performance timing per AdvanceDay phase.

These tools should be gated from release builds or hidden behind an explicit developer flag.

## 25.1 Canonical Development Workflow

The Tauri development build is the canonical manual development environment. Browser-only development may exist as a frontend convenience, but it must not define alternate game behavior or alternate gameplay implementations. Platform adapters are limited to genuinely native concerns such as persistence connection, filesystem, windowing, and external integrations.

After first-time bootstrap, normal manual development is:

``` bash
pnpm dev
```

That root command must orchestrate the required development services and open the Tauri application window using the real development SQLite database. React/Vite frontend changes should hot reload in that window. Deeper Tauri/native changes may restart the native shell as required.

Stable root commands are the developer interface:

``` bash
pnpm dev
pnpm build
pnpm test
pnpm test:watch
pnpm test:e2e
pnpm test:simulation
pnpm check
pnpm run doctor
pnpm db:migrate
pnpm db:reset
pnpm db:seed
pnpm scenario <scenario-name>
```

Developers should not need to remember internal `cd` paths, Vite commands, Cargo commands, or migration implementation details for routine work.

## 25.2 One-Command Environment Bootstrap

**Clarified target (2026-09-05):** A new developer on a fresh PC should be able to download the repository and run bootstrap to install the required dependencies and configure the project for development. Current prerequisite detection and project-local setup are only partial implementation of that target. Full dependency installation and downstream database/scenario initialization remain bootstrap-ticket work; the current Tauri-shell ticket does not expand into that implementation.

A supported Windows developer must be able to clone the repository and run:

``` powershell
./scripts/bootstrap.ps1
```

A macOS/Linux companion `./scripts/bootstrap.sh` should provide equivalent project-local setup where practical. The bootstrap must:

1.  Check the operating system and environment.
2.  Verify Node, pnpm/Corepack, Rust, Cargo, and Tauri prerequisites.
3.  Install project packages.
4.  Ensure required repository/dev-data directories exist.
5.  Create `.env.local` from `.env.example` only when absent.
6.  Initialize the development SQLite database.
7.  Run migrations.
8.  Seed baseline development data/scenarios.
9.  Run TypeScript/environment smoke checks.
10. Report a clear success state and the next command (`pnpm dev`).

The script must be **idempotent and non-destructive**. Running it repeatedly must verify or repair readiness without deleting campaigns, overwriting user configuration, or resetting the development database. Destructive development reset is a separate explicit command such as `pnpm db:reset`.

Some workstation-level prerequisites (for example Windows C++ build tooling) may require administrator/user intervention. Bootstrap must detect these cases and print precise remediation instead of pretending setup succeeded.

## 25.3 Environment Doctor

`pnpm run doctor` checks environment health without modifying it. It should report supported Node/pnpm, Rust/Cargo, Tauri prerequisites, WebView/runtime requirements, build tools, database/migration reachability, and any actionable failure.

## 25.4 Local Configuration

Check in `.env.example`. Bootstrap creates `.env.local` only if it does not already exist. MVP1 should keep configuration minimal and local; representative values include `APP_ENV=development`, `DEV_DATABASE_PATH=./dev-data/game.db`, `LOG_LEVEL=debug`, and `ENABLE_SIMULATION_LAB=true`.

# 26. Proposed Repository Boundaries

MVP1 uses a pnpm workspace/monorepo even though it ships as one game. The workspace boundaries exist to make architectural dependency direction obvious to humans and coding agents.

``` text
military-management/
├─ apps/
│  └─ desktop/
│     ├─ src/
│     ├─ src-tauri/
│     └─ package.json
├─ packages/
│  ├─ application/
│  ├─ domain/
│  ├─ simulation/
│  ├─ persistence/
│  ├─ shared/
│  └─ scenarios/
├─ tests/
│  ├─ integration/
│  ├─ simulation/
│  ├─ regression/
│  └─ e2e/
├─ dev-data/
│  └─ .gitkeep
├─ scripts/
│  ├─ bootstrap.ps1
│  ├─ bootstrap.sh
│  ├─ reset-dev-db.ts
│  └─ verify-environment.ts
├─ docs/
├─ pnpm-workspace.yaml
├─ package.json
├─ tsconfig.base.json
├─ eslint.config.js
├─ prettier.config.js
└─ README.md
```

Dependency direction is: Desktop/UI → Application → Domain/Simulation; Persistence implements repository/data-access interfaces consumed through the application/domain boundary. Domain and simulation packages must not import React or Tauri. React must not directly query SQLite.

Exact subfolder names inside these packages may evolve, but collapsing the package boundaries requires an explicit architecture decision.

# 27. MVP1 Acceptance Criteria

- Executable launches as a standalone desktop game window and plays offline.

- A player can create/load a local SQLite-backed campaign.

- Persistent people can train, join formations, fight, be wounded/killed, and remain historically inspectable.

- A supplier can fulfill stock immediately, queue shortage as FIFO WorkOrder, produce continuously, and support partial shipment without queue loss.

- Purchased goods reach a safe depot and can then move through military logistics to a formation.

- Government can issue a measurable Directive.

- Player can create an Operation with dependent Orders and assign a real officer commander.

- Advance Day executes deterministic staged simulation and returns to Command Phase.

- Enemy action can disrupt an Operation and create a materially different next-day decision.

- Commander can report, request/recommend, and create a justified Emergency Order.

- Actual squads can engage in small-arms combat with ammo consumption, suppression/cohesion, casualties, and position/withdrawal effects.

- Casualties are attributed to actual personnel and appear in history/In Memoriam.

- Sector control derives from persistent presence.

- AI uses the same resource/order constraints as the player.

- Truth/knowledge separation exists even if MVP1 uses perfect knowledge.

- Scenario Lab can load named scenarios and batch-run/replay simulations.

- Automated tests cover critical commands, state transitions, invariants, persistence, AdvanceDay, scenarios, and E2E workflows.

# 28. Implementation Sequence / Technical Milestones

| **Milestone**          | **Deliverable**                                                                                              |
|------------------------|--------------------------------------------------------------------------------------------------------------|
| M0 — Skeleton          | Tauri/React/TS app, SQLite connection/migrations, CI, test runner, deterministic RNG, empty Scenario Lab.    |
| M1 — Core World        | Campaign, countries, regions/sectors, people/formations, repositories, inspectors.                           |
| M2 — Procurement       | Companies, product lines, funds, stock, FIFO WorkOrders, partial shipments, procurement scenarios/tests.     |
| M3 — Logistics         | Depots/inventories, shipments, resupply, conservation invariants.                                            |
| M4 — Operations        | Directives, operational grid, simple Orders/routes, commander delegation, operation workspace/decision loop. |
| M5 — Day Engine        | AdvanceDay orchestrator, phase tracing, deterministic replay, invariant gate.                                |
| M6 — Combat            | Adjacent localized contact, same-cell serious combat, support eligibility, casualties, statistical harness.  |
| M7 — Reporting/History | Knowledge adapter, reports/inbox, events, casualty history/In Memoriam.                                      |
| M8 — Enemy AI          | Shared commands, scoring controller, debug score inspector, disruption scenarios.                            |
| M9 — Vertical Slice    | Map/read models, E2E workflows, performance/soak, packaging/offline smoke test.                              |

# 29. Decisions Deferred to Prototype / v0.2

| **Decision**                  | **How It Will Be Resolved**                                                        |
|-------------------------------|------------------------------------------------------------------------------------|
| Combat coefficients           | Statistical scenario harness and gameplay targets.                                 |
| Sub-day tick granularity      | Profile/behavior comparison; keep player turn daily.                               |
| Control thresholds            | Scenario testing across raids, contested fronts, withdrawals.                      |
| Logistics throughput numbers  | Scenario testing with desired preparation/shortage timelines.                      |
| AI weights                    | Scenario library, explainable score traces, playtest behavior.                     |
| Exact UI visual design        | Wireframes/prototype after read models and flows stabilize.                        |
| Company future economics      | Post-MVP design: money/profit, R&D, upgrades, capacity investment, dynamic market. |
| Rust/native engine extraction | Only if profiling proves TypeScript simulation inadequate.                         |

# 30. Definition of Done for Engineering Tickets

- Acceptance criteria implemented.

- Automated tests added/updated at appropriate layers.

- Relevant invariants pass.

- Scenario fixture added/updated when the feature is simulation-visible.

- No uncontrolled randomness introduced.

- No direct UI mutation of domain/database state.

- Migrations supplied for persistent schema changes.

- Simulation trace/reporting updated when a new meaningful state transition is introduced.

- Developer documentation updated for new commands/state machines.

- Feature works offline in desktop development build.

# 31. Handoff to Backlog / Production Plan

The next production artifact should decompose this SDD and the GDD into Epics → Stories → implementation Tickets. Backlog items should reference the relevant GDD/SDD section, contain explicit acceptance criteria, identify test obligations, dependencies, and MVP1 priority, and avoid hiding unresolved game-design decisions inside engineering tickets.

A studio-quality backlog should begin with repository/architecture/testing foundations, then build vertical capability slices rather than completing every database table before any playable loop exists. The Scenario Library and Simulation Lab should begin in Milestone M0 and grow alongside the game.
