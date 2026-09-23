# MILITARY MANAGEMENT --- MVP1 DEVELOPMENT BACKLOG

**Baseline:** rebuilt 2026-09-11 against current GDD/SDD architecture
and stress-test decisions.\
**Primary workflow:** Epic → Story → Ticket.\
**Simulation baseline:** 15-minute ticks with multi-tick `AdvanceTime`,
squad-level Contact/Engagements, cell-level Control, and military-wide
inventory.

## Status Preservation Rule

The 2026-09-11 document revision was reconciled against merged main
(`cc2fccb`). All 232 existing ticket statuses were preserved. The merged
ENV-03-T06 repair was restored, and ENV-06-T03/ENV-06-T04 remain Completed.
The 18 new stress-test refinement tickets retain Not yet started status.

**Hard rule:** every pre-existing ticket retains its original Status.
Tickets that were `Completed` or `In progress` also retain their
original ticket content verbatim in EPIC-00. No completed/in-progress
work is redefined by this rewrite.

All gameplay/domain tickets were `Not yet started` in the canonical
source and may therefore be rewritten around the new architecture while
retaining their IDs and statuses.

## Backlog Operating Rules

-   Ticket IDs remain stable references.
-   `Completed` and `In progress` tickets are immutable unless the user
    explicitly changes this rule.
-   Exact simulation formulas are not architecture blockers; create
    scenario tests and tune them.
-   Every persistent schema change requires a migration and migration
    test.
-   Every simulation-visible bug should become a regression test or
    named Scenario Library fixture where practical.
-   All randomness must be explicit and deterministic under seed.
-   A feature is complete only when its required automated tests and
    scenario visibility exist.

## Recommended Kanban Columns

`Backlog → Ready → In Progress → Code Review → QA / Scenario Verification → Done`

# EPIC-00 --- Development Environment & Engineering Foundation

Create a deterministic, testable, offline desktop development
environment that a new engineer or coding agent can clone, bootstrap,
validate, and use without manual workstation archaeology.

**Epic acceptance criterion:** A developer with a supported Windows
environment must be able to clone the repository, execute one documented
bootstrap command, and receive a fully initialized development
environment containing all project dependencies, directory structure,
configuration, SQLite schema, migrations, baseline scenarios, and
development tooling. After successful bootstrap, `pnpm dev` must open
the playable Tauri development application without additional manual
project setup.

## ENV-01 --- Bootstrap the repository

**Story:** As a developer, I need a reproducible repository, package
workspace, and one-command bootstrap so all subsequent work starts from
a known baseline.

**Clarified bootstrap target (2026-09-05):** On a fresh PC, a developer
downloads the repository and runs bootstrap to install all required
dependencies and configure a working development environment. The
existing scripts are partial implementation, not proof of that
end-to-end outcome. This audit repairs existing setup code; completing
the fresh-PC installer/bootstrap is deferred to the bootstrap tickets
and their database/scenario dependencies.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENV-01-T01 | Completed | DevEx | Initialize pnpm workspace and package manifests | Create the root pnpm workspace and package manifests; pin supported Node/pnpm versions and package-manager metadata. | Clean clone can run `pnpm install`; lockfile committed; workspace packages resolve. | None | Bootstrap smoke | P0 | SDD §2, §26 |
| ENV-01-T02 | In progress | DevEx | Enforce Node and pnpm versions | Configure Corepack/packageManager and explicit version checks. | Unsupported versions fail with actionable remediation; supported versions pass locally and in CI. | ENV-01-T01 | Version-check test | P0 | SDD §25 |
| ENV-01-T03 | Completed | Architecture | Create workspace package boundaries | Create `apps/desktop`, application, domain, simulation, persistence, shared, scenarios, tests, scripts, docs and dev-data boundaries. | Packages typecheck; domain/simulation do not depend on React/Tauri; documented dependency direction holds. | ENV-01-T01 | Architecture/typecheck smoke | P0 | SDD §26 |
| ENV-01-T04 | In progress | DevEx | Add environment verification script | Implement read-only environment checks for Node, pnpm, Rust/Cargo, Tauri prerequisites, WebView/build tools, and project readiness. | Script returns non-zero on unmet requirements and prints precise remediation. | ENV-01-T02 | Verification fixture/smoke | P0 | SDD §25.3 |
| ENV-01-T05 | In progress | DevEx | Implement idempotent Windows bootstrap | Create `scripts/bootstrap.ps1` that verifies prerequisites, installs packages, provisions directories/config, initializes DB/migrations/seeds, and runs smoke validation. | Running bootstrap twice is safe; existing config/data are not destroyed; successful run ends with `pnpm dev` instruction. | ENV-01-T03, ENV-01-T04 | Fresh-clone + repeat-run bootstrap tests | P0 | SDD §25.2 |
| ENV-01-T06 | In progress | DevEx | Add macOS/Linux bootstrap companion | Create `scripts/bootstrap.sh` with equivalent project-local setup where practical and clear prerequisite remediation. | Supported non-Windows environment can reach project-ready state without divergent project behavior. | ENV-01-T05 | Shell bootstrap smoke | P1 | SDD §25.2 |
| ENV-01-T07 | Completed | Configuration | Add environment configuration templates | Add `.env.example`; bootstrap creates `.env.local` only when absent; document development paths/flags. | Existing `.env.local` is never overwritten by bootstrap. | ENV-01-T05 | Idempotence/config test | P0 | SDD §25.4 |
| ENV-01-T08 | In progress | DevEx | Add root developer command surface | Define stable root commands for dev/build/test/check/doctor/database/scenario workflows. | Routine development requires no manual package-directory or internal tool commands. | ENV-01-T03 | Command smoke | P0 | SDD §25.1 |
| ENV-01-T09 | In progress | Documentation | Create root developer README | Document prerequisites, bootstrap, `pnpm dev`, checks/tests, DB commands, Simulation Lab, build, recovery, and troubleshooting. | New developer can reach a running dev build using README alone. | ENV-01-T05, ENV-01-T08 | Fresh-clone manual validation | P0 | SDD §25 |

## ENV-02 --- Desktop application shell and approved frontend foundation

**Story:** As a developer, I need the approved frontend stack running
inside the native game window so all product work starts from one
coherent UI system.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENV-02-T01 | Completed | Frontend | Create React + TypeScript + Vite application shell | Create the desktop UI package with strict TypeScript and Vite development/build configuration. | Root `pnpm dev` can start frontend through the project orchestration; typecheck succeeds. | ENV-01-T03 | UI smoke | P0 | SDD §2 |
| ENV-02-T02 | Completed | Desktop | Integrate Tauri desktop shell | Wrap the UI in Tauri and configure local development/production builds. | `pnpm dev` opens a dedicated Tauri window; `pnpm build` produces launchable desktop artifact; no external browser required. | ENV-02-T01 | Desktop launch smoke | P0 | SDD §2, §25.1 |
| ENV-02-T03 | Completed | Frontend | Configure Tailwind v4 and semantic design tokens | Add Tailwind and semantic tokens for surfaces, text, borders, operational states and intelligence states. | Core shell uses semantic tokens; arbitrary palette classes are not required for product-state meaning. | ENV-02-T01 | Style/build smoke | P0 | SDD §2.1 |
| ENV-02-T04 | Completed | Frontend | Install shadcn/ui with Base UI primitives | Establish in-repo UI primitives and approved component-generation convention. | Representative Button/Dialog/Tabs/Tooltip render; source lives in repository. | ENV-02-T03 | Component smoke | P0 | SDD §2 |
| ENV-02-T05 | Completed | Frontend | Add Lucide icon foundation | Configure Lucide React and icon usage convention. | Representative navigation/status icons render without another icon family. | ENV-02-T04 | Component smoke | P1 | SDD §2 |
| ENV-02-T06 | Completed | Frontend | Configure approved frontend utility libraries | Add Zustand, React Hook Form, Zod, TanStack Table v9, and Recharts without direct Redux dependencies/imports or overlapping alternatives; Recharts-internal Redux is permitted. | Each dependency is available; a minimal typed example/test proves integration; campaign state is not placed in Zustand. | ENV-02-T04 | Integration/component smoke | P0 | SDD §2, §2.2 |
| ENV-02-T07 | Completed | Frontend | Create reusable game component layer | Establish `components/game` and initial DataTable/status/readiness/intel component contracts using approved primitives. | Product screens can compose shared game components instead of one-off UI implementations. | ENV-02-T04, ENV-02-T06 | Component tests | P1 | SDD §2.1 |
| ENV-02-T08 | Completed | Frontend | Add base application navigation | Add placeholders for Inbox, Strategic Map, Operations, Military, Personnel, Logistics/Procurement, History, and dev-only Simulation Lab. | All routes reachable; Simulation Lab hidden by release configuration. | ENV-02-T04 | Navigation E2E | P0 | SDD §20, §25 |
| ENV-02-T09 | Completed | Desktop | Verify canonical Tauri HMR workflow | Confirm `pnpm dev` opens Tauri, uses development SQLite path when available, and React/Vite changes hot reload without browser-only gameplay path. | Manual/automated smoke demonstrates save-edit-refresh cycle in Tauri; browser convenience does not define alternate behavior. | ENV-02-T02, ENV-02-T08 | Dev workflow smoke | P0 | SDD §25.1 |
| ENV-02-T10 | Completed | Desktop | Verify offline production startup | Ensure production app requires no hosted backend, account, external browser, or always-on network. | Built app reaches main shell with networking disabled. | ENV-02-T02 | Offline packaging smoke | P0 | SDD §24 |

## ENV-03 --- SQLite and migrations

**Story:** As a developer, I need a real local SQLite persistence layer
and migrations available from day one.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENV-03-T01 | Completed | Backend | Select and integrate SQLite bridge/query layer | Choose the minimal Tauri-compatible SQLite driver/query implementation behind repository abstractions; document the choice. | Development app can create/open local DB; UI has no direct DB access; foreign keys enabled. | ENV-02-T02 | SQLite integration smoke | P0 | SDD §18, §19 |
| ENV-03-T02 | Completed | Backend | Create migration runner and schema version table | Add ordered migrations and schema-version tracking. | Fresh DB migrates to latest; migrations run once; current version inspectable. | ENV-03-T01 | Fresh + repeat migration tests | P0 | SDD §18 |
| ENV-03-T03 | Completed | DevEx | Add DB developer commands | Implement `pnpm db:migrate`, `pnpm db:reset`, `pnpm db:seed`, and DB path/diagnostic support. | Commands operate from repository root; reset affects development data only. | ENV-03-T02, ENV-01-T03 | CLI smoke | P0 | SDD §18, §25.1 |
| ENV-03-T04 | Completed | Backend | Define transaction helper | Create reusable transaction boundaries for gameplay commands and AdvanceTime tick commits. | Forced failure rolls back all writes in real-SQLite integration test. | ENV-03-T01 | Rollback integration | P0 | SDD §18, §23 |
| ENV-03-T05 | Completed | DevEx | Integrate database readiness into bootstrap and doctor | Bootstrap creates/migrates/seeds only as needed; doctor reports DB/migration health without mutation. | Fresh clone becomes DB-ready; repeated bootstrap preserves existing DB; doctor is read-only. | ENV-03-T02, ENV-03-T03, ENV-01-T03 | Fresh/repeat bootstrap DB test | P0 | SDD §25.2, §25.3 |
| ENV-03-T06 | Completed | Configuration | Repair native environment template parsing | Quote the default app name and validate the shipped template with the native dotenv parser. | Template parses completely; database path resolves; local startup configuration is preserved. | ENV-03-T03 | Native parser regression + read-only DB status | P0 | SDD §21 |

## ENV-04 --- Automated test foundation

**Story:** As a developer, I need fast test layers and CI before
simulation code exists so every system is born testable.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENV-04-T01 | Completed | QA | Configure Vitest unit/integration runner | Configure Vitest with coverage, aliases and deterministic environment. | `pnpm test` fails non-zero on failures and produces coverage. | ENV-01-T03 | Self-test | P0 | SDD §21 |
| ENV-04-T02 | Completed | QA | Configure React Testing Library | Add component test utilities using the approved UI stack. | Representative game/UI component renders and is interactable in test. | ENV-02-T04, ENV-04-T01 | Component smoke | P0 | SDD §21 |
| ENV-04-T03 | Completed | QA | Create real-SQLite test harness | Create disposable SQLite DBs with migrations applied automatically. | Isolated tests leave no persistent state and can exercise repositories. | ENV-03-T02, ENV-04-T01 | Repository integration smoke | P0 | SDD §21 |
| ENV-04-T04 | Completed | QA | Configure Playwright E2E harness | Configure representative player workflow tests with trace/screenshots on failure. | Smoke test launches supported app workflow, navigates and asserts content. | ENV-02-T08 | E2E smoke | P0 | SDD §21 |
| ENV-04-T05 | Completed | QA | Configure fast-check property testing | Add property-testing support for invariants/state machines where useful. | Example property test runs from root test workflow. | ENV-04-T01 | Property smoke | P1 | SDD §21 |
| ENV-04-T06 | Completed | QA | Create invariant test framework | Registry/runner supports automated tests and Simulation Lab. | Intentional invalid fixture fails with precise invariant report. | ENV-04-T01 | Invariant framework tests | P0 | SDD §21 |
| ENV-04-T07 | Completed | QA | Create deterministic RNG service | Implement explicit seeded RNG/derived streams and prohibit uncontrolled simulation `Math.random()`. | Same seed reproduces sequence; simulation direct randomness is lint/review blocked where practical. | ENV-01-T03 | RNG tests | P0 | SDD §13 |
| ENV-04-T08 | Completed | DevEx | Configure ESLint, Prettier and strict TypeScript checks | Establish shared code-quality configuration across workspace. | Root lint/format/typecheck commands cover all packages. | ENV-01-T03 | Config smoke | P0 | SDD §2 |
| ENV-04-T09 | Completed | DevEx | Add aggregate `pnpm check` | Run format check, lint, typecheck, unit/integration and critical invariants in stable order. | One root command is suitable for pre-commit/pre-PR validation. | ENV-04-T01, ENV-04-T08 | CI execution | P0 | SDD §25.1, §30 |
| ENV-04-T10 | Completed | Configuration | Remove deprecated TypeScript baseUrl | Remove redundant baseUrl settings while retaining relative path aliases. | Root and desktop typechecks and frontend build pass without baseUrl or deprecation suppression. | ENV-04-T08 | Typecheck + frontend build | P1 | SDD §2 |

## ENV-05 --- CI and diagnostics

**Story:** As a team, we need every change automatically validated and
diagnosable.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENV-05-T01 | Completed | DevOps | Create CI pipeline | Run install, lint, typecheck, unit/integration tests, migrations and E2E smoke on supported environment. | Pull-request CI is reproducible and fails on required quality gates. | ENV-04-T09, ENV-03-T02 | CI self-validation | P0 | SDD §21 |
| ENV-05-T02 | Completed | Backend | Create structured development logger | Add logs with campaign/day/entity/system phase/seed context. | Simulation errors can include enough state references to reproduce. | ENV-01-T03 | Logger tests | P1 | SDD §23 |
| ENV-05-T03 | Completed | QA | Add test artifact retention | Retain failure logs, screenshots, traces and DB fixtures where appropriate. | Failed E2E/scenario jobs expose reproducible artifacts. | ENV-05-T01 | Forced-failure verification | P1 | SDD §21, §23 |

## ENV-06 --- Scenario framework bootstrap

**Story:** As a developer, I need reusable deterministic scenarios from
the beginning so no feature requires tedious manual setup.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ENV-06-T01 | Completed | QA | Create scenario definition interface | Define metadata, seed, builder/data, invariants, tags and optional run conditions. | Scenario can be registered, listed, built, reset and run under fixed seed. | ENV-04-T03, ENV-04-T07 | Scenario framework tests | P0 | SDD §21 |
| ENV-06-T02 | Completed | QA | Create scenario builders/factories | Add deterministic builders for campaign, geography, people, formations, inventory, supplier and operation placeholders. | Builders create valid minimal entities with targeted overrides. | ENV-06-T01 | Builder/invariant tests | P0 | SDD §21, §26 |
| ENV-06-T03 | Completed | Frontend | Create Simulation Lab shell | Build dev-only page with Load, Reset, Advance 1/N Days, seed override and invariant controls. | Controls invoke application layer without direct DB mutation. | ENV-02-T08, ENV-06-T01 | Simulation Lab E2E | P0 | SDD §21, §25 |
| ENV-06-T04 | Completed | QA | Create baseline EmptyWorld scenario | First minimal valid scenario for environment/regression checks. | Loads via UI/programmatically; invariants pass; same seed yields same state. | ENV-06-T02 | Scenario regression | P0 | SDD §21 |

## DOCS-01 --- Build document maintenance

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DOCS-01-T03 | Completed | Documentation | Define title-screen and Home save scope | Record Load/Quit on the title screen and Save on Home; retain campaign creation and clarify outstanding save semantics before implementation. | GDD, SDD and campaign tickets agree; manual create/save/quit/reopen/load checks are explicit; existing statuses remain unchanged. | DOCS-01-T02 | Documentation and table review | P1 | GDD §21; SDD §21, §24 |
| DOCS-01-T02 | Completed | Documentation | Make PR handoffs teach usage and testing | Require clear change explanations, applicable API examples and frontend manual testing instructions. | Agent contract, completion workflow and PR template agree; examples use existing APIs and QA distinguishes executed checks from suggested steps. | DOCS-01-T01 | Documentation and formatting review | P1 | Agent workflow |
| DOCS-01-T01 | Completed | Documentation | Reconcile the revised build documents | Adopt the new GDD/SDD and detailed backlog; restore Markdown tables and merged ticket history. | Existing statuses and protected ticket content match merged main; new tickets and design detail are retained; table columns and dependency IDs validate. | ENV-06-T04 | Document structure and status audit | P0 | GDD §25; SDD §31 |

------------------------------------------------------------------------

# EPIC-01 --- Campaign, World & Time Foundation

Implement persistent campaign identity, the MVP geography hierarchy, and
the 15-minute continuous simulation clock.

## WORLD-01 --- Campaign lifecycle

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WORLD-01-T01 | Completed | Backend | Create Campaign entity and persistence | Persist campaign identity, root seed, authoritative game timestamp, schema/simulation version and status. Support multiple separate save files with exactly one campaign per save database. | Campaign round-trips through SQLite without identity/time/version loss; a second campaign in the same save database is rejected; separate save files remain independent. | ENV-03-T02, ENV-04-T03 | Unit + SQLite integration | P0 | SDD §5, §7, §21 |
| WORLD-01-T02 | Completed | Backend | Implement create campaign command | Create root campaign metadata transactionally in a new save file; default blank names/seeds and include real creation time plus a unique ID in the filename. | Create returns a usable persisted campaign; duplicate/invalid creation fails cleanly without replacing existing saves; custom/default names and seeds work independently of the fixed game start date. | WORLD-01-T01 | Command + SQLite creation/transport tests | P0 | GDD §21; SDD §20, §21 |
| WORLD-01-T03 | Completed | Backend | Implement campaign load/save metadata | List/load local campaign metadata and validate schema/simulation versions; Save confirms committed state in the selected current file without creating a checkpoint/copy. | Valid saves load; damaged/incompatible entries report actionable errors without hiding healthy saves; saving preserves identity and current committed state across reopen; failed loads/saves do not replace data or lose the prior selection. | WORLD-01-T02 | Application + SQLite compatibility/durability + transport tests | P0 | GDD §21; SDD §21 |
| WORLD-01-T04 | Completed | Frontend | Build title screen and Settings save controls | Always open the title screen on startup with New Campaign, Load Campaign and Quit; provide current campaign information, Save and Quit to title screen in the in-campaign Settings screen. New Campaign accepts optional name and seed; other options/settings are out of this initial scope. | Startup shows the title screen even with existing saves; create, save, quit the app, reopen and load preserves campaign state; controls call native/application behavior and surface failures; provide repeatable Tauri manual QA steps and automated workflow coverage. | WORLD-01-T02, WORLD-01-T03 | Component + E2E + Tauri manual QA | P1 | GDD §21; SDD §24 |

## WORLD-02 --- World geography

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WORLD-02-T01 | Completed | Backend | Create Country entity and persistence | Persist country identity (one country per side), player/AI ownership and signed procurement funds in the shared world currency; reserve the government relationship for GOV-01-T01. | Countries round-trip and remain campaign-scoped; exact negative balances are preserved; duplicate identities, cross-campaign references and multiple player countries are rejected. | WORLD-01-T01 | Unit + integration | P0 | GDD §5 |
| WORLD-02-T02 | Completed | Backend | Create Region and Sector entities | Persist fixed Country / Region / Sector hierarchy with configurable grid dimensions and positions (initial test: 2x2 regions, 3x3 sectors per region); movement edges remain WORLD-02-T04. | Valid default/custom hierarchies round-trip; orphan/cross-campaign parents, overlapping or out-of-bounds positions and changes to fixed geography are rejected. | WORLD-02-T01 | Integration + invariant | P0 | GDD §5 |
| WORLD-02-T03 | Completed | Backend | Define Operational Cell classification metadata | Define required terrain and zero or one optional infrastructure feature per operational cell; the whole cell remains one objective. | Forest/open-terrain/urban-area cells can have no infrastructure or one road/bridge/factory/airfield/port/base; invalid or multiple features and sub-targets are rejected. | WORLD-02-T02 | Configuration + invariant | P0 | GDD §5.1; SDD §6 |
| WORLD-02-T04 | Completed | Backend | Implement geography connection model | Represent explicit bidirectional cell/sector connections between cardinal neighbors only; diagonal travel requires intermediate steps. | Diagonal/distant/self/duplicate/missing-endpoint and mixed-scope edges are rejected; minimum-hop traversal is deterministic and never infers a route through blocked corners. | WORLD-02-T02, WORLD-02-T03 | Invariant + query tests | P0 | SDD §6 |
| WORLD-02-T05 | Completed | QA | Create BorderCrisis geography scenario | Build a compact two-country map with terrain/infrastructure cells suitable for movement/contact/control tests. | Scenario passes invariants and is reusable by later stories. | WORLD-02-T04 | Scenario regression | P1 | GDD §21 |

## WORLD-03 --- Simulation time

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WORLD-03-T01 | Completed | Backend | Create 15-minute game clock service | Implement authoritative campaign timestamp and fixed 15-minute tick advancement. | Clock advances exactly one configured tick; 96 ticks equals 24 hours. | WORLD-01-T01 | Clock/unit tests | P0 | GDD §4; SDD §7 |
| WORLD-03-T02 | Completed | Backend | Create AdvanceTime orchestrator shell | Advance repeated 15-minute ticks until requested horizon or interrupt flag. | A 24-hour request can execute up to 96 ticks and stop cleanly after any committed tick. | WORLD-03-T01, ENV-03-T04 | Integration + deterministic trace | P0 | SDD §7, §23 |
| WORLD-03-T03 | Completed | QA | Add failed-tick rollback regression | Prove one invalid tick cannot partially mutate persistent state. | Forced failure rolls back the tick and leaves prior committed ticks valid. | WORLD-03-T02 | SQLite rollback integration | P0 | SDD §21 |
| WORLD-03-T04 | Completed | Frontend | Add time-advance controls and interruption reason | Open the Advance Time screen directly from the primary action; show incremental committed clock progress and interruption reason without a required duration picker. Coordinate scope with TIME-01; full feed/overview and pause lifecycle remain those dependent tickets. | UI shows progress while advancing without per-tick clicks or an invisible time jump; surfaces Decision Point/error interruption reason and never presents rolled-back progress. | WORLD-03-T02 | Component + E2E | P1 | GDD §4; SDD §24 |

# EPIC-02 --- Personnel, Careers & Formations

Implement persistent individual service members, command positions,
hierarchy, training-ready assignments, and formation summaries.

## PERS-01 --- Persistent people

**Story:** As the game, every service member is a persistent inspectable
person.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PERS-01-T01 | Completed | Backend | Create Person entity/schema | Implement campaign/country ownership, citizenship, birth date with derived age, configurable rank reference, enlisted/officer track, training stage separate from availability, wound severity, experience and game-time timestamps. Add reusable seeded recruit generation with low-biased attributes and occasional individual strengths. | Person round-trips and validates six 0-100 attributes (Marksmanship, Fieldcraft, Fitness, Discipline, Technical, Leadership), dates and status/wound consistency; enlisted/officer recruits share the model; fixed seed reproduces generated recruits and distribution tests verify mostly low values with occasional strengths. No training progression or formation implementation. | WORLD-01-T01 | Unit + integration | P0 | SDD §5, §11 |
| PERS-01-T02 | Completed | Backend | Create person repository/search | Support ID lookup and composable validated filters for current person identity/categories, attributes, experience, age and dates, with stable bounded pagination. Assignment filtering belongs to PERS-02-T03 once assignments exist. | Combined filters return campaign-scoped stable results; invalid fields/operators/ranges reject; literal name search and page boundaries are tested; all statuses remain searchable. | PERS-01-T01 | Repository tests | P1 | SDD §19 |
| PERS-01-T03 | Completed | Frontend | Build Personnel list/detail read models | Expose roster/search and persistent person detail with status/history placeholders. Include a Career section shell and backend sorting across the full filtered dataset with stable pagination; final career content is PERS-01-T06. | Person can be found and opened by ID/name; column headers toggle full-result sorting, filters constrain inputs, Back retains applied state, and killed bios display recorded death dates or an explicit unknown. | PERS-01-T02 | Read-model tests + E2E | P1 | SDD §20 |
| PERS-01-T04 | Completed | QA | Add personnel lifecycle invariants | Dead/retired cannot occupy active positions; conflicting primary assignments prohibited. | Invalid fixtures fail exact invariant checks. | PERS-01-T01, ENV-04-T06 | Invariant tests | P0 | SDD §21 |
| PERS-01-T05 | Completed | Backend | Separate shared Person identity from military service | Migrate shared identity/life data and optional MilitaryService through composition; adapt lookup/search while preserving existing people. | Civilian identity requires no military rank/track; existing IDs, attributes, birth dates and military data survive migration/reopen; absent and former service remain distinct. | PERS-01-T02 | Migration + domain + repository regression | P0 | GDD Career and qualification records; SDD shared Person transition |
| PERS-01-T06 | Not yet started | Frontend | Complete MVP Career section | Present service track/rank, assignments, dated history and per-course Training & Certificates on Person detail. | Completed, active-progress and enrolled-not-started courses display independently; civilian records show no invented career; former-person history remains accessible. | PERS-01-T03, PERS-01-T05, HIST-02-T02, TRAIN-01-T04 | Component + read-model + E2E | P0 | GDD Career and qualification records |
| PERS-01-T07 | Not yet started | Full stack | Expose currently persisted personnel and service records | Expand person detail to show supported identity, demographics, all attributes, service dates/rank/track/status/experience, health, current formation/role, earned certificates and dated assignment history. Reuse real persisted records; missing data stays explicitly unknown/empty. Full training progress and other future career events remain PERS-01-T06. | A generated person exposes its actual supported data; transfers show old/new assignments with dates/reasons after reload; return preserves filters/expansion; no fabricated wounds, promotions or deployments. | PERS-02-T06, PERS-01-T03, PERS-02-T03, TRAIN-01-T07 | Read-model + component + E2E | P1 | GDD Initial-load inspection and organization |

## PERS-02 --- Formation hierarchy

**Story:** As military leadership, I can inspect a real hierarchy built
from persistent people and formations.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PERS-02-T01 | Completed | Backend | Create Formation entity/schema | Persist Squad → Platoon → Company → Battalion with adjacent parent links, nullable leader and training/operational purpose. Store configurable infantry strength targets; vacancies are valid. Reserve null cell location until GRID-01-T03; optional generic containers remain deferred. | Formations round-trip, reject incompatible hierarchy/purpose/ownership and invalid leaders, and permit standalone or understrength formations without inventing personnel. | PERS-01-T01, WORLD-02-T02 | Unit + integration + migration | P0 | GDD Formation organization and strength; SDD Formation persistence contract |
| PERS-02-T02 | Completed | Backend | Implement formation hierarchy service | Add/remove child formations and detect self/cycles/incompatible hierarchy. | Cycles/self containment impossible; moves update both relationships transactionally. | PERS-02-T01 | Unit + invariant | P0 | SDD §21 |
| PERS-02-T03 | Completed | Backend | Implement personnel assignment service | Assign people to persistent formation billets/roles and leaders to command positions; recruits and officer recruits join appropriate training formations, while qualified personnel fill suitable operational vacancies. Require completed Basic Training certification for deployable units through a shared eligibility policy. Consume person-scoped completed-certificate evidence through an explicit qualification boundary. Tests may attach mock Basic Training certificates to ready soldiers; do not infer certification from training_stage. Certificate persistence and awards remain TRAIN-01; preserve low-stat recruit generation. Production integration must not silently substitute mock evidence. | One active primary assignment enforced; unavailable personnel and unqualified operational assignments rejected; transfers preserve person identity; extend person search with assignment filters. Enrollment alone never qualifies; commands reject ineligible requests independent of UI filters. | PERS-02-T09 | Unit + integration | P0 | SDD §11 |
| PERS-02-T04 | Completed | Backend | Create formation aggregation read model | Compute descendant personnel counts, readiness inputs, leader, status, location, and inventory placeholders. | Higher formation summary derives from children without duplicate authoritative roster. | PERS-02-T02, PERS-02-T03 | Unit/read-model tests | P1 | SDD §7, §11 |
| PERS-02-T05 | Completed | Frontend | Build Military Organization browsing | Expand formation rows with own leader, combined staffing and vacancies; reveal personnel and children inline. Search each character with ancestor paths, retain browsing state on return from a person record, derive Awaiting Assignment and link former personnel through History. Replace separate Personnel sidebar destination while preserving existing record links. | E2E navigates Battalion → Company → Platoon → Squad → Team/person and preserves search, expansion and focus on return. Empty/error states work; search does not change staffing totals; native reads scope to the selected campaign and player country. | PERS-02-T04 | Native + component + E2E | P1 | SDD §20 |
| PERS-02-T10 | Completed | Frontend + Backend | Assign unassigned personnel to a battalion vacancy | Add on an unassigned row opens a battalion dropdown containing only battalions with an eligible vacant team billet for that person. Submit selects the first eligible vacancy in stable ID order through the assignment service. Revalidate within the write transaction and refresh authoritative rows and counts. Reuse a shared starting-roster builder for New Campaign: create the agreed 100 personnel and fill compatible vacancies once during creation; use the same automatic placement in the developer fixture, with unassigned setup reserved for automated Add tests. | New campaigns persist their initial roster and assignments atomically; reload never reseeds; incompatible or excess personnel remain unassigned. No duplicate assignment, foreign-country destination, unavailable person or unqualified billet can be accepted. Empty choices explain no eligible vacancies; stale submissions fail safely; E2E moves a certified soldier from Awaiting Assignment into a team. | PERS-02-T05, TRAIN-01-T07 | Native + E2E | P1 | GDD Military Organization |
| PERS-02-T06 | Completed | QA | Create PeacefulSmallArmy scenario | Build PeacefulSmallArmy as a definition under packages/scenarios/src that composes shared builders and production creation/assignment APIs. Add a root scenario:generate command accepting scenario ID and seed, validating current-system requirements and writing a fresh ordinary campaign save without overwriting existing saves. Default to two countries, each with three infantry battalions, 600 enlisted graduates, 40 officers and nine recruits. Fill compatible vacancies; officers and excess personnel remain unassigned. Configure counts/names/controller and funds per country; author supported person data, real certificates and initial assignment history, with fixed country/region/sector geography and no active fighting/orders. Reuse useful test setup helpers without importing test suites or bypassing rules. | Generated save loads through Load Campaign, displays in Military/Personnel and passes invariants; fixed seed/version reproduces scenario content; failures leave no loadable partial save. Command prints save identity/path. Declare unsupported systems explicitly; test mocks are not persisted qualifications. Use TRAIN-01-T07 earned-certificate evidence for authored trained soldiers. | PERS-02-T03, PERS-02-T05, TRAIN-01-T07, ENV-06-T02 | Scenario + command + save round-trip | P0 | SDD §21 |
| PERS-02-T07 | Completed | Design | Define generated formation naming and earned nicknames | Design natural official designations using branch-appropriate US military conventions and persistent designations; keep nicknames separate and explore names arising from actual formation history rather than a fixed stock-name collection. | Use agreed country/branch top-level numbering, parent-scoped subordinate names and no retired-number reuse. Finish template and transfer-collision rules. Nicknames are optional; earned-name/patch generation, player nickname permissions and disbandment mechanics are deferred beyond this naming scope. Specify deterministic generation and persistent allocation, then create scoped implementation tickets. Regiment is an illustrative future echelon, not new hierarchy scope here. | PERS-02-T01 | Design review + naming examples | P2 | GDD Formation names and retained identities; SDD Future formation naming and history boundary |
| PERS-02-T08 | Completed | Design | Define formation types, organization templates and billets | Agree combat-essential MVP types/compositions, child-template references, direct billets and compatibility rules. Record US Army reference organizations separately; provide an English authoring worksheet and content-definition contract. | Worked company-to-squad examples specify combat-essential command roles/counts and qualifications/equipment, plus training assignment needs. Record sources/era and omitted support elements. Define compatible subordinate variations and persistent, non-player-commandable teams; demonstrate future template authoring without promising new simulation behavior. Player customization and reorganization remain deferred. | PERS-02-T02 | Design review + organization examples | P0 | GDD Formation types and organization templates; SDD Organization template and billet boundary |
| PERS-02-T09 | Completed | Backend | Implement formation templates and persistent billets | Add agreed type enums, one authoritative validated content catalog, persistent non-player-commandable teams beneath squads, generic transactional instantiation and vacant billet persistence. Choose the catalog representation to fit the stack and integrate hierarchy compatibility. Translate reviewed worksheets to data without a runtime prose parser. | Preserve existing formation IDs while adding team identity and reconciling legacy four-squad targets with the three-rifle-squad MVP platoon; reject invalid references/cycles/compositions atomically; round-trip stable IDs and direct/child billets; template changes do not rewrite instances; create no people/equipment. Test approved subordinate variations and vacancy behavior. Define template provenance and existing-formation migration without guessing assignments. | PERS-02-T08 | Unit + property + migration + integration | P0 | SDD Organization template and billet boundary |
| PERS-02-T11 | Completed | Full stack | Create top-level formations and transfer selected enlisted personnel | Military Organization creates a top-level infantry battalion with its template children and empty billets; no new people. Row checkboxes select multiple enlisted soldiers; choose a destination battalion and fill compatible vacancies using existing assignment rules. Player reorganization is undeployed-only for source, destination and affected descendants; preserve physical locations. Interim starter workflow explicitly treats unlocated formations as undeployed and co-located; reject these commands if any player formation has a location until deployment/location integration exists. Preview eligible transfers, leave incompatible people in place, recheck on submit and report outcomes; unexpected failures roll back the whole transaction. | Same-country ownership, capacity, qualification and stale-assignment checks; each successful transfer atomically records old/new billet, date and reason; rejected moves leave prior assignment intact; UI refreshes both formations and preserves navigation context. | PERS-02-T06, PERS-02-T10, PERS-02-T09 | Native transaction + component + E2E | P1 | GDD Initial-load inspection and organization |
| PERS-02-T12 | Completed | Frontend | Browse military with a full-width formation drill-down | Top-level formation cards show real leader/type/staffing context. Selecting a card shows summary, breadcrumbs, child cards and the full descendant roster. Search jumps to formations or people. Preserve person-return context; clear hover/focus states and section separation. | Keyboard-operable overview and drill-down; correct recursive roster and totals; awaiting Add preserved; empty/error states; responsive layout; no invented history or new mutations. | PERS-02-T05, PERS-02-T10 | Component + E2E | P1 | GDD Military Organization |
| PERS-02-T13 | Not yet started | Backend | Persist deterministic official formation designations | Implement PERS-02-T07 templates, validated naming scopes and transactional allocation reservations. Add optional independent nickname storage without generation or editing UI. Integrate creation and preserve legacy names; settle explicit branch storage and migration before implementation. | Deterministic names, no duplicate or retired-number reuse, rollback and save/load; independent country scopes; ordinals/letters and standalone cases tested; stable IDs unchanged. | PERS-02-T07, PERS-02-T09 | Unit + migration + integration | P1 | docs/design/formation_naming.md |
| PERS-02-T14 | Not yet started | Backend | Preserve designation history on formation transfers | Retain available local names; rename only incoming formations on destination collisions using the naming allocator. Record old/new parent and designation with date/reason atomically. Integrate undeployed-only eligibility; resolve its authoritative dependency at kickoff before enabling transfers. | No mutation on ineligible or failed transfers; children retain local names and IDs; personnel and locations unchanged; history and allocation survive reload. No absorption or disbandment command. | PERS-02-T13, PERS-02-T02 | Integration + invariant | P1 | docs/design/formation_naming.md |

## PERS-03 --- Promotion and command appointments

**Story:** As military leadership, qualified people can progress and
fill command roles.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PERS-03-T01 | Not yet started | Backend | Create rank/qualification configuration | Define MVP enlisted/officer ranks, enlisted NCO classification and explicit billet/rank compatibility in data. Use the agreed US Army baseline: team leader Sergeant, squad leader Staff Sergeant, platoon leader Lieutenant, company commander Captain, battalion commander Lieutenant Colonel. Requirements belong to the position, not a formation-wide maximum rank. Confirm permitted adjacent-rank exceptions at kickoff; do not infer that every higher rank qualifies for every lower position. | Rules are centralized and testable; no UI hard-coded rank ordering; test the five baseline leadership positions and incompatible ranks. Reject private-to-NCO-billet and unqualified officer-recruit appointments; NCO is not a third career track. | PERS-01-T01 | Unit tests | P1 | GDD Initial leadership appointments; SDD Leadership eligibility in templates |
| PERS-03-T02 | Not yet started | Backend | Implement promote person command | Validate eligibility/vacancy policy inputs and append promotion event. Rank changes do not automatically appoint, transfer or resize a formation. | Valid promotion updates rank/history; invalid promotion returns reason. | PERS-03-T01 | Unit + integration | P1 | SDD §19 |
| PERS-03-T03 | Not yet started | Backend | Implement appoint formation commander command | Appoint an eligible person to the single direct leadership position in an operational formation using shared rank and certificate rules; leave the position vacant when no suitable candidate exists. Appointment is separate from promotion. Deputies and senior-enlisted support positions are deferred. | Old/new appointment state and history remain consistent; appointment does not change rank or displace another leader merely because a higher-ranked person arrives. | PERS-03-T01, PERS-02-T03 | Integration + invariant | P1 | GDD commander/person model |
| PERS-03-T04 | Not yet started | Frontend | Add promotion/appointment controls | Expose minimal eligible actions on person/formation views. | E2E performs a valid appointment and sees updated hierarchy. | PERS-03-T02, PERS-03-T03 | E2E | P2 | SDD §20 |
| PERS-03-T05 | Not yet started | Backend | Implement acting team and squad leadership succession | On leader unavailability, select available team leaders for squad command and available team members for vacated team command by rank, Leadership, then stable ID. Acting duties retain permanent rank; emergency team appointments may use non-NCOs. | Atomic release/reassignment and causal history; test ties, no candidates, unavailable candidates, and no duplicate primary assignments. Define missing-team-leader fallback at kickoff. | PERS-03-T01, PERS-02-T03, HIST-01-T02 | Unit + invariant + integration | P1 | GDD Team leadership, shared engagements and self-preservation |

## PERS-04 --- Practice-based attribute development

**Story:** Personnel improve the attributes used in their activities, independently
of military rank. This records a future design task; it does not expand the current
formation ticket into progression implementation.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PERS-04-T01 | Not yet started | Design | Define practice-based attribute progression | Agree how training and practical service/operational activities improve relevant attributes. Define the role of stored experience separately from military rank; review promotion assumptions with PERS-03 before implementation. | Record worked activity-to-stat examples, credit for success/failure, gain curves/rates, 0–100 bounds and repeat-action safeguards. Preserve zero duplicate training gains. Explicitly decide whether numbered levels are needed; create scoped implementation/integration tickets with dependencies after these decisions. | PERS-01-T01 | Design review + worked examples | P1 | GDD Practice-based attribute development; SDD Personnel attribute progression boundary |

# EPIC-03 --- Training & Replacement Pipeline

Implement basic and officer training, standards, capacity, graduation,
failure, and assignment/replacement behavior.

## TRAIN-01 --- Training programs

**Story:** As military leadership, I can put recruits through timed
training with chosen standards.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TRAIN-01-T07 | Completed | Backend | Persist earned training certificates | Store stable person/campaign/course-scoped completed-certificate evidence with earned campaign time and provenance. Implement the assignment qualification reader using the same transaction. Provide explicit authored fixture certificates; never infer awards from training_stage. Command rank eligibility stays denied until its owning policy exists. | Save/reopen retains awards; duplicate and cross-campaign/invalid-date writes reject; evidence cannot be edited or forged by frontend claims; assignment accepts a healthy certified enlisted soldier into a compatible non-command operational billet and rejects one without evidence. Full programs, progress and graduation stay TRAIN-01-T01/T03. | PERS-02-T03 | Migration + repository + assignment integration | P0 | SDD qualification boundary |
| TRAIN-01-T01 | Not yet started | Backend | Create TrainingFacility/Program entities | Represent capacity, enlisted/officer program type, duration, attribute development and configurable graduation thresholds separately from training quality. Officer training lasts longer; trainees belong to training formations with nine-slot recruit squads and optional student duties. Instructor assignments use regular NCOs outside trainee slots; no drill-sergeant qualification for MVP. Agree staffing/capacity effects at kickoff. Persist per-person course records, attempts and credited progress; reuse TRAIN-01-T07 earned certificates and evidence provider for actual graduation awards. Per-course state is authoritative; replace/derive legacy training_stage and explicitly define legacy qualification migration. | Capacity/enrollment constraints validate; standards target named attributes without automatically granting threshold values; exact durations, gains and initial tuning are agreed at kickoff. Course records distinguish enrolled, active, interrupted and complete; partial progress is not certification. | PERS-01-T05, PERS-02-T03, TRAIN-01-T07 | Unit + integration | P1 | GDD Training; SDD §11 |
| TRAIN-01-T02 | Not yet started | Backend | Implement start training command | Enroll eligible enlisted/officer recruits in matching programs and training formations while reserving facility capacity. | Overcapacity/ineligible enrollment rejected; enrollment and training assignment persist consistently; recruit formations participate only in training activities. | TRAIN-01-T01, PERS-02-T03 | Command tests | P1 | SDD §19 |
| TRAIN-01-T03 | Not yet started | Backend | Implement time-based training progression | Advance training deterministically, develop shared attributes and evaluate graduation standards; qualification changes independently of health/status. Injury removes trainees from their training unit; cleared survivors queue for the next suitable class. Restarting is allowed, retaining attributes and credited progress; repeated segments award zero duplicate gains. Matching-stage classes are optional. Agree unsuccessful-trainee policy at kickoff. | Fixed inputs reproduce gains and graduation; with equivalent training higher thresholds cannot increase qualifiers; graduation makes personnel eligible for suitable operational vacancies without inventing assignments or losing identity/history. | TRAIN-01-T02, WORLD-03-T02 | Simulation tests | P1 | SDD §13 |
| TRAIN-01-T04 | Not yet started | Frontend | Build training management panel | Show programs, capacity, enrollment, progress, graduation standards and training records/certificates. | UI shows authoritative training progress and results; player can enroll eligible trainees and inspect interruptions and certificates. | TRAIN-01-T03 | E2E | P2 | SDD §20 |
| TRAIN-01-T05 | Not yet started | QA | Add recruit-to-graduate scenario | Create seeded enlisted and officer training scenarios covering low starting values, occasional strengths, attribute gains, different graduation standards and transition eligibility. | Deterministic scenarios verify recruit-to-qualified progression, longer officer training, training-only formation restrictions, injury/recovery/re-enrollment with zero duplicate gains and retained certificates/progress, and fewer/equal qualifiers under higher thresholds for equivalent training. | TRAIN-01-T03 | Scenario regression | P1 | Worked scenario |
| TRAIN-01-T06 | Not yet started | Backend | Add certificate and deployable search | Add course/certificate filters and deployable projection using the same eligibility policy as assignment commands. | Certificate holders remain searchable regardless of availability; deployable excludes incomplete training and ineligible service/health/assignments; regression proves search and command agreement. | TRAIN-01-T03, PERS-02-T03, PERS-01-T02 | Policy + repository + integration | P0 | GDD deployment qualification; SDD qualification transition |

## TRAIN-02 --- Replacement assignment

**Story:** As the military, trained personnel can fill real formation
vacancies without destroying cohesion/history.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TRAIN-02-T01 | Not yet started | Backend | Create vacancy/replacement pool model | Represent compatible open positions and unassigned trained replacements. | Vacancies derive from formation composition; pool is campaign/country scoped. | PERS-02-T03, TRAIN-01-T03 | Unit tests | P2 | GDD Formation assignment |
| TRAIN-02-T02 | Not yet started | Backend | Implement replacement assignment policy | Prioritize understrength formations using operational priority, compatibility and geography without auto-rebalancing everything. | Policy produces explainable deterministic choices for fixed state/seed. | TRAIN-02-T01 | Unit + scenario | P2 | GDD replacement philosophy |
| TRAIN-02-T03 | Not yet started | Backend | Implement consolidation command | Allow authorized understrength formation consolidation while retaining historical formation records. | Transferred personnel/equipment remain accounted for; dissolved formation becomes inactive, not deleted. | TRAIN-02-T01 | Integration + invariant | P2 | GDD consolidation |

# EPIC-04 --- Equipment, Military-Wide Inventory & Resource Accounting

MVP1 deliberately uses one military-wide persistent inventory.
Spatial/local supply movement is deferred.

## INV-01 --- Item catalog and military inventory

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| INV-01-T01 | Not yet started | Backend | Create ItemType/ItemModel configuration | Define persistent/configurable item identities, categories and compatibility metadata. | Items required by formations/weapons can be identified and queried. | WORLD-01-T01 | Unit + config tests | P0 | GDD §15; SDD §16 |
| INV-01-T02 | Not yet started | Backend | Implement compatibility rules | Validate which equipment/ammunition can be assigned/consumed by modeled weapons/formations. | Invalid assignments/consumption are rejected deterministically. | INV-01-T01 | Unit tests | P0 | SDD §16 |
| INV-01-T03 | Not yet started | Backend | Create military-wide Inventory schema | Persist one military-wide inventory per campaign/side with item quantities. | Inventory round-trips and quantities are campaign/side scoped. | INV-01-T01, ENV-03-T02 | SQLite integration | P0 | GDD §15; SDD §16 |
| INV-01-T04 | Not yet started | Backend | Implement inventory mutation primitives | Add transactional purchase/add, assign/reserve, consume/loss and return primitives without spatial shipping. | Every mutation has explicit source/reason and cannot produce negative quantity. | INV-01-T03 | Unit + SQLite integration | P0 | SDD §16 |
| INV-01-T05 | Not yet started | QA | Implement material conservation checker | Verify items only appear/disappear through explicit production/purchase/consumption/loss mutations. | Intentional duplication/loss fixture fails with precise invariant. | INV-01-T04, ENV-04-T06 | Invariant/property tests | P0 | SDD §16, §26 |

## INV-02 --- Equipment assignment and readiness

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| INV-02-T01 | Not yet started | Backend | Create equipment assignment model | Persist stock-backed assignments with optional single primary-weapon, helmet, body-armor and clothing slots plus validated special items. Item data defines compatibility/limits. Food/ammo remain global; supply boundary permits future local stores. | Required equipment is distinct from issued stock; no duplicated protection/capability fields or extra firepower from extra assigned weapons. Assigned equipment cannot be double-assigned and remains traceable to inventory origin. | INV-01-T04, PERS-02-T01 | Integration + invariant | P0 | SDD §16 |
| INV-02-T02 | Not yet started | Backend | Create ammo/resource readiness derived summaries | Derive whether modeled formations have usable assigned equipment and required military-wide consumables for current actions. | Readiness summary updates after assignment/consumption without local depot logic. | INV-02-T01 | Unit tests | P1 | GDD §15 |
| INV-02-T03 | Not yet started | Frontend | Render military inventory and formation equipment/readiness | Show military-wide stock plus assigned formation equipment/readiness. | Player can inspect stock, assignment and consumption-relevant state. | INV-02-T01, INV-02-T02 | Component + E2E | P1 | GDD §15; SDD §24 |

# EPIC-05 --- Defense Industry, Procurement & Inventory Delivery

Implement persistent region-based suppliers, product lines, funds,
immediate fulfillment, FIFO Work Orders, partial shipment, production,
and safe delivery.

## PROC-01 --- Supplier catalog

**Story:** As military leadership, I can inspect suppliers and products
before spending procurement funds.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PROC-01-T01 | Not yet started | Backend | Create Company entity/schema | Persist company ID, name, HQ region, operational status and future-extension metadata. | Company persists; HQ references valid region; no future finance simulation required. | WORLD-02-T02 | Integration | P0 | SDD §5, §9 |
| PROC-01-T02 | Not yet started | Backend | Create ProductLine entity/schema | Persist company, item, fixed price, on-hand, max stock, production quantity/interval/progress. | Stock/max/rate constraints validate and are company-specific. | PROC-01-T01, INV-01-T01 | Unit + integration | P0 | SDD §5, §9 |
| PROC-01-T03 | Not yet started | Backend | Implement supplier catalog read model | Query available companies/products, prices, inventory and approximate production metadata. | Player only sees campaign-appropriate suppliers; data matches authoritative state. | PROC-01-T02 | Read-model tests | P1 | SDD §19 |
| PROC-01-T04 | Not yet started | Frontend | Build supplier catalog/detail UI | List suppliers and their products with price/stock/HQ. | E2E can navigate supplier → product and initiate purchase flow. | PROC-01-T03 | E2E | P1 | SDD §20 |

## PROC-02 --- Procurement funds and immediate purchase

**Story:** As military leadership, I can spend limited procurement funds
on stock that exists now.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PROC-02-T01 | Not yet started | Backend | Implement military procurement funds ledger | Provide country-level available procurement funds with explicit debit/credit transactions. | Signed balances, including negative balances, are preserved exactly in the shared world currency; every debit/credit has a causal reference. | WORLD-02-T01 | Unit + integration | P0 | SDD §9 |
| PROC-02-T02 | Not yet started | Backend | Implement destination eligibility validator | Validate commercial delivery only to eligible safe military facilities. | Frontline/contested/ineligible destinations rejected; safe depot accepted. | WORLD-02-T02, INV-02-T01 | Unit + scenario | P0 | SDD §9, §10 |
| PROC-02-T03 | Not yet started | Backend | Implement PlacePurchaseOrder command | Validate funds/product/destination, allocate available stock, debit funds, and create immediate shipment atomically. | Purchase cannot partially commit; stock/funds/shipment reconcile. | PROC-02-T01, PROC-02-T02, PROC-01-T02 | Command + SQLite rollback | P0 | SDD §9 |
| PROC-02-T04 | Not yet started | Frontend | Build purchase flow | Allow quantity/destination selection and show immediate/backordered split before confirmation. | E2E purchase reflects funds and stock changes. | PROC-02-T03 | E2E | P1 | SDD §20 |

## PROC-03 --- FIFO Work Orders

**Story:** As military leadership, shortages become transparent
persistent Work Orders rather than disappearing demand.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PROC-03-T01 | Not yet started | Backend | Create WorkOrder schema/domain model | Persist original, remaining, ready, shipped, queue sequence, customer, product line, destination and status. | Original quantity immutable; quantity relationships validate. | PROC-02-T03 | Unit + integration | P0 | SDD §5, §8, §9 |
| PROC-03-T02 | Not yet started | Backend | Implement FIFO queue allocator | Allocate completed production to oldest eligible outstanding WorkOrder before general stock. | Multiple orders fill strictly by queue sequence under fixed state. | PROC-03-T01 | Unit/property tests | P0 | SDD §9 |
| PROC-03-T03 | Not yet started | Backend | Integrate purchase shortage with WorkOrder creation | Unfilled purchase quantity creates one queue entry preserving request context. | 750/1000 purchase creates 750 shipment + 250 WorkOrder without duplication. | PROC-03-T01, PROC-02-T03 | Integration | P0 | SDD §9 |
| PROC-03-T04 | Not yet started | Frontend | Build WorkOrder queue view | Show requested, remaining, ready, shipped, queue position/status and destination. | UI accurately updates after production and shipment. | PROC-03-T03 | Read-model + E2E | P1 | SDD §20 |
| PROC-03-T05 | Not yet started | QA | Create CompanyBacklog scenario | Supplier has 750 rifles; player requests 1,000; remaining 250 queues. | Scenario loads to exact expected stock/shipment/order state. | PROC-03-T03, ENV-06-T02 | Scenario regression | P0 | SDD §21 |

## PROC-04 --- Continuous company production

**Story:** As the world advances, supplier production continuously fills
demand then replenishes stock.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PROC-04-T01 | Not yet started | Backend | Implement ProductLine production clock | Accumulate/complete production deterministically according to configured interval semantics. | Fixed seed/state yields same production; max-stock halt respected. | PROC-01-T02, WORLD-03-T02 | Unit + simulation | P0 | SDD §9, TBD interval semantics |
| PROC-04-T02 | Not yet started | Backend | Prioritize WorkOrders over shelf inventory | Route each completed production batch to oldest outstanding WorkOrder; replenish on-hand only with no demand. | Queue always wins over stock replenishment. | PROC-04-T01, PROC-03-T02 | Unit/property tests | P0 | SDD §9 |
| PROC-04-T03 | Not yet started | Backend | Integrate production into AdvanceTime phase | Run production at the documented deterministic phase and emit production/allocation events. | Day trace shows production before downstream reporting; rollback is safe. | PROC-04-T02, WORLD-03-T02 | Simulation integration | P0 | SDD §13 |
| PROC-04-T04 | Not yet started | QA | Add production saturation scenarios | Cover empty queue/max stock, queued demand, multiple FIFO orders, and resumed stock replenishment. | All scenarios pass quantity/conservation invariants. | PROC-04-T03 | Scenario regression | P1 | SDD §21 |

## PROC-05 --- Partial Work Order shipment

**Story:** As military leadership, I can ship ready goods before an
order is fully produced without losing queue priority.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PROC-05-T01 | Not yet started | Backend | Implement RequestPartialWorkOrderShipment command | Create shipment from ready reserved quantity, decrement ready/remaining, increment shipped, preserve ID/queue/original quantity. | 200 of 250 can ship; order remains same queue position with 50 remaining. | PROC-03-T02 | Unit + integration | P0 | SDD §8, §9 |
| PROC-05-T02 | Not yet started | Frontend | Add partial shipment action to WorkOrder UI | Expose available-ready quantity and destination validation. | E2E ships partial quantity and UI shows 0 ready / 50 remaining. | PROC-05-T01 | E2E | P1 | SDD §20 |
| PROC-05-T03 | Not yet started | QA | Create PartialWorkOrderShipment regression scenario | Encode canonical 250 → 200 shipped → 50 remaining case. | Repeated day advancement never requeues or double-counts shipped goods. | PROC-05-T01 | Scenario regression + invariant | P0 | SDD §21 |

## PROC-06 --- Commercial shipments

**Story:** As military leadership, purchased goods physically take time
to arrive at a safe facility.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PROC-06-T01 | Not yet started | Backend | Create Supplier delivery record/entity | Persist commercial/military type, source, destination, cargo, departure, ETA/progress and status. | Cargo references reserved/debited material exactly once. | INV-01-T04 | Integration | P0 | SDD §5, §8, §10 |
| PROC-06-T02 | Not yet started | Backend | Implement supplier delivery to military inventory | Convert allocated stock/ready WorkOrder quantity into an in-transit commercial shipment. | Source stock/reservation and shipment cargo reconcile atomically. | PROC-06-T01, PROC-02-T02 | Integration | P0 | SDD §9 |
| PROC-06-T03 | Not yet started | Backend | Advance supplier delivery/production completion | Progress ETA and deliver cargo into destination inventory when eligible. | Delivered cargo credits exact amount; shipment becomes terminal; no repeat delivery. | PROC-06-T02, WORLD-03-T02 | Simulation tests | P0 | SDD §13 |
| PROC-06-T04 | Not yet started | Backend | Handle supplier availability state | Define MVP behavior when HQ becomes contested/unsafe: block new dispatch and expose status; preserve in-progress shipment policy explicitly. | Scenario behavior is deterministic and documented; no silent disappearance. | PROC-06-T02, WORLD-02-T02 | Scenario + unit | P1 | SDD TBD HQ contested |
| PROC-06-T05 | Not yet started | QA | Create SupplierHQContested scenario | Fixture validates blocked/new shipment behavior when HQ safety changes. | Scenario exposes expected catalog/order/shipment state and passes invariants. | PROC-06-T04 | Scenario regression | P1 | SDD §21 |

# EPIC-06 --- MVP Resource Consumption & Deferred Local Logistics

Local depots, routes, trucks and physical resupply are explicitly
deferred. Existing logistics ticket IDs are retained for continuity;
only military-wide resource consumption is in the MVP core.

## LOG-01 --- Deferred military transfer network

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LOG-01-T01 | Not yet started | Design | Defer logistics node/route model | Retain ticket ID for post-MVP local logistics expansion; no node/route network is required by MVP1. | Ticket remains out of MVP1 exit criteria; SDD documents insertion point after military inventory. | INV-01-T03 | Design review | P3 | GDD §23; SDD §29 |
| LOG-01-T02 | Not yet started | Design | Defer military shipment command | Retain future shipment command work without implementing it in MVP1 core. | No MVP system depends on a spatial military shipment. | LOG-01-T01 | Architecture review | P3 | GDD §23 |
| LOG-01-T03 | Not yet started | Design | Defer military shipment time progression | Future local logistics may advance through the same 15-minute tick system. | No implementation required for MVP1 exit. | LOG-01-T02 | Architecture review | P3 | SDD §29 |
| LOG-01-T04 | Not yet started | Frontend | Defer Logistics shipment view | Do not build shipment UI until local logistics exists. | MVP navigation contains no broken dependency on this view. | LOG-01-T02 | Navigation smoke | P3 | SDD §29 |

## LOG-02 --- Deferred local resupply

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LOG-02-T01 | Not yet started | Design | Defer Resupply Mission/action parameters | Preserve future design slot for physical/local resupply. | MVP1 uses military-wide inventory and has no required resupply route action. | INV-01-T03 | Design review | P3 | GDD §23 |
| LOG-02-T02 | Not yet started | Design | Defer automatic local supply source selection | No source-location algorithm is required while inventory is military-wide. | No MVP code assumes spatial supply sources. | LOG-02-T01 | Architecture review | P3 | SDD §29 |
| LOG-02-T03 | Not yet started | Design | Defer resupply execution/shipments | Retain future insertion point after local logistics is designed. | MVP1 remains coherent without physical resupply execution. | LOG-02-T02 | Architecture review | P3 | SDD §29 |
| LOG-02-T04 | Not yet started | QA | Reserve AmmoShortage scenario for future local logistics | Keep scenario ID available for later logistics work; MVP combat resource depletion is covered elsewhere. | Not required by MVP1 vertical-slice exit. | LOG-02-T03 | Scenario placeholder | P3 | SDD §29 |

## LOG-03 --- Consumable use and deferred isolation

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LOG-03-T01 | Not yet started | Backend | Implement global consumable-use hooks | Allow combat/training/other systems to consume modeled resources from military-wide inventory or assigned stock. | Consumption is transactional, deterministic and emits auditable events. | INV-01-T04 | Integration + invariant | P1 | GDD §15; SDD §16 |
| LOG-03-T02 | Not yet started | Design | Defer route-loss shortage behavior | Route isolation/encirclement supply effects require future local logistics and are not MVP1 blockers. | No MVP1 rule depends on route-loss supply state. | LOG-01-T01 | Design review | P3 | GDD §23 |
| LOG-03-T03 | Not yet started | QA | Reserve EncircledBattalion logistics scenario | Keep fixture ID for future local-supply expansion. | Not required by MVP1 exit. | LOG-03-T02 | Scenario placeholder | P3 | GDD §23 |

## LOG-04 --- Mission-critical resource consequences

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LOG-04-T01 | Not yet started | Backend | Define MVP consumable categories required by simulation | Identify ammo/other resources actually consumed by the first vertical slice. | Each modeled consumer references a valid ItemModel/category. | INV-01-T01 | Unit/config tests | P1 | GDD §15 |
| LOG-04-T02 | Not yet started | Backend | Derive resource-constrained capability state | Expose when missing/insufficient modeled resources reduce or prevent combat/training capability. | Capability changes derive from persisted resource state; no local routing assumed. | LOG-04-T01, INV-02-T02 | Unit tests | P1 | SDD §13, §16 |
| LOG-04-T03 | Not yet started | Backend | Integrate resource state with Mission/Combat execution | Block/degrade actions only when the required modeled resource is actually unavailable. | Mission/Combat reads resource state consistently and emits explanatory events. | LOG-04-T02 | Scenario regression | P1 | SDD §9, §13 |
| LOG-04-T04 | Not yet started | Backend | Generate shortage event/Decision Point when action cannot continue | Translate mission-critical depletion into structured event and Decision Point only when execution becomes impossible/material. | Simulation interrupts only when the shortage actually needs player authority. | LOG-04-T03 | Scenario + event tests | P1 | GDD §17; SDD §19 |
| LOG-04-T05 | Not yet started | QA | Create MilitaryInventoryDepletion scenario | Prove buying/use/persistence/depletion and Mission consequence without physical logistics. | Scenario reproduces depletion, capability change and correct event/Decision Point. | LOG-04-T04 | Scenario regression | P1 | GDD §15, §21 |

# EPIC-07 --- Government, Leaders & Directives

Implement narrow government authority, leader tendencies, measurable
Directives and causal issue/completion state.

## GOV-01 --- Government and leader

**Story:** As the campaign, a government/leader exists separately from
military command.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GOV-01-T01 | Not yet started | Backend | Create Government and Leader entities | Persist leader tendencies and country government link. | Leader data is campaign-scoped and available to Directive/peace logic. | WORLD-02-T01 | Integration | P1 | GDD Government/Leaders |
| GOV-01-T02 | Not yet started | Backend | Create leader tendency configuration | Represent MVP aggressive/cautious/proud/pragmatic etc. as numeric tendencies used by decision scoring. | Tendencies are data-driven, bounded and inspectable. | GOV-01-T01 | Unit tests | P2 | GDD leader personality |

## GOV-02 --- Strategic Directives

**Story:** As military leadership, I receive a measurable strategic
objective rather than tactical micromanagement.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GOV-02-T01 | Not yet started | Backend | Create Directive entity/schema | Persist objective type/parameters, causal reason, urgency, status, issued/completed day. | Directive condition is machine-evaluable and history-preserving. | GOV-01-T01, WORLD-02-T03 | Integration | P0 | SDD §5 |
| GOV-02-T02 | Not yet started | Backend | Implement directive objective evaluators | Implement MVP evaluators such as establish control / reduce organized enemy presence in target sector/region. | Evaluation is pure/deterministic and returns unmet conditions. | GOV-02-T01 | Unit tests | P0 | GDD Directives |
| GOV-02-T03 | Not yet started | Backend | Implement issue directive command/service | Government creates at most one active MVP Directive with causal reason. | Duplicate active issue blocked; issue event/report created. | GOV-02-T01 | Command tests | P1 | SDD §19 |
| GOV-02-T04 | Not yet started | Backend | Evaluate Directive completion in AdvanceTime | Re-evaluate after control/world consequences and mark completed only when objective predicate is true. | Completion occurs in documented phase and emits event/report. | GOV-02-T02, WORLD-03-T02 | Simulation test | P0 | SDD §13 |
| GOV-02-T05 | Not yet started | Frontend | Build Directive summary UI | Show active objective, reason, urgency and measurable completion criteria. | Player can inspect objective from Inbox/Operations shell. | GOV-02-T03 | E2E | P1 | GDD player role |

## GOV-03 --- Initial relationship and bounded ceasefire (MVP generation support)

**Story:** As the commander, I can exercise both conflict and peacetime gameplay against one other country. Clarify the ceasefire trigger, duration, permitted actions, expiry and existing orders before implementation.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GOV-03-T01 | Not yet started | Backend | Persist initial bilateral relationship and ceasefire state | Define the narrow two-country relationship and agreed bounded ceasefire state without a full diplomacy simulator. | State is campaign-scoped, round-trips, rejects invalid participants/timing and has explicit transitions; exact policy is agreed at kickoff. | GOV-01-T01, WORLD-03-T01 | Unit + persistence | P1 | GDD section 21; SDD generation integration |
| GOV-03-T02 | Not yet started | Backend | Apply ceasefire through normal time and command rules | Integrate agreed ceasefire activation/expiry with Directives, eligibility, active orders and causal reports. | Tests exercise conflict and a bounded peaceful interval without bypassing simulation rules; allowed actions, expiry and order handling match the agreed policy. | GOV-03-T01, GOV-02-T04, DAY-01-T01 | Scenario + command + time boundaries | P1 | GDD section 21; SDD generation integration |

# EPIC-08 --- Operations, Missions, Commands & Routes

Replace the legacy operational Order/phase model with Operation →
Mission → sequential Command queues.

## OPS-01 --- Mission domain

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OPS-01-T01 | Not yet started | Backend | Define Mission domain model | Replace legacy operational Order model with Mission assigned to a formation and containing a sequential Command queue. | Mission persists state, formation, operation, type/template and ordered commands. | GOV-02-T01, PERS-02-T01 | Unit + SQLite integration | P0 | GDD §7; SDD §8 |
| OPS-01-T02 | Not yet started | Backend | Implement Mission state transitions | Implement Draft/Active/Completed/Cancelled/Blocked transitions with explicit guards. | Invalid transitions fail; completion reflects Command execution. | OPS-01-T01 | State-machine tests | P0 | SDD §8 |
| OPS-01-T03 | Not yet started | Backend | Implement Mission application commands | Create/activate/cancel Mission through application layer and persist generated command queue. | UI/AI can issue Missions without direct repository mutation. | OPS-01-T02 | Command integration | P0 | SDD §20 |
| OPS-01-T04 | Not yet started | QA | Add Mission/Command invariants | Enforce one stable sequential queue, valid posture/control parameters and formation ownership. | Invalid fixtures fail with precise invariant messages. | OPS-01-T01, ENV-04-T06 | Invariant/property tests | P0 | SDD §26 |

## OPS-02 --- Route planning

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OPS-02-T01 | Not yet started | Backend | Persist MOVE routes and movement legs | Store connected-cell routes for MOVE commands and current progress leg. | Route survives save/load and contains only valid connected cells. | GRID-01-T04, OPS-01-T01 | Integration + invariant | P0 | SDD §6, §10 |
| OPS-02-T02 | Not yet started | Backend | Implement deterministic route proposal | Provide a deterministic commander/system cell route for cell, sector or region destinations; agree broad-destination cell selection at kickoff and respect available knowledge. | Same graph/input proposes same route; inaccessible target reports failure. | OPS-02-T01 | Unit tests | P1 | SDD §10 |
| OPS-02-T03 | Not yet started | Backend | Allow player route override | Validate and persist player-edited MOVE routes/waypoints; redirection starts from current position, with partial-leg handling agreed at kickoff. | Valid override executes; invalid route is rejected before activation. | OPS-02-T01 | Command tests | P1 | GDD §7.2 |
| OPS-02-T04 | Not yet started | Frontend | Build route preview/editor | Show proposed MOVE route and permit valid waypoint override before activation or when redirecting. | Player can inspect/edit route from Mission form. | OPS-02-T02, OPS-02-T03 | Component + E2E | P1 | SDD §24 |

## OPS-03 --- Operation workspace

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OPS-03-T01 | Not yet started | Backend | Define Operation aggregate | Persist objective, commander, assigned forces/support, active/historical Missions, reports and Decision Points. | Operation can be created/loaded without formal phases. | GOV-02-T01 | Unit + SQLite integration | P0 | GDD §6; SDD §8 |
| OPS-03-T02 | Not yet started | Backend | Keep Operation dependencies lightweight | Use references/read models rather than duplicating Mission, event, Intel or formation state inside Operation. | Operation aggregate remains transactionally manageable and no synthetic success score is authoritative. | OPS-03-T01 | Architecture/invariant tests | P1 | GDD §6 |
| OPS-03-T03 | Not yet started | Backend | Derive meaningful Decision Points | Create Decision Point when current command becomes impossible/material authority is required. | Routine contact does not interrupt; inability to continue can create a hard interrupt. | OPS-03-T01, HIST-01-T02 | Scenario tests | P0 | GDD §17; SDD §19 |
| OPS-03-T04 | Not yet started | Frontend | Build Operation workspace | Display objective, forces/support, operational information, Missions, timeline/reports and unresolved Decision Points. | Player can navigate from operation to Mission/formation/cell/report. | OPS-03-T01, KNOW-01-T01, HIST-03-T01 | Component + E2E | P1 | GDD §6, §20 |
| OPS-03-T05 | Not yet started | QA | Create Operation revision scenario | Prove player can issue additional Missions after new reports without rebuilding an up-front phase plan. | Operation history retains old Missions and new Mission executes normally. | OPS-03-T03 | Scenario regression | P1 | GDD §6 |

## OPS-04 --- Command vocabulary and execution

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OPS-04-T01 | Not yet started | Backend | Create low-level Command domain | Define MOVE/OBSERVE/SECURE/HOLD command records and type-specific parameters. | All four commands persist and validate required fields. | OPS-01-T01 | Unit + integration | P0 | GDD §7; SDD §8.3 |
| OPS-04-T02 | Not yet started | Backend | Implement sequential Command queue execution | Ensure only the active command for a formation Mission executes and next command follows completion. | Sequential ordering is deterministic; different formations can execute concurrently. | OPS-04-T01, WORLD-03-T02 | Unit + scenario | P0 | SDD §9 |
| OPS-04-T03 | Not yet started | Backend | Implement Mission templates | Generate MOVE, RECON, ATTACK, HOLD and WITHDRAW boilerplate queues using four command vocabulary. | Each template creates expected queue and valid default controls. | OPS-04-T01 | Unit tests | P0 | GDD §7.6 |
| OPS-04-T04 | Not yet started | Backend | Implement Contact Posture validation | Add AVOID/OPPORTUNISTIC/AGGRESSIVE and enforce allowed subsets by command. | Invalid command/posture combinations cannot activate. | OPS-04-T01 | Unit/invariant tests | P0 | GDD §8; SDD §8.4 |
| OPS-04-T05 | Not yet started | Backend | Implement SECURE Approach parameter | Add CAUTIOUS/BALANCED/FORCEFUL as configurable SECURE execution intent. | SECURE requires valid approach; modifiers are centralized/tunable. | OPS-04-T01 | Unit tests | P1 | GDD §7.4; SDD §8.5 |
| OPS-04-T06 | Not yet started | QA | Create concurrent Mission/Command scenario | Run two formations with different sequential Mission queues over same elapsed time. | Queues remain independent; tick ordering is deterministic. | OPS-04-T02, ENV-06-T02 | Scenario regression | P0 | GDD §7.1 |

## OPS-05 --- Projects

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| OPS-05-T01 | Not yet started | Backend | Preserve Project domain outside operational command core | Keep long-running non-Mission work as a separate extensibility concept; no dependency on it for vertical slice. | Core Operation/Mission loop works without Project implementation. | OPS-03-T01 | Architecture test | P3 | GDD §23 |

# EPIC-09 --- Commander Authority, Reports & Decision Points

## CMD-01 --- Operation commander

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CMD-01-T01 | Not yet started | Backend | Implement operation commander eligibility | Allow qualified officers to hold operation commander appointment. | Invalid appointment fails; valid commander persists. | PERS-03-T03, OPS-03-T01 | Unit + integration | P1 | GDD §17 |
| CMD-01-T02 | Not yet started | Backend | Create commander assessment/recommendation service | Produce bounded recommendations from current player-available operational information, not omniscient truth. | Recommendation is deterministic/explainable and never mutates state by itself. | CMD-01-T01, KNOW-01-T01 | Unit + scenario | P2 | GDD §17 |
| CMD-01-T03 | Not yet started | Backend | Create MissionDraft recommendation record | Represent commander request/recommendation using same fields as player Mission form. | Draft can be opened/edited/accepted without a separate order system. | CMD-01-T02, OPS-01-T03 | Unit tests | P2 | GDD §17 |

## CMD-02 --- Decision Points and interruption

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CMD-02-T01 | Not yet started | Backend | Define Decision Point trigger rule set | Identify material conditions where current command cannot continue or player authority is required. | Rule set does not trigger on routine combat merely because combat exists. | OPS-03-T03 | Unit + scenario | P0 | GDD §17; SDD §19 |
| CMD-02-T02 | Not yet started | Backend | Interrupt AdvanceTime for unresolved Decision Point | Wire Decision Point creation to hard simulation interruption after current tick commits. | AdvanceTime stops cleanly and returns reason/context. | CMD-02-T01, WORLD-03-T02 | Integration + scenario | P0 | SDD §7.4, §19 |
| CMD-02-T03 | Not yet started | QA | Create CommandUnableToContinue scenario | Displace/degrade a formation so its current SECURE cannot continue and prove Decision Point interruption. | Scenario produces one reproducible Decision Point and no emergency-order insertion. | CMD-02-T02 | Scenario regression | P0 | GDD §17 |

## CMD-03 --- Commander reports

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CMD-03-T01 | Not yet started | Backend | Create Report entity/read model | Persist/derive player-facing reports from structured visible events and knowledge. | Report cannot expose hidden hostile truth. | HIST-01-T02, KNOW-01-T01 | Integration + leakage tests | P1 | GDD §18 |
| CMD-03-T02 | Not yet started | Backend | Implement event-to-report generator | Aggregate meaningful events over elapsed ticks into concise report entries. | Quiet ticks do not spam; significant action remains inspectable in timeline. | CMD-03-T01 | Unit + scenario | P1 | GDD §4, §18 |
| CMD-03-T03 | Not yet started | Frontend | Build Inbox list/detail | Render reports and Decision Points with links to relevant operation/mission/formation/cell. | Player can navigate from interruption to underlying state. | CMD-03-T02, OPS-03-T04 | Component + E2E | P1 | GDD §20 |

# EPIC-10 --- Operational Grid, Movement, Detection, Contact & Ground Combat

## GRID-01 --- Operational grid domain

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GRID-01-T01 | Not yet started | Backend | Create OperationalCell model/repository | Persist one authoritative cell per meaningful terrain/infrastructure objective. | Cells round-trip with classification/feature metadata and no required sub-targets. | WORLD-02-T03 | Unit + integration | P0 | GDD §5; SDD §6 |
| GRID-01-T02 | Not yet started | QA | Create handcrafted reference grid | Reuse the BorderCrisis authored geography in a persisted Base--Forest--Airfield reference grid for movement/contact/control. | Fixture is deterministic and reused by combat vertical-slice tests. | GRID-01-T01, WORLD-02-T04 | Scenario regression | P0 | GDD §21 |
| GRID-01-T03 | Not yet started | Backend | Persist formation cell location | Store authoritative stationary cell plus optional movement-leg progress; assign an explicit starting cell or default to the country Primary Base at creation. Define primary-base designation at kickoff. | Save/load preserves location/progress without sub-cell coordinates. | GRID-01-T01, PERS-02-T01 | Integration + invariant | P0 | SDD §6 |
| GRID-01-T04 | Not yet started | Backend | Add grid topology/movement-cost service | Query adjacency/routes and terrain movement cost deterministically. | Invalid move edges rejected; route cost is reproducible. | GRID-01-T01 | Unit tests | P0 | SDD §6, §10 |
| GRID-01-T05 | Not yet started | Backend | Persist explicit geography connections | Store campaign-scoped cell/sector edges and reload through the validated cardinal graph model; never infer saved edges from proximity. | Save/reopen preserves the exact allowed connections and route results; missing/mixed-scope endpoints and invalid edges fail without dropping data. | GRID-01-T01, WORLD-02-T04 | Integration + graph round-trip | P0 | GDD section 21; SDD full-world persistence |

## GRID-02 --- Facility footprints and terrain constraints (planned)

**Story:** As the commander, I fight over parts of a larger facility while terrain constrains placement and usable routes. These follow-ups do not expand WORLD-02-T03 or interrupt the current ticket order. Clarify detailed water, placement and traversal rules at kickoff.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GRID-02-T01 | Not yet started | Backend | Define water and shore metadata | Extend terrain with water and distinguish beach/cliff coastal situations; agree terrain versus edge metadata and navigability rules at kickoff, retaining one optional infrastructure per cell. | Required water/shore cases round-trip; existing terrain remains representable; invalid metadata fails with clear errors. | GRID-01-T01 | Configuration + migration + invariant | P1 | GDD §5.1; SDD §6 |
| GRID-02-T02 | Not yet started | Backend | Persist explicit facility footprints | Group edge-connected cells of one infrastructure type under one campaign-scoped facility ID; define cross-sector adjacency before implementation. | Four connected port cells can be one port; adjacent distinct ports remain separate; disconnected, mixed-type, duplicate-membership and cross-campaign footprints fail. | GRID-02-T01, WORLD-02-T04 | Integration + invariant | P1 | GDD §5.1; SDD §6 |
| GRID-02-T03 | Not yet started | Backend | Validate geographical placement | Require navigable-water access for ports without requiring beach terrain; allow valid urban waterfront ports, require land for urban areas and water spans with land approaches for bridges; agree coastal and airfield placement details before coding. | Landlocked port, urban water placement and unsupported bridge fail; the documented land/water crossing passes; validation is deterministic and runs at scenario/import boundaries. | GRID-02-T01, GRID-02-T02 | Unit + scenario regression | P1 | GDD §5.1; SDD §6 |
| GRID-02-T04 | Not yet started | Backend | Apply terrain and infrastructure route restrictions | Extend traversal eligibility/costs with agreed water and bridge rules and force capabilities; reuse the movement/contact pipeline. | Unsupported water crossings are rejected; valid bridge approaches connect land routes; fixed inputs produce deterministic routes and costs without new combat formulas. | GRID-02-T03, GRID-01-T04 | Query + movement scenario | P1 | GDD §5.1-5.2; SDD §6 |
| GRID-02-T05 | Not yet started | Backend | Persist cities and country landmark designations | Group connected urban cells under explicit city IDs independently of infrastructure membership; persist country capital-city and Primary Base references. Clarify footprint, ownership and designation changes at kickoff. | Multi-cell city can contain urban port/base cells without a second infrastructure slot; capital and Primary Base references round-trip; orphan, invalid membership and cross-campaign/country designations fail. | GRID-02-T02, WORLD-02-T01 | Integration + invariant + save round-trip | P1 | GDD section 5.1; SDD planned facility footprints |

## GRID-03 --- Persistent civilian presence

**Story:** As the player, civilians sharing the world with military units remain present after save/load. Use anonymous population counts grouped by cell, materializing permanent Person records on recruitment; movement and other civilian behavior are separate future decisions.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GRID-03-T01 | Not yet started | Backend | Persist civilian presence and cell references | Persist nonnegative anonymous civilian population counts grouped by campaign/cell, with country context and stable group identity; individual Person records are created at military recruitment. | Civilians and multiple military groups can share a cell; civilian state survives reopen; invalid/cross-campaign references are rejected without silently dropping occupants. | GRID-01-T01 | Domain + persistence + invariant | P1 | GDD section 21; SDD full-world persistence |
| GRID-03-T02 | Not yet started | Backend | Recruit from persistent civilian population | Atomically debit eligible anonymous population and create equally many seeded permanent Person records; define recruitment eligibility and command inputs at kickoff. | Insufficient population rejects; failure rolls back counts and people together; retries cannot double-debit or duplicate people; former-person records remain searchable and excluded from anonymous counts. | GRID-03-T01, PERS-01-T01 | Transaction + deterministic recruitment + conservation tests | P1 | GDD civilian population and recruitment; SDD population-to-person boundary |

## COMBAT-01 --- Movement and presence

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMBAT-01-T01 | Not yet started | Backend | Implement MOVE tick progression | Advance active MOVE command along route according to 15-minute tick and movement cost. | Progress is deterministic and completes at destination. | OPS-04-T02, GRID-01-T04 | Unit + scenario | P0 | GDD §7.2; SDD §10 |
| COMBAT-01-T02 | Not yet started | Backend | Track cell presence for eligible squads/formations | Expose which capable formations/squads are relevant to each cell for detection/contact/control. | Queries reflect moves/displacement without implying control. | GRID-01-T03 | Integration + invariant | P0 | SDD §12, §15 |
| COMBAT-01-T03 | Not yet started | QA | Prove contact does not automatically cancel MOVE | A moving formation can encounter combat and continue MOVE if still capable; impossible movement can create Decision Point. | Scenario covers both continue and unable-to-continue paths. | COMBAT-01-T01, CMD-02-T01 | Scenario regression | P1 | GDD §7.2, §17 |

## COMBAT-02 --- Shared detection and observation

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMBAT-02-T01 | Not yet started | Backend | Implement shared detection resolver | Resolve observer-vs-subject detection from context using explicit RNG; callable by all commands/contact. | Same seed/context reproduces result; no OBSERVE-only coupling. | ENV-04-T07, GRID-01-T03 | Unit + property | P0 | GDD §9; SDD §11 |
| COMBAT-02-T02 | Not yet started | Backend | Implement OBSERVE tick effect and Intel Threshold | Use repeated shared detection/discovery to progress hidden Intel Value threshold. | OBSERVE can complete without exposing hidden total/value to player. | COMBAT-02-T01, KNOW-01-T01, OPS-04-T01 | Unit + scenario | P0 | GDD §7.3; SDD §11.4 |
| COMBAT-02-T03 | Not yet started | QA | Add hidden-position and incidental-detection scenarios | Prove OBSERVE and non-OBSERVE detection both update Intel while one-sided detection remains one-sided. | No hidden world truth leaks to undetecting side. | COMBAT-02-T02 | Scenario + leakage tests | P0 | GDD §9 |

## COMBAT-03 --- Squad Contact and engagement decisions

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMBAT-03-T01 | Not yet started | Backend | Generate team-level encounter candidates | For opposing teams in a relevant cell/tick, generate deterministic seeded number of potential encounters. | N is configurable/tunable; no sub-cell coordinates required. | COMBAT-01-T02, ENV-04-T07 | Unit + statistical harness | P0 | GDD §10; SDD §12 |
| COMBAT-03-T02 | Not yet started | Backend | Distribute eligible teams into encounter candidates | Select/divide teams among generated encounters without incompatible duplication. | Same seed reproduces pairings; eligibility invariants hold. | COMBAT-03-T01 | Unit + property tests | P0 | SDD §12.1, §26 |
| COMBAT-03-T03 | Not yet started | Backend | Resolve encounter detection and Engagement Viability | For each candidate, resolve one-/two-sided detection, update Intel, and calculate acting side viability from its knowledge with seeded team-leader assessment error. Leadership changes decision quality, not combat statistics or access to truth. | Tiny force can refuse obvious suicide; bad intel can produce bad decision. | COMBAT-03-T02, COMBAT-02-T01, KNOW-01-T01 | Unit + scenarios | P0 | GDD §10.1; SDD §12.2 |
| COMBAT-03-T04 | Not yet started | QA | Add contact posture behavior scenarios | Cover both avoid, both fight, one seeks/one detaches, and one-sided detection/initiative. | Behavior matches AVOID/OPPORTUNISTIC/AGGRESSIVE semantics without casualty shielding. | COMBAT-03-T03, OPS-04-T04 | Scenario regression | P0 | GDD §8, §10 |

## COMBAT-04 --- Squad Engagement combat resolution

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMBAT-04-T01 | Not yet started | Backend | Create persistent/active team Engagement | Create Engagement from Contact-selected teams and contact context. | Successful contacts sharing participants consolidate into one Engagement; unconnected fights may coexist. Preserve causal references when merging. | COMBAT-03-T03 | Unit + integration | P0 | SDD §13.1 |
| COMBAT-04-T02 | Not yet started | Backend | Calculate combat effect and casualty opportunities | Calculate both sides independently from participating teams, equipment/readiness/resources and context. | Count people/equipment once, including participating squad leaders; no whole-squad bonus or duplicated enemy fire/global ammo consumption across merged contacts. No winner-first roll; same seed/input reproduces casualty opportunities. | COMBAT-04-T01, INV-02-T02 | Unit + statistical tests | P0 | GDD §11; SDD §13 |
| COMBAT-04-T03 | Not yet started | Backend | Resolve soldier wounds/deaths and Combat Effectiveness | Apply opportunities to actual soldiers, persist casualty severity and derive post-exchange effectiveness. | Test leader participation/fire/exposure when all remaining capable teams engage or while temporarily filling a team vacancy and retaining command; prevent empty-set exposure and duplicate people. Resolve isolated-leader handling at kickoff. Casualties persist; effectiveness updates from underlying state. | COMBAT-04-T02, HIST-02-T01 | Unit + integration | P0 | GDD §11-12; SDD §13-14 |
| COMBAT-04-T04 | Not yet started | Backend | Resolve continue, detach and displacement | Use Combat Effectiveness + posture/self-preservation to decide continuation and resolve detach/displacement attempt. | Reassess capability/viability after exchanges and losses; seeded tests cover one-person remnants favoring withdrawal from comparable intact squads without guaranteed escape. No cohesion/morale meter. AVOID is not immunity; AGGRESSIVE is not suicidal; forced displacement updates location explicitly. | COMBAT-04-T03, GRID-01-T03 | Unit + scenarios | P0 | GDD §11.1; SDD §13.4 |

## COMBAT-05 --- Support eligibility

**Story:** As military leadership, support is powerful before/around
close contact but constrained when friendly troops share the target
cell.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMBAT-05-T01 | Not yet started | Backend | Enforce friendly-occupied indirect-fire restriction | Normal artillery/air strike cannot target a cell containing friendly ground forces. | Command rejected/unavailable with explicit reason; enemy-only target remains eligible if other rules pass. | GRID-01 | Unit/integration | P0 | GDD Support |
| COMBAT-05-T02 | Not yet started | Backend | Allow direct armored support in contested cell | Attached/assigned tank/vehicle capability can contribute to same-cell engagement under prototype terrain/readiness rules. | Vehicle support is not disabled merely by friendly presence. | COMBAT-04 | Unit/scenario | P1 | GDD Support |
| COMBAT-05-T03 | Not yet started | QA | Add support-sequencing scenario | Bombard enemy-only cell, then friendly assault enters and normal bombardment becomes unavailable. | Eligibility flips solely from authoritative occupancy/state. | COMBAT-05-T01 | Scenario | P1 | MVP support rule |

## COMBAT-07 --- Operation-assigned air/support capability

**Story:** As military leadership, assigning an eligible support
unit/capability to an Operation makes that support available to the
Operation without requiring MVP1 to simulate individual sorties or
detailed air combat.

**MVP boundary:** Represent support availability/readiness and
attributable support actions. Do not implement individual aircraft
sortie scheduling, fuel-by-aircraft, detailed air-to-air combat, or a
full air-war simulation in this slice.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMBAT-07-T01 | Not yet started | Backend | Define minimal support-unit/capability assignment | Represent an operation-assigned air/support unit or capability with identity, readiness, availability and support type. | Operation can answer whether relevant support exists without inventing support from nowhere; detailed sortie simulation is not required. | OPS-04-T03 | Unit/integration | P0 | GDD Air/Support MVP |
| COMBAT-07-T02 | Not yet started | Backend | Resolve operation support request/action | Allow an eligible assigned support capability to affect a valid combat/target context while respecting friendly-occupied-cell and readiness restrictions. | Support action is attributable to the assigned unit/capability, consumes/configures required readiness/resources, and cannot fire when eligibility rules fail. | COMBAT-07-T01, COMBAT-05-T01 | Unit/scenario | P0 | GDD Support |
| COMBAT-07-T03 | Not yet started | QA | Create AssignedAirSupport scenario | Operation has an assigned support squadron/capability; ground assault can request support before close friendly occupancy, then eligibility changes as the assault enters the cell. | Scenario demonstrates assigned-support availability and the existing friendly-occupancy restriction deterministically. | COMBAT-07-T02 | Scenario regression | P1 | MVP Combined Arms |

## COMBAT-06 --- Combat harness and metrics

**Story:** As development, we can tune adjacent and same-cell combat
statistically rather than by anecdote.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| COMBAT-06-T01 | Not yet started | QA | Add proximity combat batch runner | Run seeded adjacent and same-cell engagements at scale. | Outputs participation, casualties, suppression, ammo, duration and positional results. | COMBAT-03, COMBAT-04 | Harness tests | P0 | SDD Testing |
| COMBAT-06-T02 | Not yet started | QA | Assert intensity missioning | Compare equivalent adjacent vs same-cell cases statistically. | Same-cell engagement is materially more intense on configured participation/effect metrics. | COMBAT-06-T01 | Statistical regression | P0 | GDD Proximity |
| COMBAT-06-T03 | Not yet started | Frontend | Expose proximity combat scenarios in Simulation Lab | Load/run/reset/batch adjacent and same-cell reference scenarios. | Developer can inspect and compare without manual setup. | COMBAT-06-T01, ENV-06 | Simulation Lab E2E | P1 | SDD Simulation Lab |

# EPIC-11 --- Territorial Control, Knowledge & Strategic Map

## CTRL-01 --- Cell control

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CTRL-01-T01 | Not yet started | Backend | Implement cell control-pressure derivation | Calculate opposing effective control pressure from world truth; SECURE and HOLD contribute, MOVE/OBSERVE do not directly flip control. | Cell resolves Friendly/Contested/Enemy using centralized tunable dominance threshold. | OPS-04-T01, COMBAT-04-T04, GRID-01-T03 | Unit + statistical scenario | P0 | GDD §13; SDD §15 |
| CTRL-01-T02 | Not yet started | Backend | Implement sector/region control summaries | Aggregate authoritative cell control into higher-level summaries without making them primary combat state. | Summary is deterministic and updates after cell changes. | CTRL-01-T01 | Unit tests | P1 | GDD §5 |
| CTRL-01-T03 | Not yet started | Backend | Integrate control recompute into simulation tick | Recompute affected cells after command/combat/displacement state changes each tick. | Control change emits structured event and does not leak hidden pressure values. | CTRL-01-T01, WORLD-03-T02 | Scenario + event tests | P0 | SDD §15, §23 |
| CTRL-01-T04 | Not yet started | Backend | Derive partial facility control | Summarize member-cell control without a facility-wide capture shortcut. | Western port cells can be controlled while eastern cells resist; full control requires all members; capturing one cell never flips siblings; holding remains governed by cell rules. | CTRL-01-T03, GRID-02-T02 | Unit + multi-cell scenario regression | P1 | GDD §5.1; SDD §6, §15 |

## KNOW-01 --- Player knowledge

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| KNOW-01-T01 | Not yet started | Backend | Create IntelFact/KnowledgeRecord model | Persist side-specific observations, estimates, confidence, source and timestamps. | Knowledge round-trips and can represent stale/uncertain hostile information. | WORLD-01-T01 | Unit + integration | P0 | GDD §9; SDD §11 |
| KNOW-01-T02 | Not yet started | Backend | Implement PerfectKnowledgeAdapter for developer scenarios only | Provide opt-in dev/test adapter while production read models require knowledge. | Adapter is impossible to enable accidentally in normal player flow. | KNOW-01-T01 | Unit tests | P2 | SDD §25 |
| KNOW-01-T03 | Not yet started | QA | Create truth-vs-knowledge leakage rules | Assert hostile world truth never enters player-facing read models without valid knowledge source. | Intentional leak fixture fails. | KNOW-01-T01, ENV-04-T06 | Invariant + integration | P0 | SDD §6, §26 |

## MAP-01 --- Strategic map

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MAP-01-T01 | Not yet started | Backend | Create strategic map read model | Combine geography, friendly truth and hostile Knowledge into one player-facing map model. | Map model contains no unauthorized hostile truth. | GRID-01-T01, KNOW-01-T01, CTRL-01-T01 | Read-model tests | P0 | GDD §20 |
| MAP-01-T02 | Not yet started | Frontend | Build simple SVG/HTML strategic map | Render cells/connections, known control, formations/known contacts and selection. | Player can navigate map to operation/mission/formation/cell. | MAP-01-T01 | Component + E2E | P1 | GDD §20 |
| MAP-01-T03 | Not yet started | Frontend | Add uncertainty/staleness presentation | Show confidence/last-observed states without revealing hidden percentages or totals. | Stale/estimated control/contact is visually distinguishable from current friendly truth. | MAP-01-T02 | Component + E2E | P1 | GDD §9, §13 |
| MAP-01-T04 | Not yet started | Frontend | Present facility footprints and partial control | Show one facility spanning cells while retaining cell selection/control and knowledge limits; render continuous terrain without automatic facility merging. | A four-cell port has one identity and separately visible known control per cell; map does not imply unknown areas are captured. | MAP-01-T03, CTRL-01-T04 | Component + E2E | P1 | GDD §5.1; SDD §6 |
| MAP-01-T05 | Not yet started | Full stack | Browse countries and formations from Map | Add the initial country overview to Map: select either country and drill into its formation hierarchy to inspect generated starting state. This phase explicitly uses perfect-knowledge inspection; no geographic markers, cell positions or enemy management controls. Preserve the later Truth/Knowledge boundary. | Both scenario countries and correct country-scoped formations/counts appear; no cross-country mutation is possible; reload preserves state; geographic map work remains MAP-01-T01/T02. | PERS-02-T06, PERS-02-T04 | Native read-model + component + E2E | P1 | GDD Initial-load inspection and organization |

# EPIC-12 --- Events, Timelines, Careers & In Memoriam

## HIST-01 --- Event system

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HIST-01-T01 | Not yet started | Backend | Create Event schema/domain model | Persist structured simulation events with game time, entity refs, visibility and significance. | Events can represent movement, detection, combat, casualties, control, command and Decision Point changes. | WORLD-01-T01 | Unit + integration | P0 | GDD §18; SDD §18 |
| HIST-01-T02 | Not yet started | Backend | Create event append service | Append immutable/material events transactionally from simulation systems. | Events share consistent metadata and cannot be partially written with state mutation. | HIST-01-T01, ENV-03-T04 | Integration tests | P0 | SDD §18 |
| HIST-01-T03 | Not yet started | Backend | Create entity/time/type history queries | Query events for Mission, Operation, formation, person, cell and elapsed time window. | Timeline queries return ordered relevant events efficiently. | HIST-01-T02 | Repository tests | P1 | GDD §18 |

## HIST-02 --- Personnel history and casualties

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HIST-02-T01 | Not yet started | Backend | Create casualty/wound/death event payloads | Record persistent casualty identity, engagement, time, severity and source context. | Wound/death events can drive person history and In Memoriam. | HIST-01-T02 | Unit + integration | P0 | GDD §12, §18 |
| HIST-02-T02 | Not yet started | Backend | Create person career/history read model | Aggregate joining/leaving service, assignments, promotions, engagements, all wounds with severity/context/outcome, recovery, retirement, discharge reasons and death; expose current health and retained wound history as the Health Report. | Every served person remains queryable regardless of status; accumulated wounds and career links survive recovery, reassignment and save/load. | HIST-02-T01, PERS-01-T01 | Read-model tests | P1 | GDD §12, §14 |
| HIST-02-T03 | Not yet started | Frontend | Build In Memoriam/archive view | Provide a searchable former-personnel archive including retired/discharged personnel and an In Memoriam view for killed personnel; drill into career history and the Health Report. | Archive derives from persistent person/events; every served person remains accessible regardless of status, with visibility rules respected. | HIST-02-T02 | Component + E2E | P2 | GDD §18 |
| HIST-02-T04 | Not yet started | QA | Create HeavyCasualtiesRecovery scenario | Generate wounds/deaths, advance recovery, return survivors to personnel pool or discharge. | Same seed reproduces outcomes and career history. | COMBAT-04-T03, TRAIN-02-T01 | Scenario regression | P1 | GDD §12 |
| HIST-02-T05 | Not yet started | Backend | Materialize named civilian casualties | Resolve casualty-producer integration and visibility rules at kickoff; atomically debit resolved anonymous losses and generate seeded permanent identities linked to incidents; reuse already named people. | Retry/rollback/reload preserve counts and identities without duplication; no invented service/biography; a deterministic incident fixture proves producer-to-record integration. | PERS-01-T05, GRID-03-T01, HIST-01-T02 | Conservation + transaction + scenario | P0 | GDD named civilian casualties; SDD population boundary |
| HIST-02-T06 | Not yet started | Frontend | Display named civilian casualty records | Show visible incident casualty summaries with expandable lists and linked individual records. | Names, birthdays, citizenship and recorded incident context survive reload; unknown details stay unknown; reports respect Knowledge and do not create one notification per death. | HIST-02-T05, HIST-02-T03, KNOW-01-T01 | Read-model leakage + component + E2E | P0 | GDD named civilian casualties |
| HIST-02-T07 | Not yet started | Design | Define retained formation history and disbandment | Keep disbanded formations searchable by persistent identity and historical names; agree lifecycle rules before implementing disbandment. | Define disbandment conditions, personnel/equipment/child disposition, retained history and lookup, and reconstitution/number reuse. Create implementation tickets after agreement; no destructive deletion or invented automatic disbandment thresholds. | PERS-02-T01, HIST-01-T02 | Design review + lifecycle examples | P2 | GDD Formation names and retained identities; SDD Future formation naming and history boundary |

## HIST-03 --- Mission and Operation history

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HIST-03-T01 | Not yet started | Backend | Create Mission/Operation timeline read models | Filter structured events into Mission and Operation histories while respecting Knowledge visibility. | Timeline shows causally ordered movement/contact/combat/control/report events. | HIST-01-T03, KNOW-01-T01 | Read-model + leakage tests | P0 | GDD §18 |
| HIST-03-T02 | Not yet started | Frontend | Render Operation and Mission timelines | Display accumulated events across multi-tick advancement with links to entities. | A 24h advance can produce a readable timeline without per-tick spam. | HIST-03-T01 | Component + E2E | P1 | GDD §4, §18 |

# EPIC-13 --- Enemy Military Controller

Implement a simple explainable enemy controller that uses the same
commands/resources and can materially disrupt player plans.

## AI-01 --- Shared controller command boundary

**Story:** As architecture, human and AI controllers must obey the same
domain command rules.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AI-01-T01 | Not yet started | Architecture | Define Controller interface/application command gateway | Expose legal military commands without direct state mutation. | Both PlayerController and AIController can invoke same validated command services. | OPS-02-T03, COMBAT-01-T02 | Architecture/unit | P0 | SDD AI |
| AI-01-T02 | Not yet started | QA | Add anti-cheat controller invariants | Assert AI cannot create inventory, bypass movement, ignore assignment conflicts or spend player resources. | Intentional cheating controller fixture fails tests. | AI-01-T01, ENV-04-T06 | Invariant tests | P0 | SDD §15 |

## AI-02 --- Operational decision scoring

**Story:** As the enemy, I can choose simple
Hold/Advance/Attack/Withdraw/Reinforce/Resupply actions based on my
situation.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AI-02-T01 | Not yet started | Backend | Create AI state assessment | Summarize known threat, objective, readiness, supply, geography and available formations/resources. | Assessment uses AI country's knowledge/resources only. | AI-01-T01, KNOW-01-T01 | Unit tests | P1 | SDD §15 |
| AI-02-T02 | Not yet started | Backend | Implement explainable action scoring | Score limited candidate actions with centralized weights and reason breakdown. | Fixed state gives deterministic ranking; score trace lists contributing factors. | AI-02-T01 | Unit/snapshot | P1 | SDD §15 |
| AI-02-T03 | Not yet started | Backend | Implement AI command issuance phase | Choose legal action(s) and issue through shared gateway during AdvanceTime. | AI command cannot bypass validation; failures are logged/explainable. | AI-02-T02, WORLD-03-T02 | Simulation test | P1 | SDD §13 |
| AI-02-T04 | Not yet started | Frontend | Expose AI score trace in Simulation Lab | Show candidate actions, scores, rejected actions and issued commands. | Developer can explain why enemy chose an action on a given day/seed. | AI-02-T03, ENV-06-T03 | Simulation Lab E2E | P2 | SDD §25 |
| AI-02-T05 | Not yet started | QA | Create plan-disruption enemy scenario | Enemy reinforcement/counterattack can stall or invalidate a player plan. | Scenario produces materially different next decision without AI cheating. | AI-02-T03, OPS-03-T05, COMBAT-04-T04 | Scenario regression | P0 | MVP proof loop |

# EPIC-14 --- Integrated Time Simulation, Reporting & Vertical Slice

## DAY-01 --- Full simulation tick pipeline

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DAY-01-T01 | Not yet started | Backend | Compose full 15-minute simulation tick pipeline | Replace no-op adapters with ordered Mission, detection/contact/combat/control/resource/recovery/event phases as implemented. | Tick ordering is explicit, deterministic and scenario-tested. | WORLD-03-T02, OPS-04-T02, COMBAT-04-T04, CTRL-01-T03 | Integration + scenario | P0 | SDD §23 |
| DAY-01-T02 | Not yet started | Backend | Create tick/AdvanceTime trace descriptor | Record seed/context, tick times, phase summaries and event IDs needed to reproduce a run. | Failed scenario can be reproduced from trace/seed. | DAY-01-T01 | Trace replay tests | P0 | SDD §18, §22 |
| DAY-01-T03 | Not yet started | QA | Run global invariants at committed tick boundary | Execute critical invariants before committing invalid simulation state. | Intentional invalid state prevents commit with precise diagnostics. | DAY-01-T01, ENV-04-T06 | Integration/invariant | P0 | SDD §21, §26 |
| DAY-01-T04 | Not yet started | DevEx | Add per-phase/tick performance timings | Measure tick phases and total multi-tick AdvanceTime duration. | Simulation Lab/perf output identifies expensive phases without changing deterministic state. | DAY-01-T01 | Performance smoke | P2 | SDD §22 |

## DAY-02 --- Player interruption/revision workflow

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DAY-02-T01 | Not yet started | Frontend | Connect Inbox/interrupt → Map/Operation/Mission navigation | Allow player to jump from report/Decision Point to relevant operational state. | Interruption context is actionable in one navigation flow. | CMD-03-T03, MAP-01-T02, OPS-03-T04 | E2E | P1 | GDD §20 |
| DAY-02-T02 | Not yet started | Frontend | Connect Mission revision controls after reports | Create/adjust subsequent Missions from current Operation after new information without mutating historical Missions. | Player can react to report and resume AdvanceTime. | DAY-02-T01, OPS-01-T03 | E2E | P1 | GDD §6, §17 |

## SLICE-01 --- MVP vertical slice

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SLICE-01-T01 | Not yet started | QA | Author Base--Forest--Airfield vertical slice fixture | Build Blue/Red formations, military inventory, operation, connected cells and hidden enemy state. | Fixture loads in Simulation Lab and exercises current architecture. | GRID-01-T02, PERS-02-T06, INV-01-T03, OPS-03-T01 | Scenario regression | P0 | GDD §21 |
| SLICE-01-T02 | Not yet started | QA | Automate vertical-slice golden path | Execute MOVE → SECURE → HOLD plus Recon/Intel/Contact/Combat/Control over multi-tick time advancement. | Golden path reaches coherent state with timeline and no knowledge leak/invariant failure. | SLICE-01-T01, DAY-01-T01, HIST-03-T01 | Scenario + E2E | P0 | GDD §21 |
| SLICE-01-T03 | Not yet started | QA | Add vertical-slice failure/stress paths | Cover bad intel, one-sided detection, failed detachment, casualties, depletion and Decision Point interruption. | Each failure path is deterministic and regression-protected. | SLICE-01-T02 | Scenario batch | P0 | GDD §21-22 |
| SLICE-01-T04 | Not yet started | QA | Define MVP1 core exit checklist | Define objective criteria for first playable operational simulation before deeper logistics/air/medical systems. | Checklist requires coherent loop, persistence, scenarios, UI drill-down, deterministic tests GEN-01-T06 evidence for generated two-country starts and conflict/peacetime gameplay, SAVE-01-T04 populated-world restore evidence, and SAVE-01-T05 supported-save upgrade/recovery evidence. Require MVP Career section, certificate/deployable eligibility and named civilian casualty evidence. | SLICE-01-T02, GEN-01-T06, SAVE-01-T04, SAVE-01-T05, PERS-01-T06, TRAIN-01-T06, HIST-02-T06 | Review + CI evidence | P0 | GDD §24 |

## SCEN-01 --- Playable scenarios and scripted situations

**Story:** As the player, I can select a complete authored scenario and play the normal game loop. Optional scripts introduce situations through normal commands while the simulation determines outcomes. These follow-ups wait for the shared gameplay systems; WORLD-02-T05 remains a geography fixture.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCEN-01-T04 | Completed | Design | Record scenario-to-save developer workflow | Document scenario-owned setup, shared builders and a root save-generation command without implementing it. | GDD, SDD, testing guide and implementation tickets distinguish loadable current-system fixtures from full-loop playable scenarios and keep real saves free of test-only mocks. | ENV-06-T01, ENV-06-T02 | Documentation consistency | P1 | SDD section 25.1 |
| SCEN-01-T01 | Not yet started | Backend | Instantiate playable scenario campaigns | Define versioned scenario capability requirements and populate complete authored campaigns through the shared creation/persistence boundary; reuse the PERS-02-T06 scenario-to-save command, BorderCrisis geography and shared builders; extend capability validation to the full playable loop rather than implementing a second generator. | Incomplete definitions cannot launch as playable; valid definitions create independent saves and all implemented systems use ordinary campaign state. | WORLD-02-T05, GEN-01-T05, SLICE-01-T02 | Integration + invariant + save round-trip | P1 | GDD playable scenarios; SDD section 25.1 |
| SCEN-01-T02 | Not yet started | Backend | Execute persistent scripted scenario triggers | Introduce scheduled/conditional situations via normal validated commands, including aggressive government Directives; agree tick phase, ordering, active-Directive conflicts and failure/retry semantics at kickoff. | Fixed inputs reproduce actions and causal history; save/reload preserves pending/consumed triggers without duplicate issuance; scripts never bypass command validation or force combat/control outcomes. | SCEN-01-T01, GOV-02-T03, DAY-01-T01 | Deterministic scenario + command + continuation regression | P1 | GDD playable scenarios; SDD section 25.1 |
| SCEN-01-T03 | Not yet started | Full stack | Launch and play authored scenarios | Add scenario selection to campaign startup and complete a playable BorderCrisis setup with agreed scripted situations; clarify selection fields and authored objectives at kickoff. | Player launches a separate campaign, receives a scripted Directive through the ordinary systems, can respond through the normal loop and save/reopen without resetting scenario progress. | SCEN-01-T02 | Component + native E2E + gameplay scenario | P1 | GDD playable scenarios; SDD section 25.1 |

# EPIC-15 --- History-Scale Stability, Packaging & Release Readiness

Validate that the vertical slice survives long runs, migration,
packaging and offline desktop distribution.

## PERF-01 --- Soak and scale testing

**Story:** As engineering, we can prove simulation integrity beyond a
few handcrafted days.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PERF-01-T01 | Not yet started | QA | Create synthetic army/world generators | Generate valid 1k, 10k and later larger person/entity worlds for profiling without hand-authored content. | Generated worlds pass invariants and are seed reproducible. | PERS-02-T02, ENV-06-T02 | Generator tests | P1 | SDD §22 |
| PERF-01-T02 | Not yet started | QA | Create multi-year soak runner | Run campaigns for thousands of days with scripted controller activity and periodic invariants. | No crash, negative inventory, zombie assignments or unbounded obvious corruption over target run. | PERF-01-T01, DAY-01-T01 | Soak test | P1 | SDD §21 |
| PERF-01-T03 | Not yet started | QA | Create performance budget report | Measure AdvanceTime phase timings, DB growth and memory for representative worlds. | Report identifies bottlenecks; no Rust/native extraction without measured need. | PERF-01-T02, DAY-01-T04 | Performance test | P2 | SDD §22 |

## SAVE-01 --- Save migration and recovery

**Story:** As a player/developer, campaign files survive supported
schema changes and failed days safely.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SAVE-01-T01 | Not yet started | Backend | Create representative prior-schema migration fixtures | Archive DB fixtures for each schema milestone and test forward migration. | Every supported prior fixture migrates to latest in CI. | ENV-03-T02 | Migration tests | P1 | SDD §18 |
| SAVE-01-T02 | Not yet started | Backend | Implement pre-destructive-migration/dev backup policy | Create backup/checkpoint before destructive migration in development/tooling as specified. | Forced migration failure leaves recoverable original DB. | SAVE-01-T01 | Integration | P2 | SDD §18 |
| SAVE-01-T03 | Not yet started | Backend | Implement pre-day recovery checkpoint strategy | Preserve enough state to recover from unexpected AdvanceTime commit failure/crash according to chosen SQLite strategy. | Test-induced failure returns to last valid committed day. | DAY-01-T01 | Crash/rollback integration | P1 | SDD §23 |
| SAVE-01-T04 | Not yet started | QA | Verify populated-world restore and continuation | Save and reopen a populated world with explicit connections, military/civilian occupants, resources and ongoing actions; compare continued simulation with an uninterrupted run. | No entity, location, edge, control or resource loss/reset; movement and applicable engagement/order/RNG progression resume consistently; invalid saves fail explicitly. | GRID-01-T05, GRID-01-T03, GRID-03-T01, OPS-02-T01, DAY-01-T01, SLICE-01-T02 | Native integration + deterministic scenario + E2E | P0 | GDD section 21; SDD full-world persistence |
| SAVE-01-T05 | Not yet started | Backend + Frontend | Upgrade supported older saves safely when loading | Add the application-owned upgrade workflow to campaign loading using the existing migration runner; back up before mutation, validate the upgraded campaign and expose progress/recovery errors. Each migration defines its own data transformation and supported source versions. | Supported older saves upgrade and load offline with campaign identity and existing progress preserved; an original backup is recoverable; injected failure/interruption leaves no partially upgraded playable save; unsupported/future versions remain untouched; listing is read-only. | SAVE-01-T01, WORLD-01-T03 | Native migration/failure integration + frontend behavior + load E2E | P0 | GDD section 21; SDD section 18 |

## REL-01 --- Desktop release packaging

**Story:** As the product, MVP1 can be handed to a tester as a normal
offline desktop application.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REL-01-T01 | Not yet started | Desktop | Create reproducible release build command | Produce signed/unsigned development release artifact using documented build environment. | Clean CI/local release command produces launchable artifact. | ENV-02-T02, ENV-05-T01 | Build smoke | P1 | SDD §27 |
| REL-01-T02 | Not yet started | QA | Add packaged executable smoke suite | Launch built app, create/load campaign, run one day and exit/reopen with network disabled. | Core flow succeeds entirely offline in packaged build; a supported prior-schema save upgrades and resumes, with backup/recovery and unsupported-version rejection verified. | REL-01-T01, SLICE-01-T02, SAVE-01-T05 | Packaged E2E | P0 | SDD §24, §27 |
| REL-01-T03 | Not yet started | Desktop | Document Steam integration boundary | Document app ID placeholders, save path expectations and future Steamworks integration without making it a core dependency. | Core build has no Steam requirement; integration points are isolated/documented. | REL-01-T01 | Documentation review | P2 | SDD technology/distribution |

------------------------------------------------------------------------

------------------------------------------------------------------------

## REL-02 --- Deferred online saves and shared seeds

Post-MVP only; this story does not block the first playable offline desktop version.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REL-02-T01 | Not yet started | Design | Define online campaign storage and shared-seed browsing | After MVP1, define hosted campaign storage and seed browsing with stored campaign state, stable IDs, access/account rules and sync behavior. | Approved design distinguishes starting from a seed from resuming progress; repeated seeds do not alias campaigns; offline behavior and future implementation tickets are explicit. No hosted service is required for MVP1. | REL-01-T02 | Design review | P3 | GDD §21; SDD §24 |

## Current Architecture Checkpoints

The backlog now assumes the following implementation baseline:

-   15-minute simulation tick; multi-tick AdvanceTime with early
    interruption.
-   One Operational Cell = one meaningful terrain/infrastructure
    objective in MVP1.
-   Directive → Operation → Mission → sequential Command queue.
-   MOVE / OBSERVE / SECURE / HOLD only for the core command vocabulary.
-   SECURE Approach: CAUTIOUS / BALANCED / FORCEFUL.
-   Contact Posture: AVOID / OPPORTUNISTIC / AGGRESSIVE.
-   Shared detection feeds Intel from OBSERVE and incidental/contact
    sources.
-   Contact generates squad-level encounter candidates and decides which
    become Engagements.
-   Combat receives those actual squads; no posture-based formation
    participation percentage.
-   Casualties/wounds degrade persistent Combat Effectiveness;
    posture/self-preservation drives continue/detach behavior.
-   SECURE and HOLD establish control through hidden world-truth control
    pressure.
-   Military-wide inventory is the MVP supply abstraction; local
    logistics is deferred.
-   Exact formulas/thresholds are tuned through Scenario Library and
    batch simulation rather than treated as architecture blockers.

## First Playable Coding Sequence

1.  Finish the currently active foundation tickets without changing
    their content/status.
2.  Complete SQLite test harness, deterministic RNG, invariants and
    Scenario Library bootstrap.
3.  Campaign + 15-minute clock + AdvanceTime.
4.  OperationalCell graph + formation location.
5.  Person/squad/formation persistence.
6.  Military-wide inventory + equipment assignment.
7.  Operation + Mission + Command queue.
8.  MOVE.
9.  Shared detection + Intel.
10. Contact encounter generation + posture/viability decisions.
11. Combat + wounds/deaths + Combat Effectiveness + detachment.
12. SECURE/HOLD + Control.
13. Events/timeline/reports + Decision Point interruption.
14. Strategic Map / Operation / Mission UI.
15. Base--Forest--Airfield vertical slice and batch tuning.

## Definition of Done

A simulation ticket is Done only when its acceptance criteria pass,
persistence/migration work is complete where relevant, deterministic
automated tests exist, and at least one named scenario/regression
fixture exposes the player-visible behavior where practical.

# EPIC-16 --- Stress-Test Refinements

These tickets are new. Existing ticket rows and **all existing Status
values above remain unchanged**.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TIME-01-T01 | Not yet started | Backend | Implement `OperationalSchedulePolicy` | Configurable 16h operational/8h rest policy. Key variables: `SIMULATION_TICK_MINUTES=15`, `operationalStartMinute`, `operationalDurationMinutes=960`, `restDurationMinutes=480`. MOVE/OBSERVE/SECURE use `canProgress`; HOLD preserves position/control overnight. | Boundary tests prove pause/resume at rest automatically; no deliberate night offensive progression. | WORLD-03-T01, OPS-04-T02 | Unit + day/night scenario | P0 | GDD §25.1; SDD §31.1 |
| TIME-01-T02 | Not yet started | Backend | Create `AdvanceRequest` lifecycle | Move advancement orchestration into the native backend with one shared world clock, deterministic system ordering, atomic tick commits and committed progress delivery. Model `RUNNING/PAUSED/COMPLETED/STOPPED/INTERRUPTED`; Pause/Resume/Stop. Routine Events never hard-stop; DecisionPoint/error does. | Pause freezes time at a committed tick; Resume keeps horizon; Stop returns after the last committed tick and synchronizes displayed state. New orders affect subsequent ticks, with no speculative rewind. | WORLD-03-T02 | State-machine + integration | P0 | SDD §31.1 |
| TIME-01-T03 | Not yet started | Frontend | Build live Advance Time screen | One-click Advance Time entry with no required duration selection. Left: live committed collapsible Ongoing + Recent Timeline. Right: expandable Overview. Pause/Resume + Stop always available. Click item = Stop + navigate. Internal horizon completion = review + interruptible auto-continue countdown; batched committed updates with bounded buffering/backpressure keep controls responsive and displayed time close to backend time. | E2E covers advance/pause/resume/stop/navigation/auto-continue without per-tick animation. | TIME-01-T02, HIST-04-T03 | Component + E2E | P0 | GDD §25.2 |
| TIME-01-T04 | Not yet started | QA | Create 90-day quiet progression scenario | Advance training/production/recovery for 90 days without per-tick acknowledgement. | Deterministic; routine Events never force stop; projections remain bounded. | TIME-01-T02, TRAIN-01-T03 | Scenario + perf smoke | P1 | GDD §25.1 |
| INTEL-02-T01 | Not yet started | Backend | Extend `DetectionResult` | Add stable `subjectId`, optional parent formation, `observedActivity`, `observedDirection`, confidence/source/time. Examples: R1 moving northbound; R1 SECURING/HOLDING/OBSERVING C4. | No hidden Mission parameters leak; activity becomes faction Knowledge after commit. | COMBAT-02-T01, KNOW-01-T01 | Unit + leakage | P0 | GDD §25.3; SDD §31.2 |
| INTEL-02-T02 | Not yet started | Backend | Deduplicate sightings by entity identity | Repeated sightings update one hostile KnowledgeRecord; parent formation can accumulate discovered members without revealing total. Example: B1+B2 see R4 → one R4 history. | Duplicate sightings cannot inflate enemy count; last-known state updates correctly. | INTEL-02-T01 | Unit + integration + property | P0 | SDD §31.2 |
| INTEL-02-T03 | Not yet started | Backend | Formalize formation-wide OBSERVE | All subordinate teams conduct OBSERVE abstractly. `effort` controls detection opportunity intensity; `intelThreshold` completion; posture fight willingness. | No squad micro/sub-cell coordinates; OBSERVE alone grants no stealth/combat penalty. | COMBAT-02-T02, PERS-02-T02 | Unit + scenario | P0 | GDD §25.3 |
| CONTACT-02-T01 | Not yet started | Backend | Implement `CombatElementAvailabilityService` | Available = combat-capable and not in an active Engagement. No reserve state. | Engaged/incapacitated unavailable; detached/finished return when capable. | COMBAT-04-T01 | Unit + invariant | P0 | GDD §25.4 |
| CONTACT-02-T02 | Not yet started | Backend | Implement `SupportRequest` | Engaged team/parent may request support when Command + posture + Engagement Viability justify it. Fields include requester, target team, parent formation, viability, time. | Squad-leader Leadership affects response timing/reliability, not Contact success or combat bonuses. Support never bypasses viability/self-preservation. | CONTACT-02-T01, COMBAT-03-T03 | Unit + scenario | P0 | SDD §31.3 |
| CONTACT-02-T03 | Not yet started | Backend | Resolve support through normal Contact | Available supporter attempts Contact with known target. Permit B1↔R3 and B2↔R3; R3 state/resources remain singular. | Seeded success/failure; no teleport; no duplicated target capability/resources. | CONTACT-02-T02, COMBAT-04-T02 | Unit + property + scenario | P0 | SDD §31.3 |
| CONTACT-02-T04 | Not yet started | QA | Create `AvoidIsNotAShield` scenario | MOVE+AVOID force is detected and prosecuted by enemy. | AVOID cannot cap enemy attack/damage; engaged force uses real capability and detaches normally. | COMBAT-03-T04, COMBAT-04-T04 | Scenario regression | P0 | GDD §25.4 |
| CTRL-02-T01 | Not yet started | Backend | Implement dominance-gated `CellControlState` | Fields: controller, NEUTRAL/CONTESTED/CONTROLLED, capture side/progress. Capture begins only above threshold; larger dominance gap increases capped rate. | No capture below threshold; uncontested capture takes non-zero time; larger gap never slower. | CTRL-01-T01 | Unit + property + integration | P0 | GDD §25.5; SDD §31.4 |
| CTRL-02-T02 | Not yet started | Backend | Implement loss-of-dominance transition | Controller falling below threshold loses control; opposing challenge yields CONTESTED; nobody fills until threshold restored. | 90:10 can capture; 55:45 cannot; reinforcement can break established control. | CTRL-02-T01 | Unit + scenario | P0 | GDD §25.5 |
| CTRL-02-T03 | Not yet started | QA | Create `KingOfTheHillControl` scenario | Exercise HOLD capture, SECURE contested capture, reinforcement breaking dominance, recapture. | Deterministic events; hidden pressure percentages never leak. | CTRL-02-T02 | Scenario regression | P0 | GDD §25.5 |
| HIST-04-T01 | Not yet started | Backend | Extend generic `Event` causal metadata | Add optional importance, incident/engagement and entity/context refs. Events remain immutable/system-agnostic. | Combat/training/procurement/movement/recovery/control share one Event model. | HIST-01-T01 | Migration + integration | P0 | GDD §25.2; SDD §31.5 |
| HIST-04-T02 | Not yet started | Backend | Create generic `Incident` + projector | Incident has id/type/ACTIVE or COMPLETED/start/end/context/entities. Group explicit causal IDs, never timestamp proximity alone. | 50 deaths from one air strike render as one expandable Incident while 50 death Events remain inspectable. | HIST-04-T01 | Unit + projection | P0 | GDD §25.2; SDD §31.5 |
| HIST-04-T03 | Not yet started | Backend | Build `AdvanceTimelineView` + `MilitaryOverviewView` | Timeline exposes `ongoing[]` + `recent[]`; Overview derives current Operations/Training/Personnel/Inventory/Procurement/Maintenance state. | Active Engagement stays Ongoing then moves to Recent; Overview stays correct independent of hidden routine Events. | HIST-04-T02 | Read-model + integration | P0 | GDD §25.2 |
| HIST-04-T04 | Not yet started | QA | Create grouped incident projection scenarios | Generate many related casualties plus unrelated simultaneous Events. | Related events group; unrelated same-time events do not; drill-down preserves individuals/equipment. | HIST-04-T03 | Scenario + snapshot | P1 | GDD §25.2 |


# EPIC-17 --- Playable Two-Country World Generation (MVP)

**Story:** As a new player, I generate a constrained world from a seed, choose one of two countries and begin a valid campaign with governments, relationships, forces and starting resources. This epic is an MVP exit dependency, scheduled after its required systems; it does not interrupt the current geography tickets. Handcrafted maps remain regression fixtures. More countries, variable country sizes, historical diplomacy and separate markets are post-MVP extensions.

| Ticket | Status | Type | Kanban Card / Task | Description | Acceptance Criteria | Dependencies | Required Tests | Priority | Design Ref |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GEN-01-T01 | Not yet started | Design | Specify constrained generation configuration | Specify the shared two-country island, both coastlines and shared border, per-country capital city/Primary Base/airfield/ocean-accessible port minima, cells per sector, coastal logic, facility sizes, land reachability, resources and bounded failure behavior. | Configuration covers all state required for play, both country choices, reproducibility boundaries and explicit unresolved tuning; defaults are agreed before implementation. | WORLD-02-T04, GRID-02-T03, GRID-02-T05, GOV-01-T02 | Schema/config review + validation cases | P1 | GDD section 21; SDD generation integration |
| GEN-01-T02 | Not yet started | Backend | Generate valid two-country geography | Build seeded fixed geography, terrain and facilities using placement and route validators; retain default 2x2 regions and 3x3 sectors per region. | Same seed/version/config yields the same map; impossible constraints fail within agreed bounds; each country meets island/coastline, capital/base/airfield/port, placement, footprint and starting land-route requirements. | GEN-01-T01, GRID-02-T04 | Seed sweep + property + scenario | P1 | GDD sections 5, 21; SDD section 6 |
| GEN-01-T03 | Not yet started | Backend | Generate governments and starting relationship | Create both governments/leaders with contrasting aggression profiles and the supported bilateral relationship using existing domain services. | Each country has its own leader; initial state supports early conflict Directives and the agreed ceasefire policy; selection does not reroll personalities. | GEN-01-T02, GOV-01-T02, GOV-03-T01 | Determinism + government integration | P1 | GDD section 21; SDD generation integration |
| GEN-01-T04 | Not yet started | Backend | Populate and validate playable starting resources | Instantiate country forces, people, agreed civilian presence, equipment, funds and remaining resources needed for the supported gameplay loop from agreed templates. | Both countries are playable; references, equipment assignments, inventory conservation and resource prerequisites validate; no invented equality/balance assumptions. | GEN-01-T03, PERS-02-T04, INV-02-T02, PROC-02-T01, LOG-04-T01, GRID-03-T01 | Invariant + resource integration | P1 | GDD section 21; SDD generation integration |
| GEN-01-T05 | Not yet started | Full stack | Integrate generation and country choice into New Campaign | Orchestrate validated generation, offer either country, assign one player/one AI and persist complete state before entering Home; define cancellation and preview fields at kickoff. | New Campaign yields a playable world; both choices work without regeneration; errors/cancellation do not publish partial saves; reload preserves world and chosen country. | GEN-01-T04, WORLD-01-T04, AI-01-T01, GRID-01-T05 | Transaction + component + native E2E | P1 | GDD section 21; SDD sections 21, 24 |
| GEN-01-T06 | Not yet started | QA | Verify generated conflict and peacetime loops | Run representative seeds with either country selected through the operational loop and agreed bounded ceasefire. | Reproducible worlds support conflict, peaceful progression and save/reopen without invariant failures or knowledge leaks; impossible configurations report errors; handcrafted regression fixtures remain. | GEN-01-T05, GOV-03-T02, SLICE-01-T02 | Scenario batch + E2E + regression | P1 | GDD sections 21, 24; SDD testing strategy |
