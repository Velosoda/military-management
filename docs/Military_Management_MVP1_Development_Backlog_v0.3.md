# MILITARY MANAGEMENT — MVP1 DEVELOPMENT BACKLOG

**Version:** 0.3  
**Purpose:** Studio-quality implementation backlog aligned to Game Design Document v0.2 and Software Design Document v0.3.  
**Primary workflow:** Epic → Story → Task/Ticket. Each Task/Ticket is intended to be one movable Kanban card / Post-it.

## Backlog Operating Rules

- **Epics** group major product or engineering capability areas.
- **Stories** describe a coherent player, system, QA, or engineering capability delivered by multiple tasks.
- **Tasks/Tickets** are the units expected to move across the Kanban board.
- Identify the active task from the current branch and set its Status to `In progress` before work begins. Use `Completed` only when that task's acceptance criteria have passed; partial scaffolding remains `In progress`.
- A task should be independently understandable, reviewable, and testable. If implementation reveals that a task cannot reasonably complete in one focused change, split it before work continues.
- Ticket IDs are stable references for commits, pull requests, Codex prompts, scenarios, and test names.
- `P0` = required foundation/core MVP1 proof; `P1` = required MVP1 capability; `P2` = important but can trail the first playable slice; `P3` = defer if schedule pressure requires.
- Every persistent schema change requires a migration and migration test.
- Every simulation-visible bug should become a regression test or named Scenario Library fixture where practical.
- Domain/application work must remain deterministic under an explicit seed and must not introduce uncontrolled simulation randomness.
- Completion of a feature includes its required automated testing and development-tool visibility; testing is not a cleanup phase.

## Recommended Kanban Columns

`Backlog → Ready → In Progress → Code Review → QA / Scenario Verification → Done`

**Current implementation status (2026-09-05 audit):** ENV-02-T01 and the current branch ticket ENV-02-T02 are Completed: root development-window launch, release build and executable launch smoke passed. ENV-01-T01/T03/T07 and ENV-04-T08 are also verified Completed; unfinished foundation work remains In progress. Full fresh-PC bootstrap, HMR workflow (ENV-02-T09) and networking-disabled startup (ENV-02-T10) are not complete. See `docs/project_audit.md` for per-ticket evidence.

## Task Card Minimum Definition

| Field | Required content |
| --------------------- | -------------------------------------- |
| ID | Stable task identifier |
| Title | Concrete piece of work |
| Description | Implementation intent and boundary |
| Acceptance Criteria | Objective conditions for Done |
| Dependencies | Blocking task IDs, if any |
| Tests | Required automated/manual validation |
| References | GDD/SDD sections |

------------------------------------------------------------------------

# EPIC-00 — Development Environment & Engineering Foundation

Create a deterministic, testable, offline desktop development environment that a new engineer or coding agent can clone, bootstrap, validate, and use without manual workstation archaeology.

**Epic acceptance criterion:** A developer with a supported Windows environment must be able to clone the repository, execute one documented bootstrap command, and receive a fully initialized development environment containing all project dependencies, directory structure, configuration, SQLite schema, migrations, baseline scenarios, and development tooling. After successful bootstrap, `pnpm dev` must open the playable Tauri development application without additional manual project setup.

## ENV-01 — Bootstrap the repository

**Story:** As a developer, I need a reproducible repository, package workspace, and one-command bootstrap so all subsequent work starts from a known baseline.

**Clarified bootstrap target (2026-09-05):** On a fresh PC, a developer downloads the repository and runs bootstrap to install all required dependencies and configure a working development environment. The existing scripts are partial implementation, not proof of that end-to-end outcome. This audit repairs existing setup code; completing the fresh-PC installer/bootstrap is deferred to the bootstrap tickets and their database/scenario dependencies.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------ | ---------- | ------------- | --- |
| ENV-01-T01 | Completed | DevEx | Initialize pnpm workspace and package manifests | Create the root pnpm workspace and package manifests; pin supported Node/pnpm versions and package-manager metadata. | Clean clone can run `pnpm install`; lockfile committed; workspace packages resolve. | None | Bootstrap smoke | P0 | SDD §2, §26 |
| ENV-01-T02 | In progress | DevEx | Enforce Node and pnpm versions | Configure Corepack/packageManager and explicit version checks. | Unsupported versions fail with actionable remediation; supported versions pass locally and in CI. | ENV-01-T01 | Version-check test | P0 | SDD §25 |
| ENV-01-T03 | Completed | Architecture | Create workspace package boundaries | Create `apps/desktop`, application, domain, simulation, persistence, shared, scenarios, tests, scripts, docs and dev-data boundaries. | Packages typecheck; domain/simulation do not depend on React/Tauri; documented dependency direction holds. | ENV-01-T01 | Architecture/typecheck smoke | P0 | SDD §26 |
| ENV-01-T04 | In progress | DevEx | Add environment verification script | Implement read-only environment checks for Node, pnpm, Rust/Cargo, Tauri prerequisites, WebView/build tools, and project readiness. | Script returns non-zero on unmet requirements and prints precise remediation. | ENV-01-T02 | Verification fixture/smoke | P0 | SDD §25.3 |
| ENV-01-T05 | In progress | DevEx | Implement idempotent Windows bootstrap | Create `scripts/bootstrap.ps1` that verifies prerequisites, installs packages, provisions directories/config, initializes DB/migrations/seeds, and runs smoke validation. | Running bootstrap twice is safe; existing config/data are not destroyed; successful run ends with `pnpm dev` instruction. | ENV-01-T03, ENV-01-T04 | Fresh-clone + repeat-run bootstrap tests | P0 | SDD §25.2 |
| ENV-01-T06 | In progress | DevEx | Add macOS/Linux bootstrap companion | Create `scripts/bootstrap.sh` with equivalent project-local setup where practical and clear prerequisite remediation. | Supported non-Windows environment can reach project-ready state without divergent project behavior. | ENV-01-T05 | Shell bootstrap smoke | P1 | SDD §25.2 |
| ENV-01-T07 | Completed | Configuration | Add environment configuration templates | Add `.env.example`; bootstrap creates `.env.local` only when absent; document development paths/flags. | Existing `.env.local` is never overwritten by bootstrap. | ENV-01-T05 | Idempotence/config test | P0 | SDD §25.4 |
| ENV-01-T08 | In progress | DevEx | Add root developer command surface | Define stable root commands for dev/build/test/check/doctor/database/scenario workflows. | Routine development requires no manual package-directory or internal tool commands. | ENV-01-T03 | Command smoke | P0 | SDD §25.1 |
| ENV-01-T09 | In progress | Documentation | Create root developer README | Document prerequisites, bootstrap, `pnpm dev`, checks/tests, DB commands, Simulation Lab, build, recovery, and troubleshooting. | New developer can reach a running dev build using README alone. | ENV-01-T05, ENV-01-T08 | Fresh-clone manual validation | P0 | SDD §25 |

## ENV-02 — Desktop application shell and approved frontend foundation

**Story:** As a developer, I need the approved frontend stack running inside the native game window so all product work starts from one coherent UI system.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------- | ---------- | --------------- | --- |
| ENV-02-T01 | Completed | Frontend | Create React + TypeScript + Vite application shell | Create the desktop UI package with strict TypeScript and Vite development/build configuration. | Root `pnpm dev` can start frontend through the project orchestration; typecheck succeeds. | ENV-01-T03 | UI smoke | P0 | SDD §2 |
| ENV-02-T02 | Completed | Desktop | Integrate Tauri desktop shell | Wrap the UI in Tauri and configure local development/production builds. | `pnpm dev` opens a dedicated Tauri window; `pnpm build` produces launchable desktop artifact; no external browser required. | ENV-02-T01 | Desktop launch smoke | P0 | SDD §2, §25.1 |
| ENV-02-T03 | Completed | Frontend | Configure Tailwind v4 and semantic design tokens | Add Tailwind and semantic tokens for surfaces, text, borders, operational states and intelligence states. | Core shell uses semantic tokens; arbitrary palette classes are not required for product-state meaning. | ENV-02-T01 | Style/build smoke | P0 | SDD §2.1 |
| ENV-02-T04 | Completed | Frontend | Install shadcn/ui with Base UI primitives | Establish in-repo UI primitives and approved component-generation convention. | Representative Button/Dialog/Tabs/Tooltip render; source lives in repository. | ENV-02-T03 | Component smoke | P0 | SDD §2 |
| ENV-02-T05 | Completed | Frontend | Add Lucide icon foundation | Configure Lucide React and icon usage convention. | Representative navigation/status icons render without another icon family. | ENV-02-T04 | Component smoke | P1 | SDD §2 |
| ENV-02-T06 | Completed | Frontend | Configure approved frontend utility libraries | Add Zustand, React Hook Form, Zod, TanStack Table v9, and Recharts without direct Redux dependencies/imports or overlapping alternatives; Recharts-internal Redux is permitted. | Each dependency is available; a minimal typed example/test proves integration; campaign state is not placed in Zustand. | ENV-02-T04 | Integration/component smoke | P0 | SDD §2, §2.2 |
| ENV-02-T07 | Not yet started | Frontend | Create reusable game component layer | Establish `components/game` and initial DataTable/status/readiness/intel component contracts using approved primitives. | Product screens can compose shared game components instead of one-off UI implementations. | ENV-02-T04, ENV-02-T06 | Component tests | P1 | SDD §2.1 |
| ENV-02-T08 | Not yet started | Frontend | Add base application navigation | Add placeholders for Inbox, Strategic Map, Operations, Military, Personnel, Logistics/Procurement, History, and dev-only Simulation Lab. | All routes reachable; Simulation Lab hidden by release configuration. | ENV-02-T04 | Navigation E2E | P0 | SDD §20, §25 |
| ENV-02-T09 | Not yet started | Desktop | Verify canonical Tauri HMR workflow | Confirm `pnpm dev` opens Tauri, uses development SQLite path when available, and React/Vite changes hot reload without browser-only gameplay path. | Manual/automated smoke demonstrates save-edit-refresh cycle in Tauri; browser convenience does not define alternate behavior. | ENV-02-T02, ENV-02-T08 | Dev workflow smoke | P0 | SDD §25.1 |
| ENV-02-T10 | Not yet started | Desktop | Verify offline production startup | Ensure production app requires no hosted backend, account, external browser, or always-on network. | Built app reaches main shell with networking disabled. | ENV-02-T02 | Offline packaging smoke | P0 | SDD §24 |

## ENV-03 — SQLite and migrations

**Story:** As a developer, I need a real local SQLite persistence layer and migrations available from day one.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------- | ---------- | ------------------ | --- |
| ENV-03-T01 | Not yet started | Backend | Select and integrate SQLite bridge/query layer | Choose the minimal Tauri-compatible SQLite driver/query implementation behind repository abstractions; document the choice. | Development app can create/open local DB; UI has no direct DB access; foreign keys enabled. | ENV-02-T02 | SQLite integration smoke | P0 | SDD §18, §19 |
| ENV-03-T02 | Not yet started | Backend | Create migration runner and schema version table | Add ordered migrations and schema-version tracking. | Fresh DB migrates to latest; migrations run once; current version inspectable. | ENV-03-T01 | Fresh + repeat migration tests | P0 | SDD §18 |
| ENV-03-T03 | Not yet started | DevEx | Add DB developer commands | Implement `pnpm db:migrate`, `pnpm db:reset`, `pnpm db:seed`, and DB path/diagnostic support. | Commands operate from repository root; reset affects development data only. | ENV-03-T02, ENV-01-T08 | CLI smoke | P0 | SDD §18, §25.1 |
| ENV-03-T04 | Not yet started | Backend | Define transaction helper | Create reusable transaction boundaries for gameplay commands and AdvanceDay commits. | Forced failure rolls back all writes in real-SQLite integration test. | ENV-03-T01 | Rollback integration | P0 | SDD §18, §23 |
| ENV-03-T05 | Not yet started | DevEx | Integrate database readiness into bootstrap and doctor | Bootstrap creates/migrates/seeds only as needed; doctor reports DB/migration health without mutation. | Fresh clone becomes DB-ready; repeated bootstrap preserves existing DB; doctor is read-only. | ENV-03-T02, ENV-03-T03, ENV-01-T05 | Fresh/repeat bootstrap DB test | P0 | SDD §25.2, §25.3 |

## ENV-04 — Automated test foundation

**Story:** As a developer, I need fast test layers and CI before simulation code exists so every system is born testable.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------ | ---------- | ---------------- | --- |
| ENV-04-T01 | In progress | QA | Configure Vitest unit/integration runner | Configure Vitest with coverage, aliases and deterministic environment. | `pnpm test` fails non-zero on failures and produces coverage. | ENV-01-T03 | Self-test | P0 | SDD §21 |
| ENV-04-T02 | Not yet started | QA | Configure React Testing Library | Add component test utilities using the approved UI stack. | Representative game/UI component renders and is interactable in test. | ENV-02-T04, ENV-04-T01 | Component smoke | P0 | SDD §21 |
| ENV-04-T03 | Not yet started | QA | Create real-SQLite test harness | Create disposable SQLite DBs with migrations applied automatically. | Isolated tests leave no persistent state and can exercise repositories. | ENV-03-T02, ENV-04-T01 | Repository integration smoke | P0 | SDD §21 |
| ENV-04-T04 | Not yet started | QA | Configure Playwright E2E harness | Configure representative player workflow tests with trace/screenshots on failure. | Smoke test launches supported app workflow, navigates and asserts content. | ENV-02-T08 | E2E smoke | P0 | SDD §21 |
| ENV-04-T05 | Not yet started | QA | Configure fast-check property testing | Add property-testing support for invariants/state machines where useful. | Example property test runs from root test workflow. | ENV-04-T01 | Property smoke | P1 | SDD §21 |
| ENV-04-T06 | Not yet started | QA | Create invariant test framework | Registry/runner supports automated tests and Simulation Lab. | Intentional invalid fixture fails with precise invariant report. | ENV-04-T01 | Invariant framework tests | P0 | SDD §21 |
| ENV-04-T07 | Not yet started | QA | Create deterministic RNG service | Implement explicit seeded RNG/derived streams and prohibit uncontrolled simulation `Math.random()`. | Same seed reproduces sequence; simulation direct randomness is lint/review blocked where practical. | ENV-01-T03 | RNG tests | P0 | SDD §13 |
| ENV-04-T08 | Completed | DevEx | Configure ESLint, Prettier and strict TypeScript checks | Establish shared code-quality configuration across workspace. | Root lint/format/typecheck commands cover all packages. | ENV-01-T03 | Config smoke | P0 | SDD §2 |
| ENV-04-T09 | In progress | DevEx | Add aggregate `pnpm check` | Run format check, lint, typecheck, unit/integration and critical invariants in stable order. | One root command is suitable for pre-commit/pre-PR validation. | ENV-04-T01, ENV-04-T08 | CI execution | P0 | SDD §25.1, §30 |

## ENV-05 — CI and diagnostics

**Story:** As a team, we need every change automatically validated and diagnosable.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------ | ----------------------------- | ---------- | -------------- | --- |
| ENV-05-T01 | Not yet started | DevOps | Create CI pipeline | Run install, lint, typecheck, unit/integration tests, migrations and E2E smoke on supported environment. | Pull-request CI is reproducible and fails on required quality gates. | ENV-04-T09, ENV-03-T02 | CI self-validation | P0 | SDD §21 |
| ENV-05-T02 | Not yet started | Backend | Create structured development logger | Add logs with campaign/day/entity/system phase/seed context. | Simulation errors can include enough state references to reproduce. | ENV-01-T03 | Logger tests | P1 | SDD §23 |
| ENV-05-T03 | Not yet started | QA | Add test artifact retention | Retain failure logs, screenshots, traces and DB fixtures where appropriate. | Failed E2E/scenario jobs expose reproducible artifacts. | ENV-05-T01 | Forced-failure verification | P1 | SDD §21, §23 |

## ENV-06 — Scenario framework bootstrap

**Story:** As a developer, I need reusable deterministic scenarios from the beginning so no feature requires tedious manual setup.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------ | -------------------------- | ---------- | -------------- | --- |
| ENV-06-T01 | Not yet started | QA | Create scenario definition interface | Define metadata, seed, builder/data, invariants, tags and optional run conditions. | Scenario can be registered, listed, built, reset and run under fixed seed. | ENV-04-T03, ENV-04-T07 | Scenario framework tests | P0 | SDD §21 |
| ENV-06-T02 | Not yet started | QA | Create scenario builders/factories | Add deterministic builders for campaign, geography, people, formations, inventory, supplier and operation placeholders. | Builders create valid minimal entities with targeted overrides. | ENV-06-T01 | Builder/invariant tests | P0 | SDD §21, §26 |
| ENV-06-T03 | Not yet started | Frontend | Create Simulation Lab shell | Build dev-only page with Load, Reset, Advance 1/N Days, seed override and invariant controls. | Controls invoke application layer without direct DB mutation. | ENV-02-T08, ENV-06-T01 | Simulation Lab E2E | P0 | SDD §21, §25 |
| ENV-06-T04 | Not yet started | QA | Create baseline EmptyWorld scenario | First minimal valid scenario for environment/regression checks. | Loads via UI/programmatically; invariants pass; same seed yields same state. | ENV-06-T02 | Scenario regression | P0 | SDD §21 |

------------------------------------------------------------------------

# EPIC-01 — Campaign, World & Time Foundation

Implement the persistent campaign clock, countries, geography, sectors/targets, IDs, and core world queries.

## WORLD-01 — Campaign lifecycle

**Story:** As a player, I can create, save, load, and advance a persistent campaign.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| -------------- | ---------- | ---------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------- | ------------------------------- | ---------- | -------------- | --- |
| WORLD-01-T01 | Not yet started | Backend | Create Campaign entity and persistence | Add stable ID, root seed, current date/day, build/schema/simulation version and status. | Campaign round-trips through SQLite without identity/version loss. | ENV-03-T02, ENV-04-T05 | Unit + repository integration | P0 | SDD §5, §18 |
| WORLD-01-T02 | Not yet started | Backend | Implement create campaign command | Create the root campaign and initial metadata transactionally. | Create returns a usable campaign; duplicate/invalid creation fails cleanly. | WORLD-01-T01 | Command tests | P0 | SDD §19 |
| WORLD-01-T03 | Not yet started | Backend | Implement campaign load/save metadata | Expose campaign list/load metadata and validate schema/version before play. | Valid saves load; invalid/unsupported saves report actionable errors. | WORLD-01-T01 | Integration tests | P0 | SDD §18, §23 |
| WORLD-01-T04 | Not yet started | Frontend | Build campaign start/load shell | Provide minimal New Campaign / Load Campaign UI. | E2E can create, close/reopen, and load a campaign. | WORLD-01-T02, WORLD-01-T03 | E2E | P1 | SDD §27 |

## WORLD-02 — World geography

**Story:** As the simulation, I need countries, regions, sectors, connections, and targets to express operational geography.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| -------------- | --------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------- | ------------------------- | ---------- | --------------------------- | --- |
| WORLD-02-T01 | Not yet started | Backend | Create Country entity and persistence | Persist country identity, player/enemy ownership, government link placeholders, and procurement funds field. | Countries round-trip and remain campaign-scoped. | WORLD-01-T01 | Unit + integration | P0 | SDD §5 |
| WORLD-02-T02 | Not yet started | Backend | Create Region and Sector entities | Persist political owner, parent region, terrain, connections, defensive preparation, and status fields. | Valid region/sector graph loads; orphaned/cross-campaign references are rejected. | WORLD-02-T01 | Integration + invariant | P0 | SDD §5 |
| WORLD-02-T03 | Not yet started | Backend | Create strategic Target entity | Support City/Base/Port/Airfield/TransportHub/IndustrialSite types with sector location. | Targets can be queried by sector/type and preserve functional metadata. | WORLD-02-T02 | Unit + integration | P1 | GDD world/targets; SDD §5 |
| WORLD-02-T04 | Not yet started | Backend | Implement geography connection model | Represent allowed movement/logistics adjacency between sectors/regions. | Invalid self/cross-campaign edges rejected; traversal query works. | WORLD-02-T02 | Invariant + query tests | P0 | SDD §5 |
| WORLD-02-T05 | Not yet started | QA | Create BorderCrisis geography scenario | Build two countries with 3–5 regions and useful border/target layout. | Scenario passes invariants and supports later movement/war stories. | WORLD-02-T03, WORLD-02-T04 | Scenario regression | P1 | SDD §1 |

## WORLD-03 — Simulation time

**Story:** As the game, I need an explicit Command Phase / Advance Day clock.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| -------------- | ---------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------ | ---------- | ------------------------- | --- |
| WORLD-03-T01 | Not yet started | Backend | Create game clock service | Represent campaign date/day and command/simulation phase without real-time ticking. | Time changes only through simulation command; phase transitions are valid. | WORLD-01-T01 | Unit tests | P0 | GDD Daily Turn; SDD §13 |
| WORLD-03-T02 | Not yet started | Backend | Create initial AdvanceDay orchestrator shell | Implement ordered phase registry with no-op phases and deterministic seed context. | AdvanceDay runs phases in declared order and increments day exactly once on success. | WORLD-03-T01, ENV-04-T05, ENV-03-T04 | Unit + integration | P0 | SDD §13 |
| WORLD-03-T03 | Not yet started | QA | Add failed-day rollback regression | Force one phase to throw and verify the campaign remains at pre-day state. | No partial authoritative mutations commit and day does not increment. | WORLD-03-T02 | Integration regression | P0 | SDD §23 |
| WORLD-03-T04 | Not yet started | Frontend | Add Advance Day control and phase lock | Expose Advance Day only in Command Phase and prevent conflicting player commands during simulation execution. | E2E shows one-day increment and returns to Command Phase. | WORLD-03-T02 | E2E | P1 | GDD Daily Turn |

# EPIC-02 — Personnel, Careers & Formations

Implement persistent individual service members, command positions, hierarchy, training-ready assignments, and formation summaries.

## PERS-01 — Persistent people

**Story:** As the game, every service member is a persistent inspectable person.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------- | ------------------------ | ---------- | ------------- | --- |
| PERS-01-T01 | Not yet started | Backend | Create Person entity/schema | Implement MVP identity, age, career track, rank, skills, health/status, experience and timestamps. | Person persists and validates ranges/status. | WORLD-01-T01 | Unit + integration | P0 | SDD §5, §11 |
| PERS-01-T02 | Not yet started | Backend | Create person repository/search | Support ID lookup and filters for status, career, rank, assignment and name. | Queries return campaign-scoped stable results. | PERS-01-T01 | Repository tests | P1 | SDD §19 |
| PERS-01-T03 | Not yet started | Frontend | Build Personnel list/detail read models | Expose roster/search and persistent person detail with status/history placeholders. | Person can be found and opened by ID/name. | PERS-01-T02 | Read-model tests + E2E | P1 | SDD §20 |
| PERS-01-T04 | Not yet started | QA | Add personnel lifecycle invariants | Dead/retired cannot occupy active positions; conflicting primary assignments prohibited. | Invalid fixtures fail exact invariant checks. | PERS-01-T01, ENV-04-T06 | Invariant tests | P0 | SDD §21 |

## PERS-02 — Formation hierarchy

**Story:** As military leadership, I can inspect a real hierarchy built from persistent people and formations.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------- | ----------------------- | ---------- | ------------- | --- |
| PERS-02-T01 | Not yet started | Backend | Create Formation entity/schema | Support Squad, Platoon, Company, Battalion and optional container type with parent/location/leader. | Formations persist and validate allowed parent-child relationships. | PERS-01-T01, WORLD-02-T02 | Integration | P0 | SDD §5, §11 |
| PERS-02-T02 | Not yet started | Backend | Implement formation hierarchy service | Add/remove child formations and detect self/cycles/incompatible hierarchy. | Cycles/self containment impossible; moves update both relationships transactionally. | PERS-02-T01 | Unit + invariant | P0 | SDD §21 |
| PERS-02-T03 | Not yet started | Backend | Implement personnel assignment service | Assign people to squad/roles and leaders to command positions. | One active primary assignment enforced; unavailable personnel rejected. | PERS-02-T01 | Unit + integration | P0 | SDD §11 |
| PERS-02-T04 | Not yet started | Backend | Create formation aggregation read model | Compute descendant personnel counts, readiness inputs, leader, status, location, and inventory placeholders. | Higher formation summary derives from children without duplicate authoritative roster. | PERS-02-T02, PERS-02-T03 | Unit/read-model tests | P1 | SDD §7, §11 |
| PERS-02-T05 | Not yet started | Frontend | Build Military formation tree/detail shell | Render hierarchy and selectable formation detail. | E2E navigates Battalion → Company → Platoon → Squad/person. | PERS-02-T04 | E2E | P1 | SDD §20 |
| PERS-02-T06 | Not yet started | QA | Create PeacefulSmallArmy scenario | Build valid battalion-scale hierarchy with named persistent people. | Scenario loads in Military/Personnel screens and passes invariants. | PERS-02-T03, ENV-06-T02 | Scenario regression | P0 | SDD §21 |

## PERS-03 — Promotion and command appointments

**Story:** As military leadership, qualified people can progress and fill command roles.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | ----------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------- | ------------------------- | ---------- | ---------------------------- | --- |
| PERS-03-T01 | Not yet started | Backend | Create rank/qualification configuration | Define MVP enlisted/officer ranks and minimum command-role compatibility in data. | Rules are centralized and testable; no UI hard-coded rank ordering. | PERS-01-T01 | Unit tests | P1 | SDD TBD rank naming |
| PERS-03-T02 | Not yet started | Backend | Implement promote person command | Validate eligibility/vacancy policy inputs and append promotion event. | Valid promotion updates rank/history; invalid promotion returns reason. | PERS-03-T01 | Unit + integration | P1 | SDD §19 |
| PERS-03-T03 | Not yet started | Backend | Implement appoint formation commander command | Assign eligible officer/person to formation command slot. | Old/new appointment state and history remain consistent. | PERS-03-T01, PERS-02-T03 | Integration + invariant | P1 | GDD commander/person model |
| PERS-03-T04 | Not yet started | Frontend | Add promotion/appointment controls | Expose minimal eligible actions on person/formation views. | E2E performs a valid appointment and sees updated hierarchy. | PERS-03-T02, PERS-03-T03 | E2E | P2 | SDD §20 |

# EPIC-03 — Training & Replacement Pipeline

Implement basic and officer training, standards, capacity, graduation, failure, and assignment/replacement behavior.

## TRAIN-01 — Training programs

**Story:** As military leadership, I can put recruits through timed training with chosen standards.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| -------------- | ---------- | ------------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------- | --------------------- | ---------- | ----------------------- | --- |
| TRAIN-01-T01 | Not yet started | Backend | Create TrainingFacility/Program entities | Represent capacity, program type, duration, standard and trainees. | Capacity and enrollment constraints validate. | PERS-01-T01 | Unit + integration | P1 | GDD Training; SDD §11 |
| TRAIN-01-T02 | Not yet started | Backend | Implement start training command | Enroll eligible recruits while reserving facility capacity. | Overcapacity/ineligible enrollment rejected; valid enrollment persists. | TRAIN-01-T01 | Command tests | P1 | SDD §19 |
| TRAIN-01-T03 | Not yet started | Backend | Implement daily training progression | Advance training in AdvanceDay and resolve pass/fail/skill gains deterministically. | Fixed seed reproduces graduation results; facility capacity frees on completion. | TRAIN-01-T02, WORLD-03-T02 | Simulation tests | P1 | SDD §13 |
| TRAIN-01-T04 | Not yet started | Frontend | Build training management panel | Show facility capacity, trainees, days remaining, standard and outcomes. | E2E starts training and advances to graduation. | TRAIN-01-T03 | E2E | P2 | SDD §20 |
| TRAIN-01-T05 | Not yet started | QA | Add recruit-to-graduate scenario | Fixture proves recruit → train → graduate/fail lifecycle. | Scenario batch runs are deterministic and invariant-safe. | TRAIN-01-T03 | Scenario regression | P1 | Worked scenario |

## TRAIN-02 — Replacement assignment

**Story:** As the military, trained personnel can fill real formation vacancies without destroying cohesion/history.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| -------------- | --------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------- | ---------- | ---------------------------- | --- |
| TRAIN-02-T01 | Not yet started | Backend | Create vacancy/replacement pool model | Represent compatible open positions and unassigned trained replacements. | Vacancies derive from formation composition; pool is campaign/country scoped. | PERS-02-T03, TRAIN-01-T03 | Unit tests | P2 | GDD Formation assignment |
| TRAIN-02-T02 | Not yet started | Backend | Implement replacement assignment policy | Prioritize understrength formations using operational priority, compatibility and geography without auto-rebalancing everything. | Policy produces explainable deterministic choices for fixed state/seed. | TRAIN-02-T01 | Unit + scenario | P2 | GDD replacement philosophy |
| TRAIN-02-T03 | Not yet started | Backend | Implement consolidation command | Allow authorized understrength formation consolidation while retaining historical formation records. | Transferred personnel/equipment remain accounted for; dissolved formation becomes inactive, not deleted. | TRAIN-02-T01 | Integration + invariant | P2 | GDD consolidation |

# EPIC-04 — Equipment, Inventory & Resource Accounting

Implement item definitions, compatibility, local inventories, condition-ready counts, and conservation invariants.

## INV-01 — Item catalog and compatibility

**Story:** As the simulation, equipment and consumables must be typed and compatible rather than generic points.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------ | -------------------------- | ---------- | ----------------------------- | --- |
| INV-01-T01 | Not yet started | Backend | Create ItemType/ItemModel configuration | Define Rifle, RifleAmmo, MachineGun, MGAmmo, Truck, Fuel, GeneralSupplies and optional armored/artillery placeholders. | Catalog is data-driven and stable IDs are used in persistence. | ENV-01-T03 | Unit tests | P0 | SDD §1, Equipment |
| INV-01-T02 | Not yet started | Backend | Implement compatibility rules | Model ammo→weapon and fuel/resource compatibility. | Compatible pairs pass; incompatible consumption/transfer fails with typed reason. | INV-01-T01 | Unit/property tests | P0 | GDD equipment compatibility |
| INV-01-T03 | Not yet started | Backend | Create Inventory entity/schema | Support owner/location, item quantities, reserved quantities and condition/status fields as required. | Inventory round-trips; negative/reserved-over-available state rejected. | INV-01-T01 | Integration + invariant | P0 | SDD §5, §10 |
| INV-01-T04 | Not yet started | Backend | Implement inventory transfer primitives | Atomically reserve, release, debit and credit quantities with audit references. | No transfer can duplicate/loss material absent explicit event/loss. | INV-01-T03 | Unit + integration | P0 | SDD §10 |
| INV-01-T05 | Not yet started | QA | Implement global material conservation checker | Reconcile selected item totals across company stock, reservations, shipments, depots and units plus explicit production/loss. | Known balanced world passes; injected duplication/loss fails with diagnostic. | INV-01-T04, ENV-04-T06 | Invariant/property tests | P0 | SDD §21 |

## INV-02 — Formation inventory/readiness

**Story:** As military leadership, I can see what a unit physically has and whether it is usable.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | ------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------- | ---------------- | ---------- | ------------ | --- |
| INV-02-T01 | Not yet started | Backend | Attach local inventory to formations/facilities | Create explicit inventory ownership for squads/formations/bases/depots. | Queries identify source/location/owner and prevent multi-owner ambiguity. | INV-01-T03, PERS-02-T01 | Integration | P1 | SDD §10 |
| INV-02-T02 | Not yet started | Backend | Create ammo/fuel readiness derived summaries | Compute percentages/shortages from compatible assigned equipment and local inventory. | Readiness is derived and rebuildable; no stale authoritative percentage. | INV-02-T01, INV-01-T02 | Unit tests | P1 | SDD §7 |
| INV-02-T03 | Not yet started | Frontend | Render formation inventory/readiness | Show quantities and shortages in Military detail. | E2E sees inventory changes after transfer/resupply. | INV-02-T02 | E2E | P2 | SDD §20 |

# EPIC-05 — Defense Industry, Procurement & Commercial Shipping

Implement persistent region-based suppliers, product lines, funds, immediate fulfillment, FIFO Work Orders, partial shipment, production, and safe delivery.

## PROC-01 — Supplier catalog

**Story:** As military leadership, I can inspect suppliers and products before spending procurement funds.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | --------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------- | -------------------- | ---------- | ------------ | --- |
| PROC-01-T01 | Not yet started | Backend | Create Company entity/schema | Persist company ID, name, HQ region, operational status and future-extension metadata. | Company persists; HQ references valid region; no future finance simulation required. | WORLD-02-T02 | Integration | P0 | SDD §5, §9 |
| PROC-01-T02 | Not yet started | Backend | Create ProductLine entity/schema | Persist company, item, fixed price, on-hand, max stock, production quantity/interval/progress. | Stock/max/rate constraints validate and are company-specific. | PROC-01-T01, INV-01-T01 | Unit + integration | P0 | SDD §5, §9 |
| PROC-01-T03 | Not yet started | Backend | Implement supplier catalog read model | Query available companies/products, prices, inventory and approximate production metadata. | Player only sees campaign-appropriate suppliers; data matches authoritative state. | PROC-01-T02 | Read-model tests | P1 | SDD §19 |
| PROC-01-T04 | Not yet started | Frontend | Build supplier catalog/detail UI | List suppliers and their products with price/stock/HQ. | E2E can navigate supplier → product and initiate purchase flow. | PROC-01-T03 | E2E | P1 | SDD §20 |

## PROC-02 — Procurement funds and immediate purchase

**Story:** As military leadership, I can spend limited procurement funds on stock that exists now.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------- | --------------------------- | ---------- | ------------- | --- |
| PROC-02-T01 | Not yet started | Backend | Implement military procurement funds ledger | Provide country-level available procurement funds with explicit debit/credit transactions. | Funds never go negative; every debit has causal reference. | WORLD-02-T01 | Unit + integration | P0 | SDD §9 |
| PROC-02-T02 | Not yet started | Backend | Implement destination eligibility validator | Validate commercial delivery only to eligible safe military facilities. | Frontline/contested/ineligible destinations rejected; safe depot accepted. | WORLD-02-T02, INV-02-T01 | Unit + scenario | P0 | SDD §9, §10 |
| PROC-02-T03 | Not yet started | Backend | Implement PlacePurchaseOrder command | Validate funds/product/destination, allocate available stock, debit funds, and create immediate shipment atomically. | Purchase cannot partially commit; stock/funds/shipment reconcile. | PROC-02-T01, PROC-02-T02, PROC-01-T02 | Command + SQLite rollback | P0 | SDD §9 |
| PROC-02-T04 | Not yet started | Frontend | Build purchase flow | Allow quantity/destination selection and show immediate/backordered split before confirmation. | E2E purchase reflects funds and stock changes. | PROC-02-T03 | E2E | P1 | SDD §20 |

## PROC-03 — FIFO Work Orders

**Story:** As military leadership, shortages become transparent persistent Work Orders rather than disappearing demand.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------- | --------------------- | ---------- | ---------------- | --- |
| PROC-03-T01 | Not yet started | Backend | Create WorkOrder schema/domain model | Persist original, remaining, ready, shipped, queue sequence, customer, product line, destination and status. | Original quantity immutable; quantity relationships validate. | PROC-02-T03 | Unit + integration | P0 | SDD §5, §8, §9 |
| PROC-03-T02 | Not yet started | Backend | Implement FIFO queue allocator | Allocate completed production to oldest eligible outstanding WorkOrder before general stock. | Multiple orders fill strictly by queue sequence under fixed state. | PROC-03-T01 | Unit/property tests | P0 | SDD §9 |
| PROC-03-T03 | Not yet started | Backend | Integrate purchase shortage with WorkOrder creation | Unfilled purchase quantity creates one queue entry preserving request context. | 750/1000 purchase creates 750 shipment + 250 WorkOrder without duplication. | PROC-03-T01, PROC-02-T03 | Integration | P0 | SDD §9 |
| PROC-03-T04 | Not yet started | Frontend | Build WorkOrder queue view | Show requested, remaining, ready, shipped, queue position/status and destination. | UI accurately updates after production and shipment. | PROC-03-T03 | Read-model + E2E | P1 | SDD §20 |
| PROC-03-T05 | Not yet started | QA | Create CompanyBacklog scenario | Supplier has 750 rifles; player requests 1,000; remaining 250 queues. | Scenario loads to exact expected stock/shipment/order state. | PROC-03-T03, ENV-06-T02 | Scenario regression | P0 | SDD §21 |

## PROC-04 — Continuous company production

**Story:** As the world advances, supplier production continuously fills demand then replenishes stock.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | --------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------- | ------------------------ | ---------- | -------------------------------- | --- |
| PROC-04-T01 | Not yet started | Backend | Implement ProductLine production clock | Accumulate/complete production deterministically according to configured interval semantics. | Fixed seed/state yields same production; max-stock halt respected. | PROC-01-T02, WORLD-03-T02 | Unit + simulation | P0 | SDD §9, TBD interval semantics |
| PROC-04-T02 | Not yet started | Backend | Prioritize WorkOrders over shelf inventory | Route each completed production batch to oldest outstanding WorkOrder; replenish on-hand only with no demand. | Queue always wins over stock replenishment. | PROC-04-T01, PROC-03-T02 | Unit/property tests | P0 | SDD §9 |
| PROC-04-T03 | Not yet started | Backend | Integrate production into AdvanceDay phase | Run production at the documented deterministic phase and emit production/allocation events. | Day trace shows production before downstream reporting; rollback is safe. | PROC-04-T02, WORLD-03-T02 | Simulation integration | P0 | SDD §13 |
| PROC-04-T04 | Not yet started | QA | Add production saturation scenarios | Cover empty queue/max stock, queued demand, multiple FIFO orders, and resumed stock replenishment. | All scenarios pass quantity/conservation invariants. | PROC-04-T03 | Scenario regression | P1 | SDD §21 |

## PROC-05 — Partial Work Order shipment

**Story:** As military leadership, I can ship ready goods before an order is fully produced without losing queue priority.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------- | --------------------------------- | ---------- | ------------ | --- |
| PROC-05-T01 | Not yet started | Backend | Implement RequestPartialWorkOrderShipment command | Create shipment from ready reserved quantity, decrement ready/remaining, increment shipped, preserve ID/queue/original quantity. | 200 of 250 can ship; order remains same queue position with 50 remaining. | PROC-03-T02 | Unit + integration | P0 | SDD §8, §9 |
| PROC-05-T02 | Not yet started | Frontend | Add partial shipment action to WorkOrder UI | Expose available-ready quantity and destination validation. | E2E ships partial quantity and UI shows 0 ready / 50 remaining. | PROC-05-T01 | E2E | P1 | SDD §20 |
| PROC-05-T03 | Not yet started | QA | Create PartialWorkOrderShipment regression scenario | Encode canonical 250 → 200 shipped → 50 remaining case. | Repeated day advancement never requeues or double-counts shipped goods. | PROC-05-T01 | Scenario regression + invariant | P0 | SDD §21 |

## PROC-06 — Commercial shipments

**Story:** As military leadership, purchased goods physically take time to arrive at a safe facility.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | --------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------- | --------------------- | ---------- | ---------------------- | --- |
| PROC-06-T01 | Not yet started | Backend | Create Shipment entity/schema | Persist commercial/military type, source, destination, cargo, departure, ETA/progress and status. | Cargo references reserved/debited material exactly once. | INV-01-T04 | Integration | P0 | SDD §5, §8, §10 |
| PROC-06-T02 | Not yet started | Backend | Implement commercial dispatch | Convert allocated stock/ready WorkOrder quantity into an in-transit commercial shipment. | Source stock/reservation and shipment cargo reconcile atomically. | PROC-06-T01, PROC-02-T02 | Integration | P0 | SDD §9 |
| PROC-06-T03 | Not yet started | Backend | Advance commercial shipments daily | Progress ETA and deliver cargo into destination inventory when eligible. | Delivered cargo credits exact amount; shipment becomes terminal; no repeat delivery. | PROC-06-T02, WORLD-03-T02 | Simulation tests | P0 | SDD §13 |
| PROC-06-T04 | Not yet started | Backend | Handle supplier HQ safety state | Define MVP behavior when HQ becomes contested/unsafe: block new dispatch and expose status; preserve in-progress shipment policy explicitly. | Scenario behavior is deterministic and documented; no silent disappearance. | PROC-06-T02, WORLD-02-T02 | Scenario + unit | P1 | SDD TBD HQ contested |
| PROC-06-T05 | Not yet started | QA | Create SupplierHQContested scenario | Fixture validates blocked/new shipment behavior when HQ safety changes. | Scenario exposes expected catalog/order/shipment state and passes invariants. | PROC-06-T04 | Scenario regression | P1 | SDD §21 |

# EPIC-06 — Military Logistics & Resupply

Implement depots, military shipments, throughput/travel time, local consumption and explicit Resupply Orders.

## LOG-01 — Military transfer network

**Story:** As military leadership, material can move from safe depots toward formations through military logistics.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | -------------------------- | ------------------ | ---------- | ------------ | --- |
| LOG-01-T01 | Not yet started | Backend | Create logistics node/route read model | Use facilities/sector connections to derive valid source→destination military paths for MVP. | Reachable/unreachable outcomes are deterministic and explainable. | WORLD-02-T04, INV-02-T01 | Unit tests | P1 | SDD §10 |
| LOG-01-T02 | Not yet started | Backend | Implement military shipment command | Transfer inventory into a military shipment with source, destination, quantity, travel time and throughput validation. | Source cannot overship; invalid route rejected; cargo conserved. | PROC-06-T01, LOG-01-T01 | Integration | P1 | SDD §10 |
| LOG-01-T03 | Not yet started | Backend | Advance military shipments daily | Progress delivery and credit unit/facility inventory. | No repeated delivery; disconnected/delayed state follows MVP policy. | LOG-01-T02, WORLD-03-T02 | Simulation tests | P1 | SDD §13 |
| LOG-01-T04 | Not yet started | Frontend | Build Logistics shipment view | Show inbound/outbound shipments, ETA, source, destination and cargo. | E2E traces an item from depot to formation. | LOG-01-T03 | E2E | P2 | SDD §20 |

## LOG-02 — Resupply Orders

**Story:** As military leadership, resupply is an explicit operational action using actual supplies.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------ | --------------------- | ---------- | -------------------------- | --- |
| LOG-02-T01 | Not yet started | Backend | Add Resupply Order action/parameters | Define target formation, desired item quantities/source preference and status semantics. | Order validates compatible target/resources and uses standard Order state machine. | OPS-01-T04 | Unit tests | P1 | GDD Resupply is an Order |
| LOG-02-T02 | Not yet started | Backend | Implement auto-source selection | Choose eligible source by availability, compatibility, route and simple reserve rules. | Choice is deterministic/explainable; impossible resupply reports deficit. | LOG-01-T01 | Unit/scenario | P2 | GDD Logistics |
| LOG-02-T03 | Not yet started | Backend | Integrate resupply execution with military shipments | Active Resupply Order creates/awaits military shipment and completes on delivery criteria. | Order does not complete before required goods arrive. | LOG-02-T01, LOG-02-T02, LOG-01-T03 | System integration | P1 | SDD §13 |
| LOG-02-T04 | Not yet started | QA | Create AmmoShortage/Resupply scenario | Formation begins low ammo with reachable depot and active operation. | Scenario proves shortage → order → shipment → local inventory recovery. | LOG-02-T03 | Scenario regression | P1 | SDD §21 |

## LOG-03 — Disconnected supply

**Story:** As the simulation, a formation without a route must consume local cargo and become constrained.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------- | ------------------- | ---------- | ------------- | --- |
| LOG-03-T01 | Not yet started | Backend | Implement daily supply consumption hooks | Consume configured ammo/fuel/general supplies from local inventory for applicable actions. | Consumption never exceeds available and produces shortage state/events. | INV-02-T01, WORLD-03-T02 | Unit + simulation | P1 | SDD §10 |
| LOG-03-T02 | Not yet started | Backend | Implement route-loss shortage behavior | When no valid route exists, prevent normal resupply and expose local-days/shortage state. | Disconnected unit does not magically receive supply. | LOG-01-T01, LOG-03-T01 | Scenario tests | P2 | GDD pockets |
| LOG-03-T03 | Not yet started | QA | Create EncircledBattalion scenario | Battalion has finite local supplies and severed route. | Repeated days visibly drain inventory and invariant checks remain clean. | LOG-03-T02 | Scenario + soak | P2 | SDD §21 |

# EPIC-07 — Government, Leaders & Directives

Implement narrow government authority, leader tendencies, measurable Directives and causal issue/completion state.

## GOV-01 — Government and leader

**Story:** As the campaign, a government/leader exists separately from military command.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------- | ---------------- | ---------- | ------------------------ | --- |
| GOV-01-T01 | Not yet started | Backend | Create Government and Leader entities | Persist leader tendencies and country government link. | Leader data is campaign-scoped and available to Directive/peace logic. | WORLD-02-T01 | Integration | P1 | GDD Government/Leaders |
| GOV-01-T02 | Not yet started | Backend | Create leader tendency configuration | Represent MVP aggressive/cautious/proud/pragmatic etc. as numeric tendencies used by decision scoring. | Tendencies are data-driven, bounded and inspectable. | GOV-01-T01 | Unit tests | P2 | GDD leader personality |

## GOV-02 — Strategic Directives

**Story:** As military leadership, I receive a measurable strategic objective rather than tactical micromanagement.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------- | ----------------- | ---------- | ----------------- | --- |
| GOV-02-T01 | Not yet started | Backend | Create Directive entity/schema | Persist objective type/parameters, causal reason, urgency, status, issued/completed day. | Directive condition is machine-evaluable and history-preserving. | GOV-01-T01, WORLD-02-T03 | Integration | P0 | SDD §5 |
| GOV-02-T02 | Not yet started | Backend | Implement directive objective evaluators | Implement MVP evaluators such as establish control / reduce organized enemy presence in target sector/region. | Evaluation is pure/deterministic and returns unmet conditions. | GOV-02-T01 | Unit tests | P0 | GDD Directives |
| GOV-02-T03 | Not yet started | Backend | Implement issue directive command/service | Government creates at most one active MVP Directive with causal reason. | Duplicate active issue blocked; issue event/report created. | GOV-02-T01 | Command tests | P1 | SDD §19 |
| GOV-02-T04 | Not yet started | Backend | Evaluate Directive completion in AdvanceDay | Re-evaluate after control/world consequences and mark completed only when objective predicate is true. | Completion occurs in documented phase and emits event/report. | GOV-02-T02, WORLD-03-T02 | Simulation test | P0 | SDD §13 |
| GOV-02-T05 | Not yet started | Frontend | Build Directive summary UI | Show active objective, reason, urgency and measurable completion criteria. | Player can inspect objective from Inbox/Operations shell. | GOV-02-T03 | E2E | P1 | GDD player role |

# EPIC-08 — Orders, Routes, Projects & Operations

Implement the simplified operational command model: formations receive small verb-based Orders on the operational grid, movement may use player- or commander-selected routes, and Operations act as persistent problem-solving workspaces rather than rigid scripts.

## OPS-01 — Simplified operational Order domain

**Story:** As military leadership, I can tell a formation where to go and what to do without programming tactical execution.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------ | ------------------------------- | ---------- | -------------------------- | --- |
| OPS-01-T01 | Not yet started | Backend | Define operational Order model | Persist actor formation, action, destination/target, optional route, engagement policy/parameters, status and timestamps. | Model supports Move/Recon/Attack/Hold/Withdraw/Support without bespoke flank/encircle verbs. | WORLD grid model | Unit + repository integration | P0 | GDD §11; SDD §12 |
| OPS-01-T02 | Not yet started | Backend | Implement Order state transitions | Support Planned/Ready/Blocked/Active/Stalled/Completed/Failed/Cancelled with explicit valid transitions; represent Emergency as an origin/authority flag per SDD section 8. | Invalid transitions fail without partial mutation. | OPS-01-T01 | Unit/property | P0 | SDD §8, §12 |
| OPS-01-T03 | Not yet started | Backend | Implement Order commands | Create/modify/commit/cancel permitted Orders through application layer. | UI/AI use same commands; active incompatible duplicate Orders rejected. | OPS-01-T02 | Integration | P0 | SDD application commands |
| OPS-01-T04 | Not yet started | QA | Add Order invariants | Validate actor/target existence, route validity, status consistency and resource availability. | Corrupt/incompatible Orders fail invariant gate. | OPS-01-T03 | Property/invariant | P0 | SDD invariants |

## OPS-02 — Route planning and delegation

**Story:** As military leadership, I can specify a route or delegate route selection to the responsible commander.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | -------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------- | ---------------------- | ---------- | ------------ | --- |
| OPS-02-T01 | Not yet started | Backend | Persist ordered cell routes | Store ordered valid neighboring cell IDs for movement-related Orders. | Route survives save/load and cannot contain invalid/disconnected steps. | OPS-01-T01, GRID-01 | Integration/property | P0 | GDD §11 |
| OPS-02-T02 | Not yet started | Backend | Implement deterministic commander route proposal | Produce valid weighted path using terrain and commander-known enemy risk only. | Same seed/state/knowledge yields same route; hidden enemy truth cannot affect it. | OPS-02-T01, KNOW-01 | Unit + architecture | P0 | SDD §12 |
| OPS-02-T03 | Not yet started | Backend | Allow player route override | Replace proposed route before commitment while preserving audit/history metadata. | Player route becomes authoritative Order route after validation. | OPS-02-T02 | Integration | P0 | GDD Routes |
| OPS-02-T04 | Not yet started | Frontend | Build route preview/editor | Show proposed path on operational grid and allow accept or cell-by-cell modification. | Player can issue destination-only Order, accept proposal, or edit route. | OPS-02-T03, MAP operational grid | Component/E2E | P0 | GDD §11 |

## OPS-03 — Operation workspace

**Story:** As military leadership, an Operation gives me the current situation, objective, forces, Orders, reports and history needed to decide what to do next.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------- | ------------------ | ---------- | --------------------- | --- |
| OPS-03-T01 | Not yet started | Backend | Define Operation aggregate | Persist objective, commander, assigned forces/resources, current/planned Orders, status and history references. | Operation does not autonomously invent strategic objectives. | GOV-02, OPS-01 | Unit/integration | P0 | GDD §11 |
| OPS-03-T02 | Not yet started | Backend | Keep dependencies lightweight | Support simple optional Order dependency/condition without requiring a workflow language. | MVP Orders can execute independently or wait on explicit simple prerequisite. | OPS-03-T01 | Unit | P1 | GDD §11 |
| OPS-03-T03 | Not yet started | Backend | Derive meaningful Decision Points | Generate operation attention state from material Order/recon/contact/casualty/route/supply/commander events. | Minor routine events do not automatically interrupt; material events identify affected context. | OPS-03-T01, event system | Scenario tests | P0 | GDD Decision Points |
| OPS-03-T04 | Not yet started | Frontend | Build Operation workspace | Present objective, sector grid, assigned forces, current Orders/routes, latest reports/decision point and history. | Player can answer "what do you want to do now?" from one coherent workspace. | OPS-03-T03, MAP grid | E2E | P0 | GDD Interface |
| OPS-03-T05 | Not yet started | QA | Create Operation revision scenario | Recon materially changes known situation; player modifies route/next Order and continues. | History preserves original intent, discovery and revised Order. | OPS-03-T04 | Scenario/E2E | P0 | MVP vertical slice |

## OPS-04 — Projects

**Story:** As military leadership, I can run longer construction/repair/fortification work without overloading the operational Order vocabulary.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------- | ------------------ | ---------- | -------------- | --- |
| OPS-04-T01 | Not yet started | Backend | Preserve Project domain | Implement minimal Construct/Repair/Fortify project state with time/resources/location. | Project progresses separately from maneuver Orders and produces/repairs intended asset. | Inventory/world | Unit/integration | P1 | GDD Projects |

# EPIC-09 — Commander Authority, Reports & Emergency Actions

Implement commander role assignment, assessments, requests/recommendations, limited emergency authority and next-day reporting.

## CMD-01 — Operation commander

**Story:** As the player, every operation is executed/reported by a real officer.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------ | ---------------- | ---------- | ------------------------ | --- |
| CMD-01-T01 | Not yet started | Backend | Implement operation commander eligibility | Validate officer/person availability, rank/command compatibility and assignment. | Invalid commander rejected; commander remains a Person ID. | OPS-02-T01, PERS-03-T01 | Unit tests | P0 | GDD Commander role |
| CMD-01-T02 | Not yet started | Backend | Create commander assessment service | Derive assessment inputs from knowledge, operation state, resources and officer judgment/leadership. | Service produces structured explainable assessment without omniscient UI shortcuts. | CMD-01-T01, EPIC-11 knowledge dependency placeholder | Unit tests | P1 | SDD §16 |
| CMD-01-T03 | Not yet started | Backend | Create resource request/recommendation records | Persist commander request/recommendation tied to operation/report/day. | Requests are partial/quantified and remain historical. | CMD-01-T02 | Integration | P1 | GDD commander requests |

## CMD-02 — Emergency authority

**Story:** As the simulation, commanders can make limited same-day survival decisions when the player cannot intervene.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------- | ---------- | ------------------------ | --- |
| CMD-02-T01 | Not yet started | Backend | Define MVP emergency authority rule set | Encode allowed emergency actions and triggering conditions as data/rules. | Rules are explicit/testable; commander cannot expand strategic objective or steal arbitrary resources. | CMD-01-T01, OPS-01-T04 | Unit tests | P0 | GDD Emergency autonomy |
| CMD-02-T02 | Not yet started | Backend | Implement emergency Order insertion | Create an Order with commander origin/emergency flag and triggering event; insert into operation history/plan. | Inserted order uses normal state machine and is visible next Command Phase. | CMD-02-T01, OPS-02-T03 | Integration | P0 | SDD §12 |
| CMD-02-T03 | Not yet started | QA | Create EmergencyReinforcement scenario | Enemy counterattack triggers commander emergency reinforcement under allowed authority. | Exact emergency order/report is reproducible under fixed seed. | CMD-02-T02 | Scenario regression | P0 | SDD §21 |

## CMD-03 — Commander reports

**Story:** As military leadership, I learn what happened, what it means, what is needed and what is recommended through reports.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------ | ----------------- | ---------- | ----------------------------- | --- |
| CMD-03-T01 | Not yet started | Backend | Create Report entity/schema | Persist sender/recipient, operation/day, linked events/entities, structured sections and knowledge timestamps. | Reports remain historical and queryable. | CMD-01-T03 | Integration | P0 | SDD §16 |
| CMD-03-T02 | Not yet started | Backend | Implement template report generator | Generate What Happened / Meaning / Needs / Recommendation from events, knowledge and commander assessment. | No report directly queries hidden enemy truth in presentation stage. | CMD-03-T01, CMD-01-T02 | Unit + snapshot | P0 | SDD §16 |
| CMD-03-T03 | Not yet started | Frontend | Build Inbox list/detail | Show reports/requests/warnings with links to operations/map/entities. | E2E Advance Day produces and opens a report. | CMD-03-T02 | E2E | P0 | GDD Inbox first interaction |

# EPIC-10 — Operational Grid, Movement, Detection & Ground Combat

Implement the locked small operational grid and prove the proximity model: formations move between cells, adjacent enemies create localized subordinate-unit contacts, and same-cell opposition creates serious ground engagement.

## GRID-01 — Operational grid domain

**Story:** As the simulation, each relevant Sector has a stable lowest-level operational geography.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | --------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------ | ------------------------ | ---------- | -------------------- | --- |
| GRID-01-T01 | Not yet started | Backend | Create OperationalCell model/repository | Add stable cell coordinate/ID, sector, terrain/features and target/infrastructure references. | Cells persist and have no authoritative sub-cell position. | WORLD-02 | Repository integration | P0 | GDD §5; SDD §12 |
| GRID-01-T02 | Not yet started | Backend | Create handcrafted reference grid | Build one approximately 5×5/6×6 Ardin/Bellin-style sector with road, river, bridge, town, forest/hill/open terrain. | Scenario loads deterministically and all topology/features validate. | GRID-01-T01, scenarios | Snapshot/invariant | P0 | MVP grid prototype |
| GRID-01-T03 | Not yet started | Backend | Persist formation cell location | Maneuver-relevant formations have valid sector + cell location; subordinate squads inherit participation context without independent map coordinates. | Company movement changes cell; squads remain inspectable without cell micromanagement. | GRID-01-T01, formation model | Integration/property | P0 | GDD Maneuver Scale |
| GRID-01-T04 | Not yet started | Backend | Add grid topology/movement-cost service | Return valid neighbors and prototype terrain movement costs without fixed meters. | Invalid/non-neighbor movement rejected; costs deterministic/configurable. | GRID-01-T01 | Unit/property | P0 | SDD §12 |

## COMBAT-01 — Route movement and occupancy

**Story:** As military leadership, my formations physically maneuver through the operational grid and can be interrupted by what they encounter.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --------------- | --------- | ---------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------- | ------------------------ | ---------- | ------------------- | --- |
| COMBAT-01-T01 | Not yet started | Backend | Advance active Move/Attack routes | Progress formations through ordered cells based on movement budget/cost during AdvanceDay. | Formation never teleports; progress persists; destination completion is explicit. | GRID-01, OPS-02 | Simulation integration | P0 | GDD Movement |
| COMBAT-01-T02 | Not yet started | Backend | Track cell occupancy/presence | Derive friendly/enemy formations present per cell after movement. | Multiple friendly/opposing formations supported; destroyed/unavailable formations excluded. | COMBAT-01-T01 | Unit/property | P0 | GDD Grid |
| COMBAT-01-T03 | Not yet started | Backend | Interrupt movement on material contact | Contact/engagement can halt/stall route execution according to Order/policy. | Route state remains valid and commander/player can continue/change later. | COMBAT-01-T02, detection | Scenario | P0 | GDD Decision loop |

## COMBAT-02 — Detection and recon

**Story:** As military leadership, reconnaissance reveals existing Truth rather than spawning discoveries.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --------------- | --------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------- | ---------------- | ---------- | ----------------- | --- |
| COMBAT-02-T01 | Not yet started | Backend | Generate cell/proximity observations | Use position, activity, terrain, recon capability and bounded RNG to create observations. | Observation references pre-existing Truth entities/features. | GRID-01, KNOW-01 | Unit/scenario | P0 | GDD §13-14 |
| COMBAT-02-T02 | Not yet started | Backend | Implement Recon Order effect | Recon increases/reveals Knowledge about target cell/route/nearby forces/defenses according to prototype rules. | Recon can materially alter known route/attack risk without mutating Truth. | COMBAT-02-T01, OPS-01 | Scenario | P0 | GDD Recon |
| COMBAT-02-T03 | Not yet started | QA | Add hidden-position recon scenario | Enemy/feature exists before recon; player Knowledge lacks it; successful recon reveals it. | Truth identity/location unchanged before/after discovery. | COMBAT-02-T02 | Regression | P0 | Truth/Knowledge |

## COMBAT-03 — Adjacent localized skirmishes

**Story:** As the simulation, neighboring hostile formations create a live front where subordinate squads may encounter each other without starting a full company battle.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --------------- | --------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------- | ------------------------ | ---------- | ---------------------- | --- |
| COMBAT-03-T01 | Not yet started | Backend | Detect hostile adjacency | Identify neighboring-cell hostile formation pairs after movement/detection. | Diagonal policy is explicit/configurable; no false distant adjacency. | COMBAT-01-T02 | Unit/property | P0 | GDD Proximity |
| COMBAT-03-T02 | Not yet started | Backend | Select bounded skirmish participants | Choose small actual subordinate elements from eligible adjacent formations using seeded RNG/policy. | Participation remains materially below equivalent same-cell engagement scale. | COMBAT-03-T01 | Statistical/property | P0 | GDD Adjacent Contact |
| COMBAT-03-T03 | Not yet started | Backend | Resolve localized skirmish | Apply simplified fire/suppression/casualty/ammo/contact-break effects. | Most outcomes are limited; actual personnel can be wounded/killed and history attributed. | COMBAT-03-T02 | Statistical/regression | P0 | SDD §14 |
| COMBAT-03-T04 | Not yet started | QA | Add quiet-front and hot-front scenarios | Batch adjacent formations under different postures/terrain. | Some intervals have no serious contact; intensity distribution is tunable and deterministic. | COMBAT-03-T03 | Batch simulation | P1 | GDD Proximity |

## COMBAT-04 — Same-cell serious engagement

**Story:** As the simulation, opposing formations contesting the same cell can produce serious formation-scale ground combat.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --------------- | --------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | --------------- | --------------------------- | ---------- | -------------------- | --- |
| COMBAT-04-T01 | Not yet started | Backend | Create same-cell engagement | Detect opposing eligible formations sharing a cell and create/update engagement state. | Engagement references real formations/cell/Orders. | COMBAT-01-T02 | Unit/integration | P0 | GDD Same Cell |
| COMBAT-04-T02 | Not yet started | Backend | Select formation-scale subordinate participants | Draw materially larger eligible squad set than adjacent skirmish. | Participants are actual squads/personnel; no tactical coordinates introduced. | COMBAT-04-T01 | Property/statistical | P0 | GDD §14 |
| COMBAT-04-T03 | Not yet started | Backend | Resolve combat ticks | Resolve effective fire, suppression, casualties, ammo, cohesion and equipment effects with seeded RNG. | Outputs obey casualty/ammo invariants and are reproducible. | COMBAT-04-T02 | Unit/property/statistical | P0 | SDD §14 |
| COMBAT-04-T04 | Not yet started | Backend | Resolve withdrawal/occupancy outcome | Apply halt, withdrawal, continued contest, seizure or Order stall/failure as appropriate. | Cell occupancy and Order status remain consistent with result. | COMBAT-04-T03 | Scenario/invariant | P0 | GDD Engagement End |

## COMBAT-05 — Support eligibility

**Story:** As military leadership, support is powerful before/around close contact but constrained when friendly troops share the target cell.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --------------- | --------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------- | ------------------ | ---------- | ------------------ | --- |
| COMBAT-05-T01 | Not yet started | Backend | Enforce friendly-occupied indirect-fire restriction | Normal artillery/air strike cannot target a cell containing friendly ground forces. | Command rejected/unavailable with explicit reason; enemy-only target remains eligible if other rules pass. | GRID-01 | Unit/integration | P0 | GDD Support |
| COMBAT-05-T02 | Not yet started | Backend | Allow direct armored support in contested cell | Attached/assigned tank/vehicle capability can contribute to same-cell engagement under prototype terrain/readiness rules. | Vehicle support is not disabled merely by friendly presence. | COMBAT-04 | Unit/scenario | P1 | GDD Support |
| COMBAT-05-T03 | Not yet started | QA | Add support-sequencing scenario | Bombard enemy-only cell, then friendly assault enters and normal bombardment becomes unavailable. | Eligibility flips solely from authoritative occupancy/state. | COMBAT-05-T01 | Scenario | P1 | MVP support rule |

## COMBAT-06 — Combat harness and metrics

**Story:** As development, we can tune adjacent and same-cell combat statistically rather than by anecdote.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --------------- | ---------- | ----------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ----------------------- | ------------------------ | ---------- | -------------------- | --- |
| COMBAT-06-T01 | Not yet started | QA | Add proximity combat batch runner | Run seeded adjacent and same-cell engagements at scale. | Outputs participation, casualties, suppression, ammo, duration and positional results. | COMBAT-03, COMBAT-04 | Harness tests | P0 | SDD Testing |
| COMBAT-06-T02 | Not yet started | QA | Assert intensity ordering | Compare equivalent adjacent vs same-cell cases statistically. | Same-cell engagement is materially more intense on configured participation/effect metrics. | COMBAT-06-T01 | Statistical regression | P0 | GDD Proximity |
| COMBAT-06-T03 | Not yet started | Frontend | Expose proximity combat scenarios in Simulation Lab | Load/run/reset/batch adjacent and same-cell reference scenarios. | Developer can inspect and compare without manual setup. | COMBAT-06-T01, ENV-06 | Simulation Lab E2E | P1 | SDD Simulation Lab |

# EPIC-11 — Territorial Control, Knowledge & Strategic Map

Implement cell/sector-derived control, truth/knowledge separation, and player-facing strategic plus operational-grid read models.

## CTRL-01 — Cell, sector and region control

**Story:** As the game, control emerges from sustainable meaningful presence rather than a battle victory flag.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | --------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------- | ------------------------ | ---------- | ------------------------------------ | --- |
| CTRL-01-T01 | Not yet started | Backend | Implement cell/sector control derivation | Derive cell control from valid occupancy/presence and aggregate to Sector using configurable prototype thresholds. | Same-cell opposition can be contested; tiny invalid presence cannot flip sector control. | COMBAT-04-T04 | Unit/property tests | P0 | GDD Control |
| CTRL-01-T02 | Not yet started | Backend | Implement region control summary | Aggregate sector/target control semantically into region summary without overwriting political ownership. | Ownership and military control remain distinct. | CTRL-01-T01 | Unit tests | P1 | GDD Political ownership vs control |
| CTRL-01-T03 | Not yet started | Backend | Integrate control recompute in AdvanceDay | Run after movement/combat and before Directive completion/report generation. | Directive sees current derived control for same completed day. | CTRL-01-T01, GOV-02-T04 | Simulation integration | P0 | SDD §13 |

## KNOW-01 — Knowledge model

**Story:** As the architecture, player-facing enemy information must pass through a knowledge layer.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | --------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | -------------- | ------------------- | ---------- | ------------ | --- |
| KNOW-01-T01 | Not yet started | Backend | Create KnowledgeRecord model/repository | Persist observer, subject, estimate payload, confidence, observed/updated time and source references. | Knowledge is separate from enemy truth and queryable by observer. | WORLD-02-T01 | Integration | P0 | SDD §5, §6 |
| KNOW-01-T02 | Not yet started | Backend | Implement PerfectKnowledgeAdapter | For MVP1, mirror allowed truth into 100%-confidence knowledge while preserving the abstraction boundary. | UI can disable direct enemy-truth access and still show complete information. | KNOW-01-T01 | Unit/integration | P0 | SDD §6 |
| KNOW-01-T03 | Not yet started | QA | Create truth-vs-knowledge invariant/test rules | Prevent enemy presentation/read models from depending directly on truth repositories where architectural enforcement is practical. | A deliberate direct access violation is caught by package boundary/lint/test or code review rule. | KNOW-01-T02 | Architecture test | P1 | SDD §3, §6 |

## MAP-01 — Strategic map

**Story:** As military leadership, I can move from strategic regions/sectors into a known operational grid showing terrain, targets, formations, routes, control and uncertainty.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------- | ------------------ | ---------- | ------------- | --- |
| MAP-01-T01 | Not yet started | Frontend | Create strategic map read model | Compose regions/sectors/control, friendly formations, enemy KnowledgeRecords, targets and operation overlays. | Enemy values originate from knowledge layer; friendly data is current truth. | CTRL-01-T03, KNOW-01-T02 | Read-model tests | P1 | SDD §20 |
| MAP-01-T02 | Not yet started | Frontend | Build simple SVG/HTML map | Render MVP geography and selectable sectors/targets/formations. | Player can navigate from map entity to related detail; no 3D requirement. | MAP-01-T01 | E2E | P1 | SDD §1, §20 |
| MAP-01-T03 | Not yet started | Frontend | Add uncertainty/staleness presentation fields | Even under perfect knowledge, UI supports confidence/last updated representation for later fog-of-war. | Fields render without special-casing omniscience throughout components. | MAP-01-T01 | Component tests | P2 | SDD §6 |

# EPIC-12 — Events, History & In Memoriam

Implement meaningful immutable historical events, causal references, person/operation histories and casualty archive.

## HIST-01 — Event system

**Story:** As the simulation, meaningful state changes leave durable causal history.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | --------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------- | ---------------------- | ---------- | ------------ | --- |
| HIST-01-T01 | Not yet started | Backend | Create Event schema/domain model | Persist campaign day/time slice, type, actor/source, entity refs, operation/order context and structured payload. | Events are append-oriented and queryable by day/type/entity. | WORLD-01-T01 | Integration | P0 | SDD §17 |
| HIST-01-T02 | Not yet started | Backend | Create event append service | Provide one application/domain path for meaningful event recording inside gameplay transactions. | Events share transaction with the state change they explain where required. | HIST-01-T01, ENV-03-T04 | Rollback integration | P0 | SDD §17 |
| HIST-01-T03 | Not yet started | Backend | Create entity/day/type history queries | Support person, formation, operation, war/day filters. | History queries remain performant on representative event volume. | HIST-01-T01 | Repository tests | P1 | SDD §17 |

## HIST-02 — Personnel service history and casualties

**Story:** As the player, a dead or wounded soldier remains an inspectable part of the campaign's history.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------- | ------------------------- | ---------- | ----------------- | --- |
| HIST-02-T01 | Not yet started | Backend | Create casualty/death event payloads | Record engagement, formation, cause category, known opposing formation if available, day and wound/death details. | Every KIA/WIA from combat has exactly one linked historical event. | COMBAT-04-T04, HIST-01-T02 | Integration + invariant | P0 | GDD In Memoriam |
| HIST-02-T02 | Not yet started | Backend | Create person history read model | Aggregate training, assignments, promotions, operations, wounds/death and relevant events. | Dead person's detail uses same person identity and remains accessible. | HIST-01-T03, PERS-01-T02 | Read-model tests | P1 | SDD §17 |
| HIST-02-T03 | Not yet started | Frontend | Build In Memoriam/archive view | Filter deceased personnel by war/operation/unit/year/hometown/rank/cause where data exists. | E2E opens deceased person from archive and sees service/death context. | HIST-02-T02 | E2E | P1 | SDD §20 |
| HIST-02-T04 | Not yet started | QA | Create HeavyCasualties scenario | Generate a known engagement with multiple persistent casualties/history entries. | No dead person remains active; archive/person history reconcile with engagement events. | HIST-02-T01 | Scenario regression | P1 | SDD §21 |

## HIST-03 — Operation history

**Story:** As the player, an operation becomes a readable record of planned intent versus actual events.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ---------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------ | ---------- | ------------------------ | --- |
| HIST-03-T01 | Not yet started | Backend | Create operation timeline read model | Merge Order/Project status transitions, inserted emergency actions, reports and meaningful events chronologically. | Cancelled/failed/completed plan items remain visible with causal context. | OPS-01-T02, OPS-03-T01, CMD-03-T01, HIST-01-T03 | Read-model tests | P1 | GDD evolving checklist |
| HIST-03-T02 | Not yet started | Frontend | Render operation history/timeline | Show plan evolution and linked reports/events on Operation detail. | E2E demonstrates stalled original order plus inserted emergency/revised orders without deleting history. | HIST-03-T01 | E2E | P1 | SDD §20 |

# EPIC-13 — Enemy Military Controller

Implement a simple explainable enemy controller that uses the same commands/resources and can materially disrupt player plans.

## AI-01 — Shared controller command boundary

**Story:** As architecture, human and AI controllers must obey the same domain command rules.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ----------- | -------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | --------------------------- | ------------------- | ---------- | ------------ | --- |
| AI-01-T01 | Not yet started | Architecture | Define Controller interface/application command gateway | Expose legal military commands without direct state mutation. | Both PlayerController and AIController can invoke same validated command services. | OPS-02-T03, COMBAT-01-T02 | Architecture/unit | P0 | SDD AI |
| AI-01-T02 | Not yet started | QA | Add anti-cheat controller invariants | Assert AI cannot create inventory, bypass movement, ignore assignment conflicts or spend player resources. | Intentional cheating controller fixture fails tests. | AI-01-T01, ENV-04-T06 | Invariant tests | P0 | SDD §15 |

## AI-02 — Daily tactical/operational scoring

**Story:** As the enemy, I can choose simple Hold/Advance/Attack/Withdraw/Reinforce/Resupply actions based on my situation.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ----------- | ---------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------- | --------------------- | ---------- | ---------------- | --- |
| AI-02-T01 | Not yet started | Backend | Create AI state assessment | Summarize known threat, objective, readiness, supply, geography and available formations/resources. | Assessment uses AI country's knowledge/resources only. | AI-01-T01, KNOW-01-T01 | Unit tests | P1 | SDD §15 |
| AI-02-T02 | Not yet started | Backend | Implement explainable action scoring | Score limited candidate actions with centralized weights and reason breakdown. | Fixed state gives deterministic ranking; score trace lists contributing factors. | AI-02-T01 | Unit/snapshot | P1 | SDD §15 |
| AI-02-T03 | Not yet started | Backend | Implement AI command issuance phase | Choose legal action(s) and issue through shared gateway during AdvanceDay. | AI command cannot bypass validation; failures are logged/explainable. | AI-02-T02, WORLD-03-T02 | Simulation test | P1 | SDD §13 |
| AI-02-T04 | Not yet started | Frontend | Expose AI score trace in Simulation Lab | Show candidate actions, scores, rejected actions and issued commands. | Developer can explain why enemy chose an action on a given day/seed. | AI-02-T03, ENV-06-T03 | Simulation Lab E2E | P2 | SDD §25 |
| AI-02-T05 | Not yet started | QA | Create plan-disruption enemy scenario | Enemy reinforcement/counterattack can stall or invalidate a player plan. | Scenario produces materially different next decision without AI cheating. | AI-02-T03, OPS-03-T05, COMBAT-04-T04 | Scenario regression | P0 | MVP proof loop |

# EPIC-14 — Integrated Daily Simulation, Reporting & Vertical Slice

Connect all systems in deterministic order and prove the complete MVP loop from preparation through persistent consequence.

## DAY-01 — Full AdvanceDay pipeline

**Story:** As the game, one button advances all implemented systems in a stable deterministic sequence.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------- | ---------- | -------------- | --- |
| DAY-01-T01 | Not yet started | Backend | Replace no-op phases with system phase adapters | Wire production, AI, logistics, movement, detection, combat, emergency reactions, projects/training, control, directives, aggregation, reports/events, invariants and commit. | Declared phase order matches SDD and trace records each phase duration/result. | WORLD-03-T02 and implemented system phases | System integration | P0 | SDD §13 |
| DAY-01-T02 | Not yet started | Backend | Create day simulation trace/replay descriptor | Record campaign/day/root seed, derived phase streams, player commands and simulation version sufficient for reproduction. | A failed/interesting day can be re-run from pre-day scenario/save under same version with same result. | DAY-01-T01 | Deterministic replay regression | P0 | SDD §13, §23 |
| DAY-01-T03 | Not yet started | QA | Run global invariants at day boundary | Execute registered invariants before commit in dev/test and according to production policy. | Injected invalid phase mutation blocks commit and names failing invariant. | DAY-01-T01, ENV-04-T06 | Integration regression | P0 | SDD §21 |
| DAY-01-T04 | Not yet started | Backend | Add per-phase performance timings | Measure phase time/entity counts for profiling. | Simulation Lab/logs display timing without affecting deterministic result. | DAY-01-T01 | Performance smoke | P2 | SDD §22, §25 |

## DAY-02 — Command-phase player workflow

**Story:** As the player, I can read reports, inspect state, change plan, then advance again.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | ---------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------ | ---------------- | ---------- | ------------------- | --- |
| DAY-02-T01 | Not yet started | Frontend | Connect Inbox → Map/Operation entity navigation | Report links open relevant known sector, formation, order or operation. | E2E follows a report into operation/map and returns to Command Phase. | CMD-03-T03, MAP-01-T02, OPS-03-T04 | E2E | P1 | GDD Inbox-first |
| DAY-02-T02 | Not yet started | Frontend | Connect operational revision controls after reports | Allow add/cancel/reprioritize orders and resource assignments in response to yesterday's result. | E2E changes plan after stalled order before next Advance Day. | OPS-01-T03, OPS-02-T03, OPS-03-T04, CMD-03-T03 | E2E | P0 | MVP adaptive loop |

## SLICE-01 — MVP vertical slice scenario

**Story:** As a studio, we can demonstrate the entire core promise in one reproducible scenario.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| -------------- | ------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------- | --------------------- | ---------- | ------------------------- | --- |
| SLICE-01-T01 | Not yet started | QA | Author IronGate-style vertical slice fixture | Create player/enemy countries, formations, supplier/depot, directive, operation setup and enemy posture sufficient for multi-day play. | Fixture includes no unsupported future systems and passes all invariants. | DAY-01-T01, AI-02-T05 | Scenario regression | P0 | Worked campaign example |
| SLICE-01-T02 | Not yet started | QA | Automate vertical slice golden path | Automate recruit/prepared force → procurement/logistics → Directive → Operation → Recon/Advance → enemy disruption → report → revised plan → combat → casualties/resupply → objective result. | Workflow runs headlessly and via E2E at least through the critical path with deterministic seed. | SLICE-01-T01 | System + E2E | P0 | SDD §27 |
| SLICE-01-T03 | Not yet started | QA | Add vertical slice failure-path tests | Cover insufficient funds, invalid supplier destination, blocked order, unavailable formation, resupply failure and failed/withdrawn attack. | Each failure preserves data integrity and gives actionable reason/report. | SLICE-01-T02 | E2E + integration | P0 | SDD §21 |
| SLICE-01-T04 | Not yet started | Production | Define MVP1 exit checklist | Create signoff checklist tying GDD/SDD acceptance criteria to demonstrable tests/scenarios. | Every SDD §27 criterion maps to automated or explicit manual validation evidence. | SLICE-01-T02 | Review checklist | P0 | SDD §27 |

# EPIC-15 — History-Scale Stability, Packaging & Release Readiness

Validate that the vertical slice survives long runs, migration, packaging and offline desktop distribution.

## PERF-01 — Soak and scale testing

**Story:** As engineering, we can prove simulation integrity beyond a few handcrafted days.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | ------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------- | ------------------ | ---------- | ------------ | --- |
| PERF-01-T01 | Not yet started | QA | Create synthetic army/world generators | Generate valid 1k, 10k and later larger person/entity worlds for profiling without hand-authored content. | Generated worlds pass invariants and are seed reproducible. | PERS-02-T02, ENV-06-T02 | Generator tests | P1 | SDD §22 |
| PERF-01-T02 | Not yet started | QA | Create multi-year soak runner | Run campaigns for thousands of days with scripted controller activity and periodic invariants. | No crash, negative inventory, zombie assignments or unbounded obvious corruption over target run. | PERF-01-T01, DAY-01-T01 | Soak test | P1 | SDD §21 |
| PERF-01-T03 | Not yet started | QA | Create performance budget report | Measure AdvanceDay phase timings, DB growth and memory for representative worlds. | Report identifies bottlenecks; no Rust/native extraction without measured need. | PERF-01-T02, DAY-01-T04 | Performance test | P2 | SDD §22 |

## SAVE-01 — Save migration and recovery

**Story:** As a player/developer, campaign files survive supported schema changes and failed days safely.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------- | --------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------- | ---------------------------- | ---------- | ------------ | --- |
| SAVE-01-T01 | Not yet started | Backend | Create representative prior-schema migration fixtures | Archive DB fixtures for each schema milestone and test forward migration. | Every supported prior fixture migrates to latest in CI. | ENV-03-T02 | Migration tests | P1 | SDD §18 |
| SAVE-01-T02 | Not yet started | Backend | Implement pre-destructive-migration/dev backup policy | Create backup/checkpoint before destructive migration in development/tooling as specified. | Forced migration failure leaves recoverable original DB. | SAVE-01-T01 | Integration | P2 | SDD §18 |
| SAVE-01-T03 | Not yet started | Backend | Implement pre-day recovery checkpoint strategy | Preserve enough state to recover from unexpected AdvanceDay commit failure/crash according to chosen SQLite strategy. | Test-induced failure returns to last valid committed day. | DAY-01-T01 | Crash/rollback integration | P1 | SDD §23 |

## REL-01 — Desktop release packaging

**Story:** As the product, MVP1 can be handed to a tester as a normal offline desktop application.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| ------------ | --------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------- | ---------------------- | ---------- | ----------------------------- | --- |
| REL-01-T01 | Not yet started | Desktop | Create reproducible release build command | Produce signed/unsigned development release artifact using documented build environment. | Clean CI/local release command produces launchable artifact. | ENV-02-T02, ENV-05-T01 | Build smoke | P1 | SDD §27 |
| REL-01-T02 | Not yet started | QA | Add packaged executable smoke suite | Launch built app, create/load campaign, run one day and exit/reopen with network disabled. | Core flow succeeds entirely offline in packaged build. | REL-01-T01, SLICE-01-T02 | Packaged E2E | P0 | SDD §24, §27 |
| REL-01-T03 | Not yet started | Desktop | Document Steam integration boundary | Document app ID placeholders, save path expectations and future Steamworks integration without making it a core dependency. | Core build has no Steam requirement; integration points are isolated/documented. | REL-01-T01 | Documentation review | P2 | SDD technology/distribution |

------------------------------------------------------------------------

## Backlog Summary

- **Epics:** 16
- **Stories:** 55
- **Kanban tasks/tickets:** 217

## First Coding Sequence

For a clean AI-assisted implementation, do **not** begin with gameplay tables. Complete the minimum environment spine first:

1.  `ENV-01-T01` through `ENV-01-T04` — pnpm workspace, versions, boundaries, README.
2.  `ENV-02-T01` through `ENV-02-T03` — React/TypeScript + Tauri + offline launch.
3.  `ENV-03-T01` through `ENV-03-T04` — SQLite, migrations, DB commands, transactions.
4.  `ENV-04-T01` through `ENV-04-T06` — unit/integration/E2E/invariant/RNG/check pipeline.
5.  `ENV-05-T01` — CI.
6.  `ENV-06-T01` through `ENV-06-T04` — Scenario Library + Simulation Lab shell.
7.  Only after those are green, begin `EPIC-01` and subsequent domain work.

That startup sequence is intentionally strict: the game should never have a period where core domain code exists without deterministic tests, SQLite integration tests, reproducible scenarios, and a working development shell.

## Definition of Done

A ticket is Done only when its acceptance criteria are satisfied, required tests are green, relevant invariants pass, persistent changes include migrations where required, simulation-visible behavior is inspectable through an appropriate scenario/debug surface, and documentation/design references remain accurate.
