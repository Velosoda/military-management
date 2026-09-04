**MILITARY MANAGEMENT**

**SOFTWARE DESIGN DOCUMENT**

Version 0.1 — MVP1 Architecture / Development Handoff

*Offline Desktop Military Management Simulation*

Companion source: Game Design Document v0.1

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
| World            | 2 countries; approximately 3–5 strategically useful regions plus sectors/targets sufficient for a border conflict.        |
| Time             | Unlimited Command Phase; Advance Day simulates the next 24 hours.                                                         |
| Personnel        | Hundreds to low-thousands of persistent service members.                                                                  |
| Hierarchy        | Squad → Platoon → Company → Battalion; optional Brigade/Task Force container if operations require it.                    |
| Government       | One leader; one active measurable Directive at a time.                                                                    |
| Operations       | Persistent Operation Plan containing Orders/Projects, dependencies, history, reports, and emergency insertions.           |
| Combat           | Small-arms ground combat with actual participating squads; no required air/heavy support for first combat prototype.      |
| Logistics        | Depots/bases, local unit inventory, shipment/transit, consumption, resupply.                                              |
| Procurement      | Persistent suppliers with HQ regions, stock, fixed price, production rate, max stock, FIFO Work Orders, partial shipment. |
| Information      | Truth/knowledge/presentation separation; MVP1 may initially mirror truth into perfect knowledge.                          |
| History          | Meaningful events, casualty attribution, persistent personnel records, In Memoriam.                                       |
| AI               | Simple enemy controller using same Orders/resources/rules.                                                                |
| Testing          | Automated layered tests plus reusable Scenario Library and interactive Simulation Lab.                                    |

## Explicitly Deferred

Dynamic company finances/R&D/factory investment, market supply-demand pricing, detailed diplomacy, elections, complex peace negotiation, naval warfare, sophisticated air warfare, full fog-of-war degradation, multiplayer, cloud backend, modding framework, and a full civilian economy.

# 2. Recommended Technology Baseline

| **Layer**         | **Baseline / Planned Stack**                                                             | **Rationale**                                                                                                                    |
|-------------------|------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------|
| Desktop shell     | Tauri                                                                                   | Produces a normal desktop application window while hosting a web UI; keeps offline/local architecture explicit.                  |
| Frontend app      | React + TypeScript + Vite                                                                | Strong fit for data-heavy management screens, typing, fast local development, and modular UI composition.                       |
| UI styling        | Tailwind CSS v4 + shadcn/ui + base UI primitives + Lucide React                        | Provides a rapid, consistent design system for tables, forms, navigation, iconography, and presentational polish.               |
| State management  | React local state by default; Zustand where shared UI state is justified               | Keeps UI logic simple while allowing a small shared state layer for cross-screen or cross-panel coordination.                   |
| Forms             | React Hook Form + Zod                                                                   | Ideal for validation-heavy management forms, command inputs, and domain-specific form rules.                                     |
| Data grids        | TanStack Table v9                                                                       | Well suited to roster, logistics, procurement, and operational data tables.                                                     |
| Map / visuals     | React + SVG for map layers; Recharts for charts and reports                            | Keeps strategic map rendering deterministic and lightweight while covering dashboards and operational summaries.                 |
| Simulation/domain | TypeScript                                                                              | Minimizes MVP language/context switching; adequate for state-transition/probability simulation. Profile before introducing Rust. |
| Persistence       | SQLite + repository abstraction                                                          | Single-player local relational state, transactions, indexing, migrations, portable campaign saves.                               |
| DB access         | Typed repository/data-access layer; exact SQLite driver/query layer TBD during bootstrap | UI and domain logic must not scatter raw SQL throughout the application.                                                         |
| Testing           | Vitest + React Testing Library + Playwright + fast-check                                | Covers unit/integration, UI behavior, end-to-end smoke flows, and property-style determinism checks.                           |
| Package mgmt      | pnpm                                                                                    | Explicit workspace tooling and lockfile discipline for a multi-package TypeScript desktop game repo.                             |
| Code quality      | ESLint + Prettier + TypeScript strict mode                                              | Keeps code quality, formatting, and typing consistent with a multi-engineer project using deterministic simulation rules.       |

The stack above is the planned implementation baseline for MVP1. Exact driver/query-layer plumbing for SQLite remains TBD during repository bootstrap, but the architectural role and dependency direction are fixed: UI/Desktop → Application → Domain; persistence implements interfaces consumed by application/domain code.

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
| Sector                 | Terrain, presence, strategic targets, defensive preparation; control is derived.                                    |
| Person                 | Identity, career, status, skills/tendencies, health, experience, history references.                                |
| Formation              | Type, parent/children, leader, members/subformations, location, readiness inputs, local inventory.                  |
| Company                | Identity, HQ region, product lines; future financial fields reserved but not simulated in MVP1.                     |
| ProductLine            | Item type, unit price, on-hand, max stock, production quantity/interval, production progress.                       |
| WorkOrder              | Customer, product line, original quantity, remaining, ready/reserved, queue sequence, destination/shipment history. |
| Inventory              | Owner/location, item quantities/condition/compatibility.                                                            |
| Shipment               | Source, destination, cargo, departure, ETA/progress, status, commercial/military type.                              |
| Directive              | Government objective, reason, urgency, completion predicate/status.                                                 |
| Operation              | Objective, commander, assigned scope/resources, status, plan/history.                                               |
| Order                  | Action, target, formations/resources, dependencies, parameters, status, timestamps.                                 |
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

# 12. Operation Plan and Command Model

Operation is the primary player-authored wartime planning aggregate. It owns plan ordering/dependencies and references assigned formations/resources. It does not autonomously invent strategic objectives.

- Plan items retain chronological history even when failed/cancelled.

- Future Orders may reference planned resources without hard-locking them until reservation/activation.

- Commander is a Person/Officer ID with a command-role assignment.

- Commander recommendations are generated from knowledge + officer stats + operation state.

- Emergency Orders are created by a CommanderService with authority reason, linked triggering event, and emergency flag, then inserted into the plan.

- Player may accept/continue, modify, supersede, or cancel an emergency action on the next Command Phase.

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

# 14. Small-Arms Combat Prototype

The first combat model resolves actual participating squads without tactical pathfinding. It prioritizes plausible relationships and testability over final realism.

## Inputs

- Active soldiers and weapon availability.

- Combat skill/training and experience.

- Cohesion and current suppression.

- Leadership.

- Ammo availability.

- Terrain/cover and defensive preparation.

- Fatigue/readiness if implemented in MVP1.

- Current Order/engagement posture.

## Per Combat Tick

8.  Select eligible participating squads based on sector, current engagement, activity, and availability.

9.  Derive outgoing effective fire from active personnel, weapon capability, skill, cohesion, suppression, ammo, leadership, and bounded RNG.

10. Derive target exposure/protection from cover, terrain, defensive preparation, posture, cohesion/leadership, and bounded RNG.

11. Convert incoming effective fire into two separate probabilistic effects: suppression and casualties.

12. Consume actual compatible ammunition.

13. Attribute aggregate casualty outcomes to actual eligible people/equipment in participating squads.

14. Update cohesion/resolve/suppression and evaluate behavior: fighting, pinned/hunkered, withdrawing, broken/surrender candidate.

15. Evaluate local positional progress/retreat and engagement continuation.

Prototype coefficients must be centralized in configuration and never scattered as magic numbers. Batch scenario simulations determine tuning. Small-arms fire should generally create suppression/disruption more frequently than catastrophic immediate casualties.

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

| **Screen**              | **MVP1 Responsibilities**                                                                       |
|-------------------------|-------------------------------------------------------------------------------------------------|
| Inbox                   | Reports, requests, warnings, links to relevant operation/map/entity.                            |
| Map                     | Regions/sectors, control, friendly truth, enemy knowledge, targets, routes, operation overlays. |
| Operations              | Plan timeline/checklist, dependencies, commander, assigned resources, reports/history.          |
| Military                | Formation tree, readiness, inventory, leaders, location.                                        |
| Personnel               | Search/filter/compare; career/assignment/history; promotion/appointment.                        |
| Logistics & Procurement | Depots, shipments, shortages, suppliers, catalogs, Work Orders, partial shipment.               |
| History / In Memoriam   | Events, operations, casualties, persistent personnel history.                                   |
| Simulation Lab (DEV)    | Load scenarios, inspect state, advance/batch-run, trace RNG/events/AI, assert invariants.       |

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

# 26. Proposed Repository Boundaries

> src/  
> desktop/ \# Tauri integration / native commands  
> ui/  
> screens/  
> components/  
> read-models/  
> application/  
> commands/  
> queries/  
> advance-day/  
> domain/  
> world/  
> personnel/  
> formations/  
> training/  
> procurement/  
> inventory/  
> logistics/  
> operations/  
> combat/  
> knowledge/  
> reporting/  
> ai/  
> history/  
> persistence/  
> sqlite/  
> repositories/  
> migrations/  
> scenarios/  
> definitions/  
> builders/  
> assertions/  
> testing/  
> factories/  
> invariant-checks/  
> statistical/  
> shared/  
> ids/  
> rng/  
> time/  
> result/

Exact folder naming is not normative. Dependency direction is: UI/Desktop → Application → Domain; Persistence implements interfaces consumed by Application/Domain. Domain must not import React/Tauri.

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

| **Milestone**          | **Deliverable**                                                                                           |
|------------------------|-----------------------------------------------------------------------------------------------------------|
| M0 — Skeleton          | Tauri/React/TS app, SQLite connection/migrations, CI, test runner, deterministic RNG, empty Scenario Lab. |
| M1 — Core World        | Campaign, countries, regions/sectors, people/formations, repositories, inspectors.                        |
| M2 — Procurement       | Companies, product lines, funds, stock, FIFO WorkOrders, partial shipments, procurement scenarios/tests.  |
| M3 — Logistics         | Depots/inventories, shipments, resupply, conservation invariants.                                         |
| M4 — Operations        | Directives, Operations, Orders/dependencies, commander assignment, plan UI.                               |
| M5 — Day Engine        | AdvanceDay orchestrator, phase tracing, deterministic replay, invariant gate.                             |
| M6 — Combat            | Detection/contact, squad combat prototype, suppression/cohesion/casualties, statistical harness.          |
| M7 — Reporting/History | Knowledge adapter, reports/inbox, events, casualty history/In Memoriam.                                   |
| M8 — Enemy AI          | Shared commands, scoring controller, debug score inspector, disruption scenarios.                         |
| M9 — Vertical Slice    | Map/read models, E2E workflows, performance/soak, packaging/offline smoke test.                           |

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
