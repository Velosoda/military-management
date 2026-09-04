# Military Management — MVP1 DEVELOPMENT BACKLOG

**Version:** 0.1  
**Purpose:** Studio-quality implementation backlog derived from Game Design Document v0.1 and Software Design Document v0.1.  
**Primary workflow:** Epic → Story → Task/Ticket. Each Task/Ticket is intended to be one movable Kanban card / Post-it.

## Completed bootstrap tickets

- [x] ENV-01-T01 — Initialize pnpm workspace and package manifests
- [x] ENV-01-T02 — Add Node/pnpm version enforcement
- [x] ENV-01-T03 — Create initial repository folder/package boundaries
- [x] ENV-01-T04 — Create root developer README

## Backlog Operating Rules

- **Epics** group major product or engineering capability areas.
- **Stories** describe a coherent player, system, QA, or engineering capability delivered by multiple tasks.
- **Tasks/Tickets** are the units expected to move across the Kanban board.
- A task should be independently understandable, reviewable, and testable. If implementation reveals that a task cannot reasonably complete in one focused change, split it before work continues.
- Ticket IDs are stable references for commits, pull requests, Codex prompts, scenarios, and test names.
- `P0` = required foundation/core MVP1 proof; `P1` = required MVP1 capability; `P2` = important but can trail the first playable slice; `P3` = defer if schedule pressure requires.
- Every persistent schema change requires a migration and migration test.
- Every simulation-visible bug should become a regression test or named Scenario Library fixture where practical.
- Domain/application work must remain deterministic under an explicit seed and must not introduce uncontrolled simulation randomness.
- Completion of a feature includes its required automated testing and development-tool visibility; testing is not a cleanup phase.

## Recommended Kanban Columns

`Backlog → Ready → In Progress → Code Review → QA / Scenario Verification → Done`

## Task Card Minimum Definition

| Field | Required content |
|---|---|
| ID | Stable task identifier |
| Title | Concrete piece of work |
| Description | Implementation intent and boundary |
| Acceptance Criteria | Objective conditions for Done |
| Dependencies | Blocking task IDs, if any |
| Tests | Required automated/manual validation |
| References | GDD/SDD sections |

---

# EPIC-00 — Development Environment & Engineering Foundation

Create a deterministic, testable, offline desktop development environment that a new engineer or coding agent can clone, install, validate, and use without manual workstation archaeology.

## ENV-01 — Bootstrap the repository

**Story:** As a developer, I need a reproducible repository and package workspace so all subsequent work starts from a known baseline.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| ENV-01-T01 | DevEx | Initialize pnpm workspace and package manifests | Create the repository package structure and root pnpm workspace. Pin supported Node/pnpm versions and add package-manager metadata. | A clean clone can run `pnpm install`; the package manager/version is explicit; lockfile is committed; workspace packages resolve correctly. | None | Bootstrap smoke check | P0 | SDD §2, §26, §30 |
| ENV-01-T02 | DevEx | Add Node/pnpm version enforcement | Add Corepack/packageManager configuration and an engine/version check that fails clearly on unsupported Node/pnpm versions. | Unsupported versions fail with an actionable message; supported versions pass in local development and CI. | ENV-01-T01 | Automated version-check test or CI validation | P0 | SDD §30 |
| ENV-01-T03 | Architecture | Create initial repository folder/package boundaries | Create the UI, application, domain, persistence, scenarios, testing, shared, and desktop boundaries described in the SDD. | Imports compile; boundaries are documented; domain package does not depend on React/Tauri. | ENV-01-T01 | Typecheck/build smoke test | P0 | SDD §4, §26 |
| ENV-01-T04 | Documentation | Create root developer README | Document prerequisites, clone/install, dev launch, tests, DB reset/migrate, Scenario Lab launch, build, and troubleshooting commands. | A new developer can reach a running dev build and test suite using only the README. | ENV-01-T01 | Manual fresh-clone validation | P0 | SDD §30 |

## ENV-02 — Desktop application shell

**Story:** As a developer, I need the desktop/web stack running in a native game window so product work is built against the intended delivery model.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| ENV-02-T01 | Frontend | Create React + TypeScript application shell | Create the React/TypeScript UI application with routing/layout placeholders for core screens. | `pnpm dev` starts the UI; typecheck succeeds; placeholder routes render. | ENV-01-T03 | UI smoke test | P0 | SDD §2, §20 |
| ENV-02-T02 | Desktop | Integrate Tauri desktop shell | Wrap the UI in Tauri and configure local development/production builds. | Desktop dev command opens a dedicated app window; production build produces a launchable desktop artifact; no external browser is required. | ENV-02-T01 | Desktop launch smoke test | P0 | SDD §2, Desktop Packaging Constraint |
| ENV-02-T03 | Desktop | Verify offline startup | Ensure the production application does not require a hosted backend, localhost server, account, or external network for core startup. | Built application reaches the main shell with networking disabled. | ENV-02-T02 | Offline packaging smoke test | P0 | SDD §24, §27 |
| ENV-02-T04 | Frontend | Add base application navigation | Add navigation placeholders for Inbox, Map, Operations, Military, Personnel, Logistics & Procurement, History, and dev-only Simulation Lab. | All routes are reachable; Simulation Lab is hidden behind a development flag in release configuration. | ENV-02-T01 | Navigation E2E smoke test | P1 | SDD §20, §25 |

## ENV-03 — SQLite and migrations

**Story:** As a developer, I need a real local SQLite persistence layer and migrations available from day one.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| ENV-03-T01 | Backend | Integrate SQLite connection lifecycle | Add a local SQLite connection/service appropriate for the desktop stack. | Development app can create/open a local database; foreign keys are enabled; connection errors are surfaced clearly. | ENV-02-T02 | SQLite integration smoke test | P0 | SDD §18 |
| ENV-03-T02 | Backend | Create migration runner and schema version table | Add ordered migrations and schema-version tracking. | Fresh DB migrates to latest; migrations run exactly once; current version is inspectable. | ENV-03-T01 | Fresh DB + repeat migration tests | P0 | SDD §18 |
| ENV-03-T03 | DevEx | Add DB developer commands | Add pnpm scripts for migrate, reset, inspect/path print, and create disposable test DB. | Commands are documented and work on a clean checkout without manual SQL steps. | ENV-03-T02 | CLI smoke tests | P0 | SDD §18, §30 |
| ENV-03-T04 | Backend | Define transaction helper | Create a reusable transaction boundary abstraction for gameplay commands and AdvanceDay commits. | A forced failure rolls back all writes in an integration test. | ENV-03-T01 | Rollback integration test | P0 | SDD §18, §23 |

## ENV-04 — Automated test foundation

**Story:** As a developer, I need fast test layers and CI before simulation code exists so every system is born testable.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| ENV-04-T01 | QA | Configure TypeScript unit/integration test runner | Set up Vitest/Jest-class runner with coverage, test aliases, and deterministic test environment. | `pnpm test` runs locally and fails non-zero on failure; coverage output is generated. | ENV-01-T03 | Self-test/smoke test | P0 | SDD §21 |
| ENV-04-T02 | QA | Create real-SQLite test harness | Create disposable SQLite databases per test/suite with migrations automatically applied. | Tests can create isolated DBs in parallel/serial safely; cleanup is automatic. | ENV-03-T02, ENV-04-T01 | Repository integration smoke test | P0 | SDD §21 |
| ENV-04-T03 | QA | Configure Playwright E2E harness | Set up E2E against the dev web shell and/or packaged desktop-compatible workflow. | A smoke test launches the app, navigates to a screen, and asserts visible content. | ENV-02-T04 | E2E smoke test | P0 | SDD §21 |
| ENV-04-T04 | QA | Create invariant test framework | Create a registry/runner for global domain invariants that can run in automated tests and Simulation Lab. | At least one intentional invalid fixture fails with a precise invariant report. | ENV-04-T01 | Invariant framework tests | P0 | SDD §21 Core Invariants |
| ENV-04-T05 | QA | Create deterministic RNG service | Implement seeded RNG and prohibit direct uncontrolled simulation randomness. | Same seed produces same sequence; derived stream API exists; direct randomness use is linted/review-blocked where practical. | ENV-01-T03 | RNG deterministic unit tests | P0 | SDD §13 |
| ENV-04-T06 | DevEx | Add lint, format, typecheck and test aggregate scripts | Provide one command for local preflight validation. | `pnpm check` (or equivalent) runs lint, formatting check, typecheck, unit/integration tests in documented order. | ENV-04-T01 | CI execution | P0 | SDD §30 |

## ENV-05 — CI and diagnostics

**Story:** As a team, we need every change automatically validated and diagnosable.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| ENV-05-T01 | DevOps | Create CI pipeline | Run install, lint, typecheck, unit/integration tests, migrations, and E2E smoke on supported environment. | Pull-request CI is reproducible and fails on any required quality gate. | ENV-04-T06, ENV-03-T02 | CI self-validation | P0 | SDD §21 |
| ENV-05-T02 | Backend | Create structured development logger | Add structured logs with campaign/day/entity/replay context fields. | A simulation error log can include campaign ID, day, system phase, entity IDs and seed/replay context. | ENV-01-T03 | Logger unit tests | P1 | SDD §23 |
| ENV-05-T03 | QA | Add test artifact retention | Configure CI to retain failure logs, screenshots, traces, and DB fixtures where appropriate. | Failed E2E/scenario jobs expose enough artifacts to reproduce the failure. | ENV-05-T01 | Forced-failure CI verification | P1 | SDD §21, §23 |

## ENV-06 — Scenario framework bootstrap

**Story:** As a developer, I need personas-like reusable scenarios from the beginning so no feature requires tedious manual setup.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| ENV-06-T01 | QA | Create scenario definition interface | Define scenario metadata, seed, builder callback/data, expected invariants, tags, and optional run conditions. | A scenario can be registered, listed, built into an isolated campaign, reset, and run under a fixed seed. | ENV-04-T02, ENV-04-T05 | Scenario framework unit tests | P0 | SDD §21 Scenario Library |
| ENV-06-T02 | QA | Create scenario builders/factories | Add deterministic builders for campaign, country, region, sector, person, formation, inventory, company, and operation placeholders. | Builders create valid minimal entities and can override only relevant fields. | ENV-06-T01 | Builder/invariant tests | P0 | SDD §21, §26 |
| ENV-06-T03 | Frontend | Create Simulation Lab shell | Build dev-only page listing registered scenarios and exposing Load, Reset, Advance 1 Day, Advance N Days, seed override, and invariant-run controls. | A placeholder scenario can be loaded/reset and controls invoke the application layer without direct DB mutation. | ENV-02-T04, ENV-06-T01 | Simulation Lab E2E smoke | P0 | SDD §21, §25 |
| ENV-06-T04 | QA | Create baseline EmptyWorld scenario | Create the first minimal valid scenario used for environment and future regression tests. | Scenario loads through UI and programmatically; invariant check passes; same seed yields same state. | ENV-06-T02 | Scenario regression test | P0 | SDD §21 |

# EPIC-01 — Campaign, World & Time Foundation

Implement the persistent campaign clock, countries, geography, sectors/targets, IDs, and core world queries.

## WORLD-01 — Campaign lifecycle

**Story:** As a player, I can create, save, load, and advance a persistent campaign.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| WORLD-01-T01 | Backend | Create Campaign entity and persistence | Add stable ID, root seed, current date/day, build/schema/simulation version and status. | Campaign round-trips through SQLite without identity/version loss. | ENV-03-T02, ENV-04-T05 | Unit + repository integration | P0 | SDD §5, §18 |
| WORLD-01-T02 | Backend | Implement create campaign command | Create the root campaign and initial metadata transactionally. | Create returns a usable campaign; duplicate/invalid creation fails cleanly. | WORLD-01-T01 | Command tests | P0 | SDD §19 |
| WORLD-01-T03 | Backend | Implement campaign load/save metadata | Expose campaign list/load metadata and validate schema/version before play. | Valid saves load; invalid/unsupported saves report actionable errors. | WORLD-01-T01 | Integration tests | P0 | SDD §18, §23 |
| WORLD-01-T04 | Frontend | Build campaign start/load shell | Provide minimal New Campaign / Load Campaign UI. | E2E can create, close/reopen, and load a campaign. | WORLD-01-T02, WORLD-01-T03 | E2E | P1 | SDD §27 |

## WORLD-02 — World geography

**Story:** As the simulation, I need countries, regions, sectors, connections, and targets to express operational geography.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| WORLD-02-T01 | Backend | Create Country entity and persistence | Persist country identity, player/enemy ownership, government link placeholders, and procurement funds field. | Countries round-trip and remain campaign-scoped. | WORLD-01-T01 | Unit + integration | P0 | SDD §5 |
| WORLD-02-T02 | Backend | Create Region and Sector entities | Persist political owner, parent region, terrain, connections, defensive preparation, and status fields. | Valid region/sector graph loads; orphaned/cross-campaign references are rejected. | WORLD-02-T01 | Integration + invariant | P0 | SDD §5 |
| WORLD-02-T03 | Backend | Create strategic Target entity | Support City/Base/Port/Airfield/TransportHub/IndustrialSite types with sector location. | Targets can be queried by sector/type and preserve functional metadata. | WORLD-02-T02 | Unit + integration | P1 | GDD world/targets; SDD §5 |
| WORLD-02-T04 | Backend | Implement geography connection model | Represent allowed movement/logistics adjacency between sectors/regions. | Invalid self/cross-campaign edges rejected; traversal query works. | WORLD-02-T02 | Invariant + query tests | P0 | SDD §5 |
| WORLD-02-T05 | QA | Create BorderCrisis geography scenario | Build two countries with 3–5 regions and useful border/target layout. | Scenario passes invariants and supports later movement/war stories. | WORLD-02-T03, WORLD-02-T04 | Scenario regression | P1 | SDD §1 |

## WORLD-03 — Simulation time

**Story:** As the game, I need an explicit Command Phase / Advance Day clock.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| WORLD-03-T01 | Backend | Create game clock service | Represent campaign date/day and command/simulation phase without real-time ticking. | Time changes only through simulation command; phase transitions are valid. | WORLD-01-T01 | Unit tests | P0 | GDD Daily Turn; SDD §13 |
| WORLD-03-T02 | Backend | Create initial AdvanceDay orchestrator shell | Implement ordered phase registry with no-op phases and deterministic seed context. | AdvanceDay runs phases in declared order and increments day exactly once on success. | WORLD-03-T01, ENV-04-T05, ENV-03-T04 | Unit + integration | P0 | SDD §13 |
| WORLD-03-T03 | QA | Add failed-day rollback regression | Force one phase to throw and verify the campaign remains at pre-day state. | No partial authoritative mutations commit and day does not increment. | WORLD-03-T02 | Integration regression | P0 | SDD §23 |
| WORLD-03-T04 | Frontend | Add Advance Day control and phase lock | Expose Advance Day only in Command Phase and prevent conflicting player commands during simulation execution. | E2E shows one-day increment and returns to Command Phase. | WORLD-03-T02 | E2E | P1 | GDD Daily Turn |

# EPIC-02 — Personnel, Careers & Formations

Implement persistent individual service members, command positions, hierarchy, training-ready assignments, and formation summaries.

## PERS-01 — Persistent people

**Story:** As the game, every service member is a persistent inspectable person.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PERS-01-T01 | Backend | Create Person entity/schema | Implement MVP identity, age, career track, rank, skills, health/status, experience and timestamps. | Person persists and validates ranges/status. | WORLD-01-T01 | Unit + integration | P0 | SDD §5, §11 |
| PERS-01-T02 | Backend | Create person repository/search | Support ID lookup and filters for status, career, rank, assignment and name. | Queries return campaign-scoped stable results. | PERS-01-T01 | Repository tests | P1 | SDD §19 |
| PERS-01-T03 | Frontend | Build Personnel list/detail read models | Expose roster/search and persistent person detail with status/history placeholders. | Person can be found and opened by ID/name. | PERS-01-T02 | Read-model tests + E2E | P1 | SDD §20 |
| PERS-01-T04 | QA | Add personnel lifecycle invariants | Dead/retired cannot occupy active positions; conflicting primary assignments prohibited. | Invalid fixtures fail exact invariant checks. | PERS-01-T01, ENV-04-T04 | Invariant tests | P0 | SDD §21 |

## PERS-02 — Formation hierarchy

**Story:** As military leadership, I can inspect a real hierarchy built from persistent people and formations.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PERS-02-T01 | Backend | Create Formation entity/schema | Support Squad, Platoon, Company, Battalion and optional container type with parent/location/leader. | Formations persist and validate allowed parent-child relationships. | PERS-01-T01, WORLD-02-T02 | Integration | P0 | SDD §5, §11 |
| PERS-02-T02 | Backend | Implement formation hierarchy service | Add/remove child formations and detect self/cycles/incompatible hierarchy. | Cycles/self containment impossible; moves update both relationships transactionally. | PERS-02-T01 | Unit + invariant | P0 | SDD §21 |
| PERS-02-T03 | Backend | Implement personnel assignment service | Assign people to squad/roles and leaders to command positions. | One active primary assignment enforced; unavailable personnel rejected. | PERS-02-T01 | Unit + integration | P0 | SDD §11 |
| PERS-02-T04 | Backend | Create formation aggregation read model | Compute descendant personnel counts, readiness inputs, leader, status, location, and inventory placeholders. | Higher formation summary derives from children without duplicate authoritative roster. | PERS-02-T02, PERS-02-T03 | Unit/read-model tests | P1 | SDD §7, §11 |
| PERS-02-T05 | Frontend | Build Military formation tree/detail shell | Render hierarchy and selectable formation detail. | E2E navigates Battalion → Company → Platoon → Squad/person. | PERS-02-T04 | E2E | P1 | SDD §20 |
| PERS-02-T06 | QA | Create PeacefulSmallArmy scenario | Build valid battalion-scale hierarchy with named persistent people. | Scenario loads in Military/Personnel screens and passes invariants. | PERS-02-T03, ENV-06-T02 | Scenario regression | P0 | SDD §21 |

## PERS-03 — Promotion and command appointments

**Story:** As military leadership, qualified people can progress and fill command roles.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PERS-03-T01 | Backend | Create rank/qualification configuration | Define MVP enlisted/officer ranks and minimum command-role compatibility in data. | Rules are centralized and testable; no UI hard-coded rank ordering. | PERS-01-T01 | Unit tests | P1 | SDD TBD rank naming |
| PERS-03-T02 | Backend | Implement promote person command | Validate eligibility/vacancy policy inputs and append promotion event. | Valid promotion updates rank/history; invalid promotion returns reason. | PERS-03-T01 | Unit + integration | P1 | SDD §19 |
| PERS-03-T03 | Backend | Implement appoint formation commander command | Assign eligible officer/person to formation command slot. | Old/new appointment state and history remain consistent. | PERS-03-T01, PERS-02-T03 | Integration + invariant | P1 | GDD commander/person model |
| PERS-03-T04 | Frontend | Add promotion/appointment controls | Expose minimal eligible actions on person/formation views. | E2E performs a valid appointment and sees updated hierarchy. | PERS-03-T02, PERS-03-T03 | E2E | P2 | SDD §20 |

# EPIC-03 — Training & Replacement Pipeline

Implement basic and officer training, standards, capacity, graduation, failure, and assignment/replacement behavior.

## TRAIN-01 — Training programs

**Story:** As military leadership, I can put recruits through timed training with chosen standards.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| TRAIN-01-T01 | Backend | Create TrainingFacility/Program entities | Represent capacity, program type, duration, standard and trainees. | Capacity and enrollment constraints validate. | PERS-01-T01 | Unit + integration | P1 | GDD Training; SDD §11 |
| TRAIN-01-T02 | Backend | Implement start training command | Enroll eligible recruits while reserving facility capacity. | Overcapacity/ineligible enrollment rejected; valid enrollment persists. | TRAIN-01-T01 | Command tests | P1 | SDD §19 |
| TRAIN-01-T03 | Backend | Implement daily training progression | Advance training in AdvanceDay and resolve pass/fail/skill gains deterministically. | Fixed seed reproduces graduation results; facility capacity frees on completion. | TRAIN-01-T02, WORLD-03-T02 | Simulation tests | P1 | SDD §13 |
| TRAIN-01-T04 | Frontend | Build training management panel | Show facility capacity, trainees, days remaining, standard and outcomes. | E2E starts training and advances to graduation. | TRAIN-01-T03 | E2E | P2 | SDD §20 |
| TRAIN-01-T05 | QA | Add recruit-to-graduate scenario | Fixture proves recruit → train → graduate/fail lifecycle. | Scenario batch runs are deterministic and invariant-safe. | TRAIN-01-T03 | Scenario regression | P1 | Worked scenario |

## TRAIN-02 — Replacement assignment

**Story:** As the military, trained personnel can fill real formation vacancies without destroying cohesion/history.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| TRAIN-02-T01 | Backend | Create vacancy/replacement pool model | Represent compatible open positions and unassigned trained replacements. | Vacancies derive from formation composition; pool is campaign/country scoped. | PERS-02-T03, TRAIN-01-T03 | Unit tests | P2 | GDD Formation assignment |
| TRAIN-02-T02 | Backend | Implement replacement assignment policy | Prioritize understrength formations using operational priority, compatibility and geography without auto-rebalancing everything. | Policy produces explainable deterministic choices for fixed state/seed. | TRAIN-02-T01 | Unit + scenario | P2 | GDD replacement philosophy |
| TRAIN-02-T03 | Backend | Implement consolidation command | Allow authorized understrength formation consolidation while retaining historical formation records. | Transferred personnel/equipment remain accounted for; dissolved formation becomes inactive, not deleted. | TRAIN-02-T01 | Integration + invariant | P2 | GDD consolidation |

# EPIC-04 — Equipment, Inventory & Resource Accounting

Implement item definitions, compatibility, local inventories, condition-ready counts, and conservation invariants.

## INV-01 — Item catalog and compatibility

**Story:** As the simulation, equipment and consumables must be typed and compatible rather than generic points.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| INV-01-T01 | Backend | Create ItemType/ItemModel configuration | Define Rifle, RifleAmmo, MachineGun, MGAmmo, Truck, Fuel, GeneralSupplies and optional armored/artillery placeholders. | Catalog is data-driven and stable IDs are used in persistence. | ENV-01-T03 | Unit tests | P0 | SDD §1, Equipment |
| INV-01-T02 | Backend | Implement compatibility rules | Model ammo→weapon and fuel/resource compatibility. | Compatible pairs pass; incompatible consumption/transfer fails with typed reason. | INV-01-T01 | Unit/property tests | P0 | GDD equipment compatibility |
| INV-01-T03 | Backend | Create Inventory entity/schema | Support owner/location, item quantities, reserved quantities and condition/status fields as required. | Inventory round-trips; negative/reserved-over-available state rejected. | INV-01-T01 | Integration + invariant | P0 | SDD §5, §10 |
| INV-01-T04 | Backend | Implement inventory transfer primitives | Atomically reserve, release, debit and credit quantities with audit references. | No transfer can duplicate/loss material absent explicit event/loss. | INV-01-T03 | Unit + integration | P0 | SDD §10 |
| INV-01-T05 | QA | Implement global material conservation checker | Reconcile selected item totals across company stock, reservations, shipments, depots and units plus explicit production/loss. | Known balanced world passes; injected duplication/loss fails with diagnostic. | INV-01-T04, ENV-04-T04 | Invariant/property tests | P0 | SDD §21 |

## INV-02 — Formation inventory/readiness

**Story:** As military leadership, I can see what a unit physically has and whether it is usable.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| INV-02-T01 | Backend | Attach local inventory to formations/facilities | Create explicit inventory ownership for squads/formations/bases/depots. | Queries identify source/location/owner and prevent multi-owner ambiguity. | INV-01-T03, PERS-02-T01 | Integration | P1 | SDD §10 |
| INV-02-T02 | Backend | Create ammo/fuel readiness derived summaries | Compute percentages/shortages from compatible assigned equipment and local inventory. | Readiness is derived and rebuildable; no stale authoritative percentage. | INV-02-T01, INV-01-T02 | Unit tests | P1 | SDD §7 |
| INV-02-T03 | Frontend | Render formation inventory/readiness | Show quantities and shortages in Military detail. | E2E sees inventory changes after transfer/resupply. | INV-02-T02 | E2E | P2 | SDD §20 |

# EPIC-05 — Defense Industry, Procurement & Commercial Shipping

Implement persistent region-based suppliers, product lines, funds, immediate fulfillment, FIFO Work Orders, partial shipment, production, and safe delivery.

## PROC-01 — Supplier catalog

**Story:** As military leadership, I can inspect suppliers and products before spending procurement funds.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PROC-01-T01 | Backend | Create Company entity/schema | Persist company ID, name, HQ region, operational status and future-extension metadata. | Company persists; HQ references valid region; no future finance simulation required. | WORLD-02-T02 | Integration | P0 | SDD §5, §9 |
| PROC-01-T02 | Backend | Create ProductLine entity/schema | Persist company, item, fixed price, on-hand, max stock, production quantity/interval/progress. | Stock/max/rate constraints validate and are company-specific. | PROC-01-T01, INV-01-T01 | Unit + integration | P0 | SDD §5, §9 |
| PROC-01-T03 | Backend | Implement supplier catalog read model | Query available companies/products, prices, inventory and approximate production metadata. | Player only sees campaign-appropriate suppliers; data matches authoritative state. | PROC-01-T02 | Read-model tests | P1 | SDD §19 |
| PROC-01-T04 | Frontend | Build supplier catalog/detail UI | List suppliers and their products with price/stock/HQ. | E2E can navigate supplier → product and initiate purchase flow. | PROC-01-T03 | E2E | P1 | SDD §20 |

## PROC-02 — Procurement funds and immediate purchase

**Story:** As military leadership, I can spend limited procurement funds on stock that exists now.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PROC-02-T01 | Backend | Implement military procurement funds ledger | Provide country-level available procurement funds with explicit debit/credit transactions. | Funds never go negative; every debit has causal reference. | WORLD-02-T01 | Unit + integration | P0 | SDD §9 |
| PROC-02-T02 | Backend | Implement destination eligibility validator | Validate commercial delivery only to eligible safe military facilities. | Frontline/contested/ineligible destinations rejected; safe depot accepted. | WORLD-02-T02, INV-02-T01 | Unit + scenario | P0 | SDD §9, §10 |
| PROC-02-T03 | Backend | Implement PlacePurchaseOrder command | Validate funds/product/destination, allocate available stock, debit funds, and create immediate shipment atomically. | Purchase cannot partially commit; stock/funds/shipment reconcile. | PROC-02-T01, PROC-02-T02, PROC-01-T02 | Command + SQLite rollback | P0 | SDD §9 |
| PROC-02-T04 | Frontend | Build purchase flow | Allow quantity/destination selection and show immediate/backordered split before confirmation. | E2E purchase reflects funds and stock changes. | PROC-02-T03 | E2E | P1 | SDD §20 |

## PROC-03 — FIFO Work Orders

**Story:** As military leadership, shortages become transparent persistent Work Orders rather than disappearing demand.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PROC-03-T01 | Backend | Create WorkOrder schema/domain model | Persist original, remaining, ready, shipped, queue sequence, customer, product line, destination and status. | Original quantity immutable; quantity relationships validate. | PROC-02-T03 | Unit + integration | P0 | SDD §5, §8, §9 |
| PROC-03-T02 | Backend | Implement FIFO queue allocator | Allocate completed production to oldest eligible outstanding WorkOrder before general stock. | Multiple orders fill strictly by queue sequence under fixed state. | PROC-03-T01 | Unit/property tests | P0 | SDD §9 |
| PROC-03-T03 | Backend | Integrate purchase shortage with WorkOrder creation | Unfilled purchase quantity creates one queue entry preserving request context. | 750/1000 purchase creates 750 shipment + 250 WorkOrder without duplication. | PROC-03-T01, PROC-02-T03 | Integration | P0 | SDD §9 |
| PROC-03-T04 | Frontend | Build WorkOrder queue view | Show requested, remaining, ready, shipped, queue position/status and destination. | UI accurately updates after production and shipment. | PROC-03-T03 | Read-model + E2E | P1 | SDD §20 |
| PROC-03-T05 | QA | Create CompanyBacklog scenario | Supplier has 750 rifles; player requests 1,000; remaining 250 queues. | Scenario loads to exact expected stock/shipment/order state. | PROC-03-T03, ENV-06-T02 | Scenario regression | P0 | SDD §21 |

## PROC-04 — Continuous company production

**Story:** As the world advances, supplier production continuously fills demand then replenishes stock.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PROC-04-T01 | Backend | Implement ProductLine production clock | Accumulate/complete production deterministically according to configured interval semantics. | Fixed seed/state yields same production; max-stock halt respected. | PROC-01-T02, WORLD-03-T02 | Unit + simulation | P0 | SDD §9, TBD interval semantics |
| PROC-04-T02 | Backend | Prioritize WorkOrders over shelf inventory | Route each completed production batch to oldest outstanding WorkOrder; replenish on-hand only with no demand. | Queue always wins over stock replenishment. | PROC-04-T01, PROC-03-T02 | Unit/property tests | P0 | SDD §9 |
| PROC-04-T03 | Backend | Integrate production into AdvanceDay phase | Run production at the documented deterministic phase and emit production/allocation events. | Day trace shows production before downstream reporting; rollback is safe. | PROC-04-T02, WORLD-03-T02 | Simulation integration | P0 | SDD §13 |
| PROC-04-T04 | QA | Add production saturation scenarios | Cover empty queue/max stock, queued demand, multiple FIFO orders, and resumed stock replenishment. | All scenarios pass quantity/conservation invariants. | PROC-04-T03 | Scenario regression | P1 | SDD §21 |

## PROC-05 — Partial Work Order shipment

**Story:** As military leadership, I can ship ready goods before an order is fully produced without losing queue priority.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PROC-05-T01 | Backend | Implement RequestPartialWorkOrderShipment command | Create shipment from ready reserved quantity, decrement ready/remaining, increment shipped, preserve ID/queue/original quantity. | 200 of 250 can ship; order remains same queue position with 50 remaining. | PROC-03-T02 | Unit + integration | P0 | SDD §8, §9 |
| PROC-05-T02 | Frontend | Add partial shipment action to WorkOrder UI | Expose available-ready quantity and destination validation. | E2E ships partial quantity and UI shows 0 ready / 50 remaining. | PROC-05-T01 | E2E | P1 | SDD §20 |
| PROC-05-T03 | QA | Create PartialWorkOrderShipment regression scenario | Encode canonical 250 → 200 shipped → 50 remaining case. | Repeated day advancement never requeues or double-counts shipped goods. | PROC-05-T01 | Scenario regression + invariant | P0 | SDD §21 |

## PROC-06 — Commercial shipments

**Story:** As military leadership, purchased goods physically take time to arrive at a safe facility.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PROC-06-T01 | Backend | Create Shipment entity/schema | Persist commercial/military type, source, destination, cargo, departure, ETA/progress and status. | Cargo references reserved/debited material exactly once. | INV-01-T04 | Integration | P0 | SDD §5, §8, §10 |
| PROC-06-T02 | Backend | Implement commercial dispatch | Convert allocated stock/ready WorkOrder quantity into an in-transit commercial shipment. | Source stock/reservation and shipment cargo reconcile atomically. | PROC-06-T01, PROC-02-T02 | Integration | P0 | SDD §9 |
| PROC-06-T03 | Backend | Advance commercial shipments daily | Progress ETA and deliver cargo into destination inventory when eligible. | Delivered cargo credits exact amount; shipment becomes terminal; no repeat delivery. | PROC-06-T02, WORLD-03-T02 | Simulation tests | P0 | SDD §13 |
| PROC-06-T04 | Backend | Handle supplier HQ safety state | Define MVP behavior when HQ becomes contested/unsafe: block new dispatch and expose status; preserve in-progress shipment policy explicitly. | Scenario behavior is deterministic and documented; no silent disappearance. | PROC-06-T02, WORLD-02-T02 | Scenario + unit | P1 | SDD TBD HQ contested |
| PROC-06-T05 | QA | Create SupplierHQContested scenario | Fixture validates blocked/new shipment behavior when HQ safety changes. | Scenario exposes expected catalog/order/shipment state and passes invariants. | PROC-06-T04 | Scenario regression | P1 | SDD §21 |

# EPIC-06 — Military Logistics & Resupply

Implement depots, military shipments, throughput/travel time, local consumption and explicit Resupply Orders.

## LOG-01 — Military transfer network

**Story:** As military leadership, material can move from safe depots toward formations through military logistics.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| LOG-01-T01 | Backend | Create logistics node/route read model | Use facilities/sector connections to derive valid source→destination military paths for MVP. | Reachable/unreachable outcomes are deterministic and explainable. | WORLD-02-T04, INV-02-T01 | Unit tests | P1 | SDD §10 |
| LOG-01-T02 | Backend | Implement military shipment command | Transfer inventory into a military shipment with source, destination, quantity, travel time and throughput validation. | Source cannot overship; invalid route rejected; cargo conserved. | PROC-06-T01, LOG-01-T01 | Integration | P1 | SDD §10 |
| LOG-01-T03 | Backend | Advance military shipments daily | Progress delivery and credit unit/facility inventory. | No repeated delivery; disconnected/delayed state follows MVP policy. | LOG-01-T02, WORLD-03-T02 | Simulation tests | P1 | SDD §13 |
| LOG-01-T04 | Frontend | Build Logistics shipment view | Show inbound/outbound shipments, ETA, source, destination and cargo. | E2E traces an item from depot to formation. | LOG-01-T03 | E2E | P2 | SDD §20 |

## LOG-02 — Resupply Orders

**Story:** As military leadership, resupply is an explicit operational action using actual supplies.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| LOG-02-T01 | Backend | Add Resupply Order action/parameters | Define target formation, desired item quantities/source preference and status semantics. | Order validates compatible target/resources and uses standard Order state machine. | OPS-01-T04 | Unit tests | P1 | GDD Resupply is an Order |
| LOG-02-T02 | Backend | Implement auto-source selection | Choose eligible source by availability, compatibility, route and simple reserve rules. | Choice is deterministic/explainable; impossible resupply reports deficit. | LOG-01-T01 | Unit/scenario | P2 | GDD Logistics |
| LOG-02-T03 | Backend | Integrate resupply execution with military shipments | Active Resupply Order creates/awaits military shipment and completes on delivery criteria. | Order does not complete before required goods arrive. | LOG-02-T01, LOG-02-T02, LOG-01-T03 | System integration | P1 | SDD §13 |
| LOG-02-T04 | QA | Create AmmoShortage/Resupply scenario | Formation begins low ammo with reachable depot and active operation. | Scenario proves shortage → order → shipment → local inventory recovery. | LOG-02-T03 | Scenario regression | P1 | SDD §21 |

## LOG-03 — Disconnected supply

**Story:** As the simulation, a formation without a route must consume local cargo and become constrained.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| LOG-03-T01 | Backend | Implement daily supply consumption hooks | Consume configured ammo/fuel/general supplies from local inventory for applicable actions. | Consumption never exceeds available and produces shortage state/events. | INV-02-T01, WORLD-03-T02 | Unit + simulation | P1 | SDD §10 |
| LOG-03-T02 | Backend | Implement route-loss shortage behavior | When no valid route exists, prevent normal resupply and expose local-days/shortage state. | Disconnected unit does not magically receive supply. | LOG-01-T01, LOG-03-T01 | Scenario tests | P2 | GDD pockets |
| LOG-03-T03 | QA | Create EncircledBattalion scenario | Battalion has finite local supplies and severed route. | Repeated days visibly drain inventory and invariant checks remain clean. | LOG-03-T02 | Scenario + soak | P2 | SDD §21 |

# EPIC-07 — Government, Leaders & Directives

Implement narrow government authority, leader tendencies, measurable Directives and causal issue/completion state.

## GOV-01 — Government and leader

**Story:** As the campaign, a government/leader exists separately from military command.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| GOV-01-T01 | Backend | Create Government and Leader entities | Persist leader tendencies and country government link. | Leader data is campaign-scoped and available to Directive/peace logic. | WORLD-02-T01 | Integration | P1 | GDD Government/Leaders |
| GOV-01-T02 | Backend | Create leader tendency configuration | Represent MVP aggressive/cautious/proud/pragmatic etc. as numeric tendencies used by decision scoring. | Tendencies are data-driven, bounded and inspectable. | GOV-01-T01 | Unit tests | P2 | GDD leader personality |

## GOV-02 — Strategic Directives

**Story:** As military leadership, I receive a measurable strategic objective rather than tactical micromanagement.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| GOV-02-T01 | Backend | Create Directive entity/schema | Persist objective type/parameters, causal reason, urgency, status, issued/completed day. | Directive condition is machine-evaluable and history-preserving. | GOV-01-T01, WORLD-02-T03 | Integration | P0 | SDD §5 |
| GOV-02-T02 | Backend | Implement directive objective evaluators | Implement MVP evaluators such as establish control / reduce organized enemy presence in target sector/region. | Evaluation is pure/deterministic and returns unmet conditions. | GOV-02-T01 | Unit tests | P0 | GDD Directives |
| GOV-02-T03 | Backend | Implement issue directive command/service | Government creates at most one active MVP Directive with causal reason. | Duplicate active issue blocked; issue event/report created. | GOV-02-T01 | Command tests | P1 | SDD §19 |
| GOV-02-T04 | Backend | Evaluate Directive completion in AdvanceDay | Re-evaluate after control/world consequences and mark completed only when objective predicate is true. | Completion occurs in documented phase and emits event/report. | GOV-02-T02, WORLD-03-T02 | Simulation test | P0 | SDD §13 |
| GOV-02-T05 | Frontend | Build Directive summary UI | Show active objective, reason, urgency and measurable completion criteria. | Player can inspect objective from Inbox/Operations shell. | GOV-02-T03 | E2E | P1 | GDD player role |

# EPIC-08 — Orders, Projects & Operations

Implement the core evolving operation-plan mechanic with dependencies, assignments, history, projects, statuses and player revision.

## OPS-01 — Order domain

**Story:** As military leadership, I can issue concrete actions that move through explicit states.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| OPS-01-T01 | Backend | Create Order entity/schema | Persist action, target, formation/resource refs, dependency refs, parameters, priority, status, authority/origin and timestamps. | Order round-trips; status/authority fields cannot contradict. | GOV-02-T01, PERS-02-T01 | Integration | P0 | SDD §5, §8 |
| OPS-01-T02 | Backend | Implement Order state machine | Implement Planned/Blocked/Ready/Active/Stalled/Completed/Failed/Cancelled transitions with validation. | Every allowed transition tested; forbidden transitions return typed error. | OPS-01-T01 | Unit/state-machine tests | P0 | SDD §8 |
| OPS-01-T03 | Backend | Implement Order dependency evaluation | Block/unblock based on required predecessor result and preserve history. | Blocked orders never execute; dependency cycles rejected. | OPS-01-T02 | Unit + invariant | P0 | GDD Operation dependencies |
| OPS-01-T04 | Backend | Implement initial action catalog configuration | Define Recon, Advance, Attack, Hold, Withdraw, Resupply, Rest/Reorganize, Support with action-specific parameter validators. | Unsupported/malformed orders rejected without hard-coded UI rules. | OPS-01-T01 | Unit tests | P0 | SDD §1 |
| OPS-01-T05 | Backend | Create Order transition events/history | Every meaningful state change appends actor/cause/context history. | Plan history can explain why/when a state changed. | OPS-01-T02 | Integration | P1 | GDD evolving checklist |

## OPS-02 — Operation creation and plan

**Story:** As military leadership, I can create an Operation around a Directive and author an evolving checklist of Orders.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| OPS-02-T01 | Backend | Create Operation entity/schema | Persist name, objective/directive ref, commander, assigned formations/resources, status, timestamps. | Operation preserves stable identity and references. | OPS-01-T01 | Integration | P0 | SDD §5, §12 |
| OPS-02-T02 | Backend | Implement CreateOperation command | Validate objective/commander/ownership and create operation transactionally. | Valid operation created; invalid foreign/unavailable commander rejected. | OPS-02-T01, PERS-03-T03 | Command tests | P0 | SDD §19 |
| OPS-02-T03 | Backend | Implement add/reorder/cancel plan item commands | Allow player-authored plan editing while preserving terminal/history entries. | Completed/failed/cancelled history is not deleted; ordering/dependencies remain valid. | OPS-02-T01, OPS-01-T03 | Unit + integration | P0 | GDD Operation plan |
| OPS-02-T04 | Backend | Implement assigned formation/resource reservations | Track planned vs actively committed resources without allowing incompatible active commitments. | Conflicting active allocation rejected; future planned allocation remains visible. | OPS-02-T01 | Invariant + command tests | P1 | GDD natural operation limits |
| OPS-02-T05 | Frontend | Build Operation list/detail shell | Render operation objective, commander, assigned forces/resources and plan checklist with statuses/dependencies/history. | E2E can create operation and add two dependent Orders. | OPS-02-T03 | E2E | P0 | SDD §20 |
| OPS-02-T06 | QA | Create StalledOperation scenario | Initial plan includes Recon → Advance → Secure target with a deterministic stalled Advance. | Scenario renders blocked/delayed downstream plan correctly. | OPS-02-T05 | Scenario regression | P1 | SDD §21 |

## OPS-03 — Projects

**Story:** As military leadership, I can start long-running work that changes the environment.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| OPS-03-T01 | Backend | Create Project entity/state model | Support Build FOB, Defensive Positions, Supply Depot, Repair and Fortify placeholders with target/resources/progress/status. | Project persists and rejects invalid target/resource combinations. | OPS-02-T01 | Unit + integration | P2 | GDD Projects |
| OPS-03-T02 | Backend | Advance Project progress daily | Consume time/resources and produce a completed asset/environment change. | Progress is deterministic; completion applies exactly once. | OPS-03-T01, WORLD-03-T02 | Simulation tests | P2 | SDD §13 |
| OPS-03-T03 | Frontend | Add Project items to Operation plan UI | Display active/completed project alongside Orders/history. | Project state appears in operation timeline and target detail. | OPS-03-T02 | E2E | P3 | GDD Projects |

# EPIC-09 — Commander Authority, Reports & Emergency Actions

Implement commander role assignment, assessments, requests/recommendations, limited emergency authority and next-day reporting.

## CMD-01 — Operation commander

**Story:** As the player, every operation is executed/reported by a real officer.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| CMD-01-T01 | Backend | Implement operation commander eligibility | Validate officer/person availability, rank/command compatibility and assignment. | Invalid commander rejected; commander remains a Person ID. | OPS-02-T01, PERS-03-T01 | Unit tests | P0 | GDD Commander role |
| CMD-01-T02 | Backend | Create commander assessment service | Derive assessment inputs from knowledge, operation state, resources and officer judgment/leadership. | Service produces structured explainable assessment without omniscient UI shortcuts. | CMD-01-T01, EPIC-11 knowledge dependency placeholder | Unit tests | P1 | SDD §16 |
| CMD-01-T03 | Backend | Create resource request/recommendation records | Persist commander request/recommendation tied to operation/report/day. | Requests are partial/quantified and remain historical. | CMD-01-T02 | Integration | P1 | GDD commander requests |

## CMD-02 — Emergency authority

**Story:** As the simulation, commanders can make limited same-day survival decisions when the player cannot intervene.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| CMD-02-T01 | Backend | Define MVP emergency authority rule set | Encode allowed emergency actions and triggering conditions as data/rules. | Rules are explicit/testable; commander cannot expand strategic objective or steal arbitrary resources. | CMD-01-T01, OPS-01-T04 | Unit tests | P0 | GDD Emergency autonomy |
| CMD-02-T02 | Backend | Implement emergency Order insertion | Create an Order with commander origin/emergency flag and triggering event; insert into operation history/plan. | Inserted order uses normal state machine and is visible next Command Phase. | CMD-02-T01, OPS-02-T03 | Integration | P0 | SDD §12 |
| CMD-02-T03 | QA | Create EmergencyReinforcement scenario | Enemy counterattack triggers commander emergency reinforcement under allowed authority. | Exact emergency order/report is reproducible under fixed seed. | CMD-02-T02 | Scenario regression | P0 | SDD §21 |

## CMD-03 — Commander reports

**Story:** As military leadership, I learn what happened, what it means, what is needed and what is recommended through reports.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| CMD-03-T01 | Backend | Create Report entity/schema | Persist sender/recipient, operation/day, linked events/entities, structured sections and knowledge timestamps. | Reports remain historical and queryable. | CMD-01-T03 | Integration | P0 | SDD §16 |
| CMD-03-T02 | Backend | Implement template report generator | Generate What Happened / Meaning / Needs / Recommendation from events, knowledge and commander assessment. | No report directly queries hidden enemy truth in presentation stage. | CMD-03-T01, CMD-01-T02 | Unit + snapshot | P0 | SDD §16 |
| CMD-03-T03 | Frontend | Build Inbox list/detail | Show reports/requests/warnings with links to operations/map/entities. | E2E Advance Day produces and opens a report. | CMD-03-T02 | E2E | P0 | GDD Inbox first interaction |

# EPIC-10 — Ground Movement, Detection & Small-Arms Combat

Implement actual squad participation, contact, deterministic combat ticks, suppression/cohesion, casualties, ammo consumption, withdrawal and positional consequences.

## COMBAT-01 — Movement and presence

**Story:** As formations execute Orders, their location/presence changes through valid geography.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| COMBAT-01-T01 | Backend | Implement formation movement primitive | Move eligible formation between connected sectors with order/context validation. | Invalid disconnected movement rejected; location history/event recorded. | WORLD-02-T04, PERS-02-T01 | Unit + integration | P0 | GDD Regions/Sectors |
| COMBAT-01-T02 | Backend | Implement Advance/Withdraw/Hold execution | Connect initial movement actions to active Orders and daily progress. | Movement obeys Order state and cannot occur from blocked/cancelled Orders. | COMBAT-01-T01, OPS-01-T04 | Simulation tests | P0 | SDD §13 |
| COMBAT-01-T03 | Backend | Create sector presence query | Derive meaningful friendly/enemy presence from active formations. | Destroyed/inactive formations excluded; query supports control/contact. | COMBAT-01-T01 | Unit tests | P0 | GDD Control |

## COMBAT-02 — Detection and contact

**Story:** As forces occupy the same operational space, they may detect and contact each other.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| COMBAT-02-T01 | Backend | Create observation/detection model | Compute detection probability/score from presence, activity, terrain, recon and signature using seeded RNG. | Fixed state/seed yields identical result; probability inputs are inspectable. | COMBAT-01-T03, ENV-04-T05 | Unit/statistical | P0 | SDD §14 |
| COMBAT-02-T02 | Backend | Implement Unknown→Detected→Contact state transitions | Persist/derive contact state for opposing formations/squads. | Detection does not automatically imply engagement; invalid backwards state handled by observation age policy. | COMBAT-02-T01 | State-machine tests | P0 | GDD Discovery/contact |
| COMBAT-02-T03 | Backend | Implement engagement eligibility/policy | Use Order/posture to determine whether detected opposing squads actually engage. | Avoid/Defensive/Standard/Aggressive MVP policy behaves as configured. | COMBAT-02-T02, OPS-01-T04 | Unit tests | P1 | GDD Engagement policy |

## COMBAT-03 — Squad combat state

**Story:** As combat begins, squad capability is derived from actual people, leader, equipment and condition.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| COMBAT-03-T01 | Backend | Create SquadCombatSnapshot derivation | Compute active personnel, weapon availability, skill, cohesion, suppression, leadership, ammo and protection inputs. | Snapshot is pure/rebuildable from authoritative state. | PERS-02-T03, INV-02-T02 | Unit/property tests | P0 | SDD §14 |
| COMBAT-03-T02 | Backend | Implement cohesion/suppression state | Represent and update squad suppression/cohesion within bounded ranges and derive fighting/pinned states. | No invalid ranges; recovery/degradation rules deterministic. | COMBAT-03-T01 | Unit tests | P0 | SDD §14 |
| COMBAT-03-T03 | Backend | Implement terrain/defensive protection derivation | Translate sector terrain/defensive preparation/posture into protection/exposure factors. | Higher prepared defense never accidentally reduces protection absent documented factor. | WORLD-02-T02 | Unit/property tests | P0 | GDD Terrain/Defense |

## COMBAT-04 — Combat tick resolution

**Story:** As the simulation, small-arms engagements produce pressure, casualties and position effects without HP-bar abstraction.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| COMBAT-04-T01 | Backend | Implement effective outgoing fire calculation | Centralize prototype formula using active personnel, weapons, skill, cohesion, suppression, ammo, leadership and bounded RNG. | Formula inputs/coefficients are config-driven and traceable; no magic numbers scattered. | COMBAT-03-T01, COMBAT-03-T02 | Unit/property tests | P0 | SDD §14 |
| COMBAT-04-T02 | Backend | Implement incoming suppression calculation | Convert effective fire/exposure into probabilistic suppression separately from casualties. | Suppression can occur with zero casualties; cover modifies expected behavior. | COMBAT-04-T01, COMBAT-03-T03 | Unit/statistical | P0 | SDD §14 |
| COMBAT-04-T03 | Backend | Implement casualty expectation/roll | Convert incoming fire/exposure/lethality into low-frequency probabilistic KIA/WIA outcome appropriate to tick duration. | Casualties never exceed eligible participants; distributions are tunable/reproducible. | COMBAT-04-T01, COMBAT-03-T03 | Unit/statistical | P0 | SDD §14 |
| COMBAT-04-T04 | Backend | Attribute casualties to actual personnel | Select eligible people from participating squads and update health/status/history after aggregate result. | Each casualty maps to one actual person; dead cannot continue participating. | COMBAT-04-T03, PERS-01-T04 | Integration + invariant | P0 | GDD Combat attribution |
| COMBAT-04-T05 | Backend | Consume actual compatible ammunition | Debit squad/formation local ammo based on aggregate shots/counters. | Consumption cannot exceed available; zero ammo degrades fire appropriately. | COMBAT-04-T01, INV-01-T02 | Unit + conservation | P0 | SDD §14 |
| COMBAT-04-T06 | Backend | Implement withdrawal/break evaluation | Evaluate viability from casualties, cohesion, suppression, ammo, leadership, route and Order. | Squad can remain fighting, pin, withdraw or become surrender candidate; behavior is seeded/explainable. | COMBAT-04-T02, COMBAT-04-T03 | Unit/scenario | P1 | GDD Engagement ending |
| COMBAT-04-T07 | Backend | Implement positional progress result | Translate pressure/behavior into local advance/stall/retreat consequences without separate victory-point roll. | Position changes only when engagement conditions permit. | COMBAT-04-T06 | Unit/scenario | P1 | GDD Three combat outputs |

## COMBAT-05 — Engagement lifecycle

**Story:** As combat persists, engagements can span internal ticks and days and terminate coherently.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| COMBAT-05-T01 | Backend | Create Engagement entity/schema | Persist sector, participants, start/end, status and aggregated effects/history refs. | Engagement persists without duplicating authoritative formation/person state. | COMBAT-02-T03 | Integration | P0 | SDD §5 |
| COMBAT-05-T02 | Backend | Implement internal combat tick loop | Run configured sub-day ticks for active engagements inside AdvanceDay with stable RNG streams. | Same commands/state/seed reproduce engagement result; tick count configurable. | COMBAT-05-T01, COMBAT-04-T07 | Simulation tests | P0 | SDD §13, §14 |
| COMBAT-05-T03 | Backend | Implement engagement termination | End on withdrawal, inability to contest, separation, collapse/surrender condition or day boundary as defined. | No zombie engagements; terminal state/event generated once. | COMBAT-05-T02 | Unit + simulation | P0 | GDD Engagement ending |
| COMBAT-05-T04 | QA | Create BasicFirefight scenario | Equal small-arms squads in open terrain with known seed. | Single and batch runs expose KIA/WIA, suppression, duration, ammo and outcome. | COMBAT-05-T02 | Scenario regression | P0 | SDD §21 |
| COMBAT-05-T05 | QA | Create DefendedPosition scenario | Attackers face equivalent defenders with prepared defense. | Batch distribution shows defensive preparation improves defender outcome materially. | COMBAT-05-T02, COMBAT-03-T03 | Statistical scenario | P0 | SDD §21 |
| COMBAT-05-T06 | QA | Create LowAmmoFirefight scenario | One side begins materially ammo constrained. | Batch results demonstrate lower sustained fire/greater withdrawal pressure without invariant failures. | COMBAT-05-T02, COMBAT-04-T05 | Statistical scenario | P1 | SDD §21 |

## COMBAT-06 — Statistical combat lab

**Story:** As designers/engineers, we can tune combat using distributions rather than anecdotal manual play.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| COMBAT-06-T01 | QA | Build headless batch simulation runner | Run a named combat scenario N times across controlled seeds without rendering UI. | Can run at least 10,000 lightweight firefights and return aggregate metrics. | COMBAT-05-T04, ENV-06-T01 | Performance + correctness | P0 | SDD §21 |
| COMBAT-06-T02 | QA | Create combat metrics output | Aggregate KIA/WIA, suppression, ammo, engagement duration, withdrawal/surrender and positional result. | Metrics export in machine-readable and readable form. | COMBAT-06-T01 | Unit + snapshot | P0 | SDD §21 |
| COMBAT-06-T03 | Frontend | Expose batch combat results in Simulation Lab | Allow scenario, iteration count and seed strategy selection and show summary distribution. | Developer can compare open vs defended vs low-ammo scenarios without manual setup. | COMBAT-06-T02, ENV-06-T03 | Simulation Lab E2E | P1 | SDD §21 |

# EPIC-11 — Territorial Control, Knowledge & Strategic Map

Implement derived control, truth/knowledge separation, perfect-knowledge adapter for MVP1, and player-facing map read models.

## CTRL-01 — Sector and region control

**Story:** As the game, control emerges from sustainable meaningful presence rather than a battle victory flag.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| CTRL-01-T01 | Backend | Implement sector control derivation | Calculate Friendly/Enemy/Contested/Uncontrolled from valid meaningful presence using configurable prototype thresholds. | Tiny invalid presence cannot flip control; opposing meaningful presence yields contested. | COMBAT-01-T03 | Unit/property tests | P0 | GDD Control |
| CTRL-01-T02 | Backend | Implement region control summary | Aggregate sector/target control semantically into region summary without overwriting political ownership. | Ownership and military control remain distinct. | CTRL-01-T01 | Unit tests | P1 | GDD Political ownership vs control |
| CTRL-01-T03 | Backend | Integrate control recompute in AdvanceDay | Run after movement/combat and before Directive completion/report generation. | Directive sees current derived control for same completed day. | CTRL-01-T01, GOV-02-T04 | Simulation integration | P0 | SDD §13 |

## KNOW-01 — Knowledge model

**Story:** As the architecture, player-facing enemy information must pass through a knowledge layer.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| KNOW-01-T01 | Backend | Create KnowledgeRecord model/repository | Persist observer, subject, estimate payload, confidence, observed/updated time and source references. | Knowledge is separate from enemy truth and queryable by observer. | WORLD-02-T01 | Integration | P0 | SDD §5, §6 |
| KNOW-01-T02 | Backend | Implement PerfectKnowledgeAdapter | For MVP1, mirror allowed truth into 100%-confidence knowledge while preserving the abstraction boundary. | UI can disable direct enemy-truth access and still show complete information. | KNOW-01-T01 | Unit/integration | P0 | SDD §6 |
| KNOW-01-T03 | QA | Create truth-vs-knowledge invariant/test rules | Prevent enemy presentation/read models from depending directly on truth repositories where architectural enforcement is practical. | A deliberate direct access violation is caught by package boundary/lint/test or code review rule. | KNOW-01-T02 | Architecture test | P1 | SDD §3, §6 |

## MAP-01 — Strategic map

**Story:** As military leadership, I can inspect known geography, control, units, targets and operations.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| MAP-01-T01 | Frontend | Create strategic map read model | Compose regions/sectors/control, friendly formations, enemy KnowledgeRecords, targets and operation overlays. | Enemy values originate from knowledge layer; friendly data is current truth. | CTRL-01-T03, KNOW-01-T02 | Read-model tests | P1 | SDD §20 |
| MAP-01-T02 | Frontend | Build simple SVG/HTML map | Render MVP geography and selectable sectors/targets/formations. | Player can navigate from map entity to related detail; no 3D requirement. | MAP-01-T01 | E2E | P1 | SDD §1, §20 |
| MAP-01-T03 | Frontend | Add uncertainty/staleness presentation fields | Even under perfect knowledge, UI supports confidence/last updated representation for later fog-of-war. | Fields render without special-casing omniscience throughout components. | MAP-01-T01 | Component tests | P2 | SDD §6 |

# EPIC-12 — Events, History & In Memoriam

Implement meaningful immutable historical events, causal references, person/operation histories and casualty archive.

## HIST-01 — Event system

**Story:** As the simulation, meaningful state changes leave durable causal history.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| HIST-01-T01 | Backend | Create Event schema/domain model | Persist campaign day/time slice, type, actor/source, entity refs, operation/order context and structured payload. | Events are append-oriented and queryable by day/type/entity. | WORLD-01-T01 | Integration | P0 | SDD §17 |
| HIST-01-T02 | Backend | Create event append service | Provide one application/domain path for meaningful event recording inside gameplay transactions. | Events share transaction with the state change they explain where required. | HIST-01-T01, ENV-03-T04 | Rollback integration | P0 | SDD §17 |
| HIST-01-T03 | Backend | Create entity/day/type history queries | Support person, formation, operation, war/day filters. | History queries remain performant on representative event volume. | HIST-01-T01 | Repository tests | P1 | SDD §17 |

## HIST-02 — Personnel service history and casualties

**Story:** As the player, a dead or wounded soldier remains an inspectable part of the campaign's history.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| HIST-02-T01 | Backend | Create casualty/death event payloads | Record engagement, formation, cause category, known opposing formation if available, day and wound/death details. | Every KIA/WIA from combat has exactly one linked historical event. | COMBAT-04-T04, HIST-01-T02 | Integration + invariant | P0 | GDD In Memoriam |
| HIST-02-T02 | Backend | Create person history read model | Aggregate training, assignments, promotions, operations, wounds/death and relevant events. | Dead person's detail uses same person identity and remains accessible. | HIST-01-T03, PERS-01-T02 | Read-model tests | P1 | SDD §17 |
| HIST-02-T03 | Frontend | Build In Memoriam/archive view | Filter deceased personnel by war/operation/unit/year/hometown/rank/cause where data exists. | E2E opens deceased person from archive and sees service/death context. | HIST-02-T02 | E2E | P1 | SDD §20 |
| HIST-02-T04 | QA | Create HeavyCasualties scenario | Generate a known engagement with multiple persistent casualties/history entries. | No dead person remains active; archive/person history reconcile with engagement events. | HIST-02-T01 | Scenario regression | P1 | SDD §21 |

## HIST-03 — Operation history

**Story:** As the player, an operation becomes a readable record of planned intent versus actual events.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| HIST-03-T01 | Backend | Create operation timeline read model | Merge Order/Project status transitions, inserted emergency actions, reports and meaningful events chronologically. | Cancelled/failed/completed plan items remain visible with causal context. | OPS-01-T05, CMD-03-T01, HIST-01-T03 | Read-model tests | P1 | GDD evolving checklist |
| HIST-03-T02 | Frontend | Render operation history/timeline | Show plan evolution and linked reports/events on Operation detail. | E2E demonstrates stalled original order plus inserted emergency/revised orders without deleting history. | HIST-03-T01 | E2E | P1 | SDD §20 |

# EPIC-13 — Enemy Military Controller

Implement a simple explainable enemy controller that uses the same commands/resources and can materially disrupt player plans.

## AI-01 — Shared controller command boundary

**Story:** As architecture, human and AI controllers must obey the same domain command rules.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| AI-01-T01 | Architecture | Define Controller interface/application command gateway | Expose legal military commands without direct state mutation. | Both PlayerController and AIController can invoke same validated command services. | OPS-02-T03, COMBAT-01-T02 | Architecture/unit | P0 | SDD AI |
| AI-01-T02 | QA | Add anti-cheat controller invariants | Assert AI cannot create inventory, bypass movement, ignore assignment conflicts or spend player resources. | Intentional cheating controller fixture fails tests. | AI-01-T01, ENV-04-T04 | Invariant tests | P0 | SDD §15 |

## AI-02 — Daily tactical/operational scoring

**Story:** As the enemy, I can choose simple Hold/Advance/Attack/Withdraw/Reinforce/Resupply actions based on my situation.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| AI-02-T01 | Backend | Create AI state assessment | Summarize known threat, objective, readiness, supply, geography and available formations/resources. | Assessment uses AI country's knowledge/resources only. | AI-01-T01, KNOW-01-T01 | Unit tests | P1 | SDD §15 |
| AI-02-T02 | Backend | Implement explainable action scoring | Score limited candidate actions with centralized weights and reason breakdown. | Fixed state gives deterministic ranking; score trace lists contributing factors. | AI-02-T01 | Unit/snapshot | P1 | SDD §15 |
| AI-02-T03 | Backend | Implement AI command issuance phase | Choose legal action(s) and issue through shared gateway during AdvanceDay. | AI command cannot bypass validation; failures are logged/explainable. | AI-02-T02, WORLD-03-T02 | Simulation test | P1 | SDD §13 |
| AI-02-T04 | Frontend | Expose AI score trace in Simulation Lab | Show candidate actions, scores, rejected actions and issued commands. | Developer can explain why enemy chose an action on a given day/seed. | AI-02-T03, ENV-06-T03 | Simulation Lab E2E | P2 | SDD §25 |
| AI-02-T05 | QA | Create plan-disruption enemy scenario | Enemy reinforcement/counterattack can stall or invalidate a player plan. | Scenario produces materially different next decision without AI cheating. | AI-02-T03, OPS-02-T06, COMBAT-05-T02 | Scenario regression | P0 | MVP proof loop |

# EPIC-14 — Integrated Daily Simulation, Reporting & Vertical Slice

Connect all systems in deterministic order and prove the complete MVP loop from preparation through persistent consequence.

## DAY-01 — Full AdvanceDay pipeline

**Story:** As the game, one button advances all implemented systems in a stable deterministic sequence.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| DAY-01-T01 | Backend | Replace no-op phases with system phase adapters | Wire production, AI, logistics, movement, detection, combat, emergency reactions, projects/training, control, directives, aggregation, reports/events, invariants and commit. | Declared phase order matches SDD and trace records each phase duration/result. | WORLD-03-T02 and implemented system phases | System integration | P0 | SDD §13 |
| DAY-01-T02 | Backend | Create day simulation trace/replay descriptor | Record campaign/day/root seed, derived phase streams, player commands and simulation version sufficient for reproduction. | A failed/interesting day can be re-run from pre-day scenario/save under same version with same result. | DAY-01-T01 | Deterministic replay regression | P0 | SDD §13, §23 |
| DAY-01-T03 | QA | Run global invariants at day boundary | Execute registered invariants before commit in dev/test and according to production policy. | Injected invalid phase mutation blocks commit and names failing invariant. | DAY-01-T01, ENV-04-T04 | Integration regression | P0 | SDD §21 |
| DAY-01-T04 | Backend | Add per-phase performance timings | Measure phase time/entity counts for profiling. | Simulation Lab/logs display timing without affecting deterministic result. | DAY-01-T01 | Performance smoke | P2 | SDD §22, §25 |

## DAY-02 — Command-phase player workflow

**Story:** As the player, I can read reports, inspect state, change plan, then advance again.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| DAY-02-T01 | Frontend | Connect Inbox → Map/Operation entity navigation | Report links open relevant known sector, formation, order or operation. | E2E follows a report into operation/map and returns to Command Phase. | CMD-03-T03, MAP-01-T02, OPS-02-T05 | E2E | P1 | GDD Inbox-first |
| DAY-02-T02 | Frontend | Connect operational revision controls after reports | Allow add/cancel/reprioritize orders and resource assignments in response to yesterday's result. | E2E changes plan after stalled order before next Advance Day. | OPS-02-T03, CMD-03-T03 | E2E | P0 | MVP adaptive loop |

## SLICE-01 — MVP vertical slice scenario

**Story:** As a studio, we can demonstrate the entire core promise in one reproducible scenario.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| SLICE-01-T01 | QA | Author IronGate-style vertical slice fixture | Create player/enemy countries, formations, supplier/depot, directive, operation setup and enemy posture sufficient for multi-day play. | Fixture includes no unsupported future systems and passes all invariants. | DAY-01-T01, AI-02-T05 | Scenario regression | P0 | Worked campaign example |
| SLICE-01-T02 | QA | Automate vertical slice golden path | Automate recruit/prepared force → procurement/logistics → Directive → Operation → Recon/Advance → enemy disruption → report → revised plan → combat → casualties/resupply → objective result. | Workflow runs headlessly and via E2E at least through the critical path with deterministic seed. | SLICE-01-T01 | System + E2E | P0 | SDD §27 |
| SLICE-01-T03 | QA | Add vertical slice failure-path tests | Cover insufficient funds, invalid supplier destination, blocked order, unavailable formation, resupply failure and failed/withdrawn attack. | Each failure preserves data integrity and gives actionable reason/report. | SLICE-01-T02 | E2E + integration | P0 | SDD §21 |
| SLICE-01-T04 | Production | Define MVP1 exit checklist | Create signoff checklist tying GDD/SDD acceptance criteria to demonstrable tests/scenarios. | Every SDD §27 criterion maps to automated or explicit manual validation evidence. | SLICE-01-T02 | Review checklist | P0 | SDD §27 |

# EPIC-15 — History-Scale Stability, Packaging & Release Readiness

Validate that the vertical slice survives long runs, migration, packaging and offline desktop distribution.

## PERF-01 — Soak and scale testing

**Story:** As engineering, we can prove simulation integrity beyond a few handcrafted days.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| PERF-01-T01 | QA | Create synthetic army/world generators | Generate valid 1k, 10k and later larger person/entity worlds for profiling without hand-authored content. | Generated worlds pass invariants and are seed reproducible. | PERS-02-T02, ENV-06-T02 | Generator tests | P1 | SDD §22 |
| PERF-01-T02 | QA | Create multi-year soak runner | Run campaigns for thousands of days with scripted controller activity and periodic invariants. | No crash, negative inventory, zombie assignments or unbounded obvious corruption over target run. | PERF-01-T01, DAY-01-T01 | Soak test | P1 | SDD §21 |
| PERF-01-T03 | QA | Create performance budget report | Measure AdvanceDay phase timings, DB growth and memory for representative worlds. | Report identifies bottlenecks; no Rust/native extraction without measured need. | PERF-01-T02, DAY-01-T04 | Performance test | P2 | SDD §22 |

## SAVE-01 — Save migration and recovery

**Story:** As a player/developer, campaign files survive supported schema changes and failed days safely.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| SAVE-01-T01 | Backend | Create representative prior-schema migration fixtures | Archive DB fixtures for each schema milestone and test forward migration. | Every supported prior fixture migrates to latest in CI. | ENV-03-T02 | Migration tests | P1 | SDD §18 |
| SAVE-01-T02 | Backend | Implement pre-destructive-migration/dev backup policy | Create backup/checkpoint before destructive migration in development/tooling as specified. | Forced migration failure leaves recoverable original DB. | SAVE-01-T01 | Integration | P2 | SDD §18 |
| SAVE-01-T03 | Backend | Implement pre-day recovery checkpoint strategy | Preserve enough state to recover from unexpected AdvanceDay commit failure/crash according to chosen SQLite strategy. | Test-induced failure returns to last valid committed day. | DAY-01-T01 | Crash/rollback integration | P1 | SDD §23 |

## REL-01 — Desktop release packaging

**Story:** As the product, MVP1 can be handed to a tester as a normal offline desktop application.

| Ticket | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
|---|---|---|---|---|---|---|---|---|
| REL-01-T01 | Desktop | Create reproducible release build command | Produce signed/unsigned development release artifact using documented build environment. | Clean CI/local release command produces launchable artifact. | ENV-02-T02, ENV-05-T01 | Build smoke | P1 | SDD §27 |
| REL-01-T02 | QA | Add packaged executable smoke suite | Launch built app, create/load campaign, run one day and exit/reopen with network disabled. | Core flow succeeds entirely offline in packaged build. | REL-01-T01, SLICE-01-T02 | Packaged E2E | P0 | SDD §24, §27 |
| REL-01-T03 | Desktop | Document Steam integration boundary | Document app ID placeholders, save path expectations and future Steamworks integration without making it a core dependency. | Core build has no Steam requirement; integration points are isolated/documented. | REL-01-T01 | Documentation review | P2 | SDD technology/distribution |

---

## Backlog Summary

- **Epics:** 16
- **Stories:** 53
- **Kanban tasks/tickets:** 203

## First Coding Sequence

For a clean AI-assisted implementation, do **not** begin with gameplay tables. Complete the minimum environment spine first:

1. `ENV-01-T01` through `ENV-01-T04` — pnpm workspace, versions, boundaries, README.
2. `ENV-02-T01` through `ENV-02-T03` — React/TypeScript + Tauri + offline launch.
3. `ENV-03-T01` through `ENV-03-T04` — SQLite, migrations, DB commands, transactions.
4. `ENV-04-T01` through `ENV-04-T06` — unit/integration/E2E/invariant/RNG/check pipeline.
5. `ENV-05-T01` — CI.
6. `ENV-06-T01` through `ENV-06-T04` — Scenario Library + Simulation Lab shell.
7. Only after those are green, begin `EPIC-01` and subsequent domain work.

That startup sequence is intentionally strict: the game should never have a period where core domain code exists without deterministic tests, SQLite integration tests, reproducible scenarios, and a working development shell.

## Definition of Done

A ticket is Done only when its acceptance criteria are satisfied, required tests are green, relevant invariants pass, persistent changes include migrations where required, simulation-visible behavior is inspectable through an appropriate scenario/debug surface, and documentation/design references remain accurate.