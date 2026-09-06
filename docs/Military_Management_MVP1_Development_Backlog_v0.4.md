# MILITARY MANAGEMENT --- MVP1 DEVELOPMENT BACKLOG

**Version:** 0.4\
**Purpose:** Studio-quality implementation backlog aligned to Game
Design Document v0.2 and Software Design Document v0.3, updated with
post-v0.3 MVP decisions on operational phases, cross-domain support,
emergency orders, and local mission-critical supply.\
**Primary workflow:** Epic → Story → Task/Ticket. Each Task/Ticket is
intended to be one movable Kanban card / Post-it.

**Scheduling clarification (2026-09-06):** The gameplay work added in v0.4 is deferred until later, after the environment foundation and each ticket's prerequisites are complete. It does not expand ENV-02-T08 or interrupt the current foundation sequence. P0 denotes MVP importance, not permission to start these additions next.

## Backlog Operating Rules

-   **Epics** group major product or engineering capability areas.
-   **Stories** describe a coherent player, system, QA, or engineering
    capability delivered by multiple tasks.
-   **Tasks/Tickets** are the units expected to move across the Kanban
    board.
-   Identify the active task from the current branch and set its Status
    to `In progress` before work begins. Use `Completed` only when that
    task's acceptance criteria have passed; partial scaffolding remains
    `In progress`.
-   A task should be independently understandable, reviewable, and
    testable. If implementation reveals that a task cannot reasonably
    complete in one focused change, split it before work continues.
-   Ticket IDs are stable references for commits, pull requests, Codex
    prompts, scenarios, and test names.
-   `P0` = required foundation/core MVP1 proof; `P1` = required MVP1
    capability; `P2` = important but can trail the first playable slice;
    `P3` = defer if schedule pressure requires.
-   Every persistent schema change requires a migration and migration
    test.
-   Every simulation-visible bug should become a regression test or
    named Scenario Library fixture where practical.
-   Domain/application work must remain deterministic under an explicit
    seed and must not introduce uncontrolled simulation randomness.
-   Completion of a feature includes its required automated testing and
    development-tool visibility; testing is not a cleanup phase.

## Recommended Kanban Columns

`Backlog → Ready → In Progress → Code Review → QA / Scenario Verification → Done`

**Current implementation status (2026-09-05 audit):** ENV-02-T01 and the
current branch ticket ENV-02-T02 are Completed: root development-window
launch, release build and executable launch smoke passed.
ENV-01-T01/T03/T07 and ENV-04-T08 are also verified Completed;
unfinished foundation work remains In progress. Full fresh-PC bootstrap,
HMR workflow (ENV-02-T09) and networking-disabled startup (ENV-02-T10)
are not complete. See `docs/project_audit.md` for per-ticket evidence.

**v0.4 planning note (2026-09-06):** Existing ticket statuses from v0.3
are preserved. Newly added tickets begin as `Not yet started`. The newly
solidified operational/logistics rules are treated as the current MVP
working design, but remain intentionally revisable where playtesting or
further design work shows the abstraction is wrong.

## Task Card Minimum Definition

  Field                 Required content
  --------------------- --------------------------------------
  ID                    Stable task identifier
  Title                 Concrete piece of work
  Description           Implementation intent and boundary
  Acceptance Criteria   Objective conditions for Done
  Dependencies          Blocking task IDs, if any
  Tests                 Required automated/manual validation
  References            GDD/SDD sections

------------------------------------------------------------------------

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

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status      Type            Kanban Card / Task         Description                                     Acceptance Criteria Dependencies   Required Tests           Priority   Design
                                                                                                                                                                                             Ref
  ------------ ----------- --------------- -------------------------- ----------------------------------------------- ------------------- -------------- ------------------------ ---------- --------
  ENV-01-T01   Completed   DevEx           Initialize pnpm workspace  Create the root pnpm workspace and package      Clean clone can run None           Bootstrap smoke          P0         SDD §2,
                                           and package manifests      manifests; pin supported Node/pnpm versions and `pnpm install`;                                                        §26
                                                                      package-manager metadata.                       lockfile committed;                                                    
                                                                                                                      workspace packages                                                     
                                                                                                                      resolve.                                                               

  ENV-01-T02   In progress DevEx           Enforce Node and pnpm      Configure Corepack/packageManager and explicit  Unsupported         ENV-01-T01     Version-check test       P0         SDD §25
                                           versions                   version checks.                                 versions fail with                                                     
                                                                                                                      actionable                                                             
                                                                                                                      remediation;                                                           
                                                                                                                      supported versions                                                     
                                                                                                                      pass locally and in                                                    
                                                                                                                      CI.                                                                    

  ENV-01-T03   Completed   Architecture    Create workspace package   Create `apps/desktop`, application, domain,     Packages typecheck; ENV-01-T01     Architecture/typecheck   P0         SDD §26
                                           boundaries                 simulation, persistence, shared, scenarios,     domain/simulation                  smoke                               
                                                                      tests, scripts, docs and dev-data boundaries.   do not depend on                                                       
                                                                                                                      React/Tauri;                                                           
                                                                                                                      documented                                                             
                                                                                                                      dependency                                                             
                                                                                                                      direction holds.                                                       

  ENV-01-T04   In progress DevEx           Add environment            Implement read-only environment checks for      Script returns      ENV-01-T02     Verification             P0         SDD
                                           verification script        Node, pnpm, Rust/Cargo, Tauri prerequisites,    non-zero on unmet                  fixture/smoke                       §25.3
                                                                      WebView/build tools, and project readiness.     requirements and                                                       
                                                                                                                      prints precise                                                         
                                                                                                                      remediation.                                                           

  ENV-01-T05   In progress DevEx           Implement idempotent       Create `scripts/bootstrap.ps1` that verifies    Running bootstrap   ENV-01-T03,    Fresh-clone + repeat-run P0         SDD
                                           Windows bootstrap          prerequisites, installs packages, provisions    twice is safe;      ENV-01-T04     bootstrap tests                     §25.2
                                                                      directories/config, initializes                 existing                                                               
                                                                      DB/migrations/seeds, and runs smoke validation. config/data are not                                                    
                                                                                                                      destroyed;                                                             
                                                                                                                      successful run ends                                                    
                                                                                                                      with `pnpm dev`                                                        
                                                                                                                      instruction.                                                           

  ENV-01-T06   In progress DevEx           Add macOS/Linux bootstrap  Create `scripts/bootstrap.sh` with equivalent   Supported           ENV-01-T05     Shell bootstrap smoke    P1         SDD
                                           companion                  project-local setup where practical and clear   non-Windows                                                            §25.2
                                                                      prerequisite remediation.                       environment can                                                        
                                                                                                                      reach project-ready                                                    
                                                                                                                      state without                                                          
                                                                                                                      divergent project                                                      
                                                                                                                      behavior.                                                              

  ENV-01-T07   Completed   Configuration   Add environment            Add `.env.example`; bootstrap creates           Existing            ENV-01-T05     Idempotence/config test  P0         SDD
                                           configuration templates    `.env.local` only when absent; document         `.env.local` is                                                        §25.4
                                                                      development paths/flags.                        never overwritten                                                      
                                                                                                                      by bootstrap.                                                          

  ENV-01-T08   In progress DevEx           Add root developer command Define stable root commands for                 Routine development ENV-01-T03     Command smoke            P0         SDD
                                           surface                    dev/build/test/check/doctor/database/scenario   requires no manual                                                     §25.1
                                                                      workflows.                                      package-directory                                                      
                                                                                                                      or internal tool                                                       
                                                                                                                      commands.                                                              

  ENV-01-T09   In progress Documentation   Create root developer      Document prerequisites, bootstrap, `pnpm dev`,  New developer can   ENV-01-T05,    Fresh-clone manual       P0         SDD §25
                                           README                     checks/tests, DB commands, Simulation Lab,      reach a running dev ENV-01-T08     validation                          
                                                                      build, recovery, and troubleshooting.           build using README                                                     
                                                                                                                      alone.                                                                 
  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## ENV-02 --- Desktop application shell and approved frontend foundation

**Story:** As a developer, I need the approved frontend stack running
inside the native game window so all product work starts from one
coherent UI system.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status      Type       Kanban Card / Task       Description                        Acceptance Criteria          Dependencies   Required Tests          Priority   Design
                                                                                                                                                                                 Ref
  ------------ ----------- ---------- ------------------------ ---------------------------------- ---------------------------- -------------- ----------------------- ---------- --------
  ENV-02-T01   Completed   Frontend   Create React +           Create the desktop UI package with Root `pnpm dev` can start    ENV-01-T03     UI smoke                P0         SDD §2
                                      TypeScript + Vite        strict TypeScript and Vite         frontend through the project                                                   
                                      application shell        development/build configuration.   orchestration; typecheck                                                       
                                                                                                  succeeds.                                                                      

  ENV-02-T02   Completed   Desktop    Integrate Tauri desktop  Wrap the UI in Tauri and configure `pnpm dev` opens a dedicated ENV-02-T01     Desktop launch smoke    P0         SDD §2,
                                      shell                    local development/production       Tauri window; `pnpm build`                                                     §25.1
                                                               builds.                            produces launchable desktop                                                    
                                                                                                  artifact; no external                                                          
                                                                                                  browser required.                                                              

  ENV-02-T03   Completed   Frontend   Configure Tailwind v4    Add Tailwind and semantic tokens   Core shell uses semantic     ENV-02-T01     Style/build smoke       P0         SDD §2.1
                                      and semantic design      for surfaces, text, borders,       tokens; arbitrary palette                                                      
                                      tokens                   operational states and             classes are not required for                                                   
                                                               intelligence states.               product-state meaning.                                                         

  ENV-02-T04   Completed   Frontend   Install shadcn/ui with   Establish in-repo UI primitives    Representative               ENV-02-T03     Component smoke         P0         SDD §2
                                      Base UI primitives       and approved component-generation  Button/Dialog/Tabs/Tooltip                                                     
                                                               convention.                        render; source lives in                                                        
                                                                                                  repository.                                                                    

  ENV-02-T05   Completed   Frontend   Add Lucide icon          Configure Lucide React and icon    Representative               ENV-02-T04     Component smoke         P1         SDD §2
                                      foundation               usage convention.                  navigation/status icons                                                        
                                                                                                  render without another icon                                                    
                                                                                                  family.                                                                        

  ENV-02-T06   Completed   Frontend   Configure approved       Add Zustand, React Hook Form, Zod, Each dependency is           ENV-02-T04     Integration/component   P0         SDD §2,
                                      frontend utility         TanStack Table v9, and Recharts    available; a minimal typed                  smoke                              §2.2
                                      libraries                without direct Redux               example/test proves                                                            
                                                               dependencies/imports or            integration; campaign state                                                    
                                                               overlapping alternatives;          is not placed in Zustand.                                                      
                                                               Recharts-internal Redux is                                                                                        
                                                               permitted.                                                                                                        

  ENV-02-T07   Completed   Frontend   Create reusable game     Establish `components/game` and    Product screens can compose  ENV-02-T04,    Component tests         P1         SDD §2.1
                                      component layer          initial                            shared game components       ENV-02-T06                                        
                                                               DataTable/status/readiness/intel   instead of one-off UI                                                          
                                                               component contracts using approved implementations.                                                               
                                                               primitives.                                                                                                       

  ENV-02-T08   Completed   Frontend   Add base application     Add placeholders for Inbox,        All routes reachable;        ENV-02-T04     Navigation E2E          P0         SDD §20,
                                      navigation               Strategic Map, Operations,         Simulation Lab hidden by                                                       §25
                                                               Military, Personnel,               release configuration.                                                         
                                                               Logistics/Procurement, History,                                                                                   
                                                               and dev-only Simulation Lab.                                                                                      

  ENV-02-T09   Not yet     Desktop    Verify canonical Tauri   Confirm `pnpm dev` opens Tauri,    Manual/automated smoke       ENV-02-T02,    Dev workflow smoke      P0         SDD
               started                HMR workflow             uses development SQLite path when  demonstrates                 ENV-02-T08                                        §25.1
                                                               available, and React/Vite changes  save-edit-refresh cycle in                                                     
                                                               hot reload without browser-only    Tauri; browser convenience                                                     
                                                               gameplay path.                     does not define alternate                                                      
                                                                                                  behavior.                                                                      

  ENV-02-T10   Not yet     Desktop    Verify offline           Ensure production app requires no  Built app reaches main shell ENV-02-T02     Offline packaging smoke P0         SDD §24
               started                production startup       hosted backend, account, external  with networking disabled.                                                      
                                                               browser, or always-on network.                                                                                    
  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## ENV-03 --- SQLite and migrations

**Story:** As a developer, I need a real local SQLite persistence layer
and migrations available from day one.

  --------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task     Description              Acceptance     Dependencies   Required Tests Priority   Design
                                                                                    Criteria                                                Ref
  ------------ --------- ---------- ---------------------- ------------------------ -------------- -------------- -------------- ---------- --------
  ENV-03-T01   Not yet   Backend    Select and integrate   Choose the minimal       Development    ENV-02-T02     SQLite         P0         SDD §18,
               started              SQLite bridge/query    Tauri-compatible SQLite  app can                       integration               §19
                                    layer                  driver/query             create/open                   smoke                     
                                                           implementation behind    local DB; UI                                            
                                                           repository abstractions; has no direct                                           
                                                           document the choice.     DB access;                                              
                                                                                    foreign keys                                            
                                                                                    enabled.                                                

  ENV-03-T02   Not yet   Backend    Create migration       Add ordered migrations   Fresh DB       ENV-03-T01     Fresh + repeat P0         SDD §18
               started              runner and schema      and schema-version       migrates to                   migration                 
                                    version table          tracking.                latest;                       tests                     
                                                                                    migrations run                                          
                                                                                    once; current                                           
                                                                                    version                                                 
                                                                                    inspectable.                                            

  ENV-03-T03   Not yet   DevEx      Add DB developer       Implement                Commands       ENV-03-T02,    CLI smoke      P0         SDD §18,
               started              commands               `pnpm db:migrate`,       operate from   ENV-01-T08                               §25.1
                                                           `pnpm db:reset`,         repository                                              
                                                           `pnpm db:seed`, and DB   root; reset                                             
                                                           path/diagnostic support. affects                                                 
                                                                                    development                                             
                                                                                    data only.                                              

  ENV-03-T04   Not yet   Backend    Define transaction     Create reusable          Forced failure ENV-03-T01     Rollback       P0         SDD §18,
               started              helper                 transaction boundaries   rolls back all                integration               §23
                                                           for gameplay commands    writes in                                               
                                                           and AdvanceDay commits.  real-SQLite                                             
                                                                                    integration                                             
                                                                                    test.                                                   

  ENV-03-T05   Not yet   DevEx      Integrate database     Bootstrap                Fresh clone    ENV-03-T02,    Fresh/repeat   P0         SDD
               started              readiness into         creates/migrates/seeds   becomes        ENV-03-T03,    bootstrap DB              §25.2,
                                    bootstrap and doctor   only as needed; doctor   DB-ready;      ENV-01-T05     test                      §25.3
                                                           reports DB/migration     repeated                                                
                                                           health without mutation. bootstrap                                               
                                                                                    preserves                                               
                                                                                    existing DB;                                            
                                                                                    doctor is                                               
                                                                                    read-only.                                              
  --------------------------------------------------------------------------------------------------------------------------------------------------

## ENV-04 --- Automated test foundation

**Story:** As a developer, I need fast test layers and CI before
simulation code exists so every system is born testable.

  -----------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status      Type        Kanban Card / Task  Description         Acceptance Criteria     Dependencies   Required      Priority   Design
                                                                                                                      Tests                    Ref
  ------------ ----------- ----------- ------------------- ------------------- ----------------------- -------------- ------------- ---------- --------
  ENV-04-T01   In progress QA          Configure Vitest    Configure Vitest    `pnpm test` fails       ENV-01-T03     Self-test     P0         SDD §21
                                       unit/integration    with coverage,      non-zero on failures                                            
                                       runner              aliases and         and produces coverage.                                          
                                                           deterministic                                                                       
                                                           environment.                                                                        

  ENV-04-T02   Not yet     QA          Configure React     Add component test  Representative game/UI  ENV-02-T04,    Component     P0         SDD §21
               started                 Testing Library     utilities using the component renders and   ENV-04-T01     smoke                    
                                                           approved UI stack.  is interactable in                                              
                                                                               test.                                                           

  ENV-04-T03   Not yet     QA          Create real-SQLite  Create disposable   Isolated tests leave no ENV-03-T02,    Repository    P0         SDD §21
               started                 test harness        SQLite DBs with     persistent state and    ENV-04-T01     integration              
                                                           migrations applied  can exercise                           smoke                    
                                                           automatically.      repositories.                                                   

  ENV-04-T04   Not yet     QA          Configure           Configure           Smoke test launches     ENV-02-T08     E2E smoke     P0         SDD §21
               started                 Playwright E2E      representative      supported app workflow,                                         
                                       harness             player workflow     navigates and asserts                                           
                                                           tests with          content.                                                        
                                                           trace/screenshots                                                                   
                                                           on failure.                                                                         

  ENV-04-T05   Not yet     QA          Configure           Add                 Example property test   ENV-04-T01     Property      P1         SDD §21
               started                 fast-check property property-testing    runs from root test                    smoke                    
                                       testing             support for         workflow.                                                       
                                                           invariants/state                                                                    
                                                           machines where                                                                      
                                                           useful.                                                                             

  ENV-04-T06   Not yet     QA          Create invariant    Registry/runner     Intentional invalid     ENV-04-T01     Invariant     P0         SDD §21
               started                 test framework      supports automated  fixture fails with                     framework                
                                                           tests and           precise invariant                      tests                    
                                                           Simulation Lab.     report.                                                         

  ENV-04-T07   Not yet     QA          Create              Implement explicit  Same seed reproduces    ENV-01-T03     RNG tests     P0         SDD §13
               started                 deterministic RNG   seeded RNG/derived  sequence; simulation                                            
                                       service             streams and         direct randomness is                                            
                                                           prohibit            lint/review blocked                                             
                                                           uncontrolled        where practical.                                                
                                                           simulation                                                                          
                                                           `Math.random()`.                                                                    

  ENV-04-T08   Completed   DevEx       Configure ESLint,   Establish shared    Root                    ENV-01-T03     Config smoke  P0         SDD §2
                                       Prettier and strict code-quality        lint/format/typecheck                                           
                                       TypeScript checks   configuration       commands cover all                                              
                                                           across workspace.   packages.                                                       

  ENV-04-T09   In progress DevEx       Add aggregate       Run format check,   One root command is     ENV-04-T01,    CI execution  P0         SDD
                                       `pnpm check`        lint, typecheck,    suitable for            ENV-04-T08                              §25.1,
                                                           unit/integration    pre-commit/pre-PR                                               §30
                                                           and critical        validation.                                                     
                                                           invariants in                                                                       
                                                           stable order.                                                                       
  -----------------------------------------------------------------------------------------------------------------------------------------------------

## ENV-05 --- CI and diagnostics

**Story:** As a team, we need every change automatically validated and
diagnosable.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task      Description                  Acceptance     Dependencies   Required Tests    Priority   Design
                                                                                        Criteria                                                   Ref
  ------------ --------- --------- ----------------------- ---------------------------- -------------- -------------- ----------------- ---------- --------
  ENV-05-T01   Not yet   DevOps    Create CI pipeline      Run install, lint,           Pull-request   ENV-04-T09,    CI                P0         SDD §21
               started                                     typecheck, unit/integration  CI is          ENV-03-T02     self-validation              
                                                           tests, migrations and E2E    reproducible                                               
                                                           smoke on supported           and fails on                                               
                                                           environment.                 required                                                   
                                                                                        quality gates.                                             

  ENV-05-T02   Not yet   Backend   Create structured       Add logs with                Simulation     ENV-01-T03     Logger tests      P1         SDD §23
               started             development logger      campaign/day/entity/system   errors can                                                 
                                                           phase/seed context.          include enough                                             
                                                                                        state                                                      
                                                                                        references to                                              
                                                                                        reproduce.                                                 

  ENV-05-T03   Not yet   QA        Add test artifact       Retain failure logs,         Failed         ENV-05-T01     Forced-failure    P1         SDD §21,
               started             retention               screenshots, traces and DB   E2E/scenario                  verification                 §23
                                                           fixtures where appropriate.  jobs expose                                                
                                                                                        reproducible                                               
                                                                                        artifacts.                                                 
  ---------------------------------------------------------------------------------------------------------------------------------------------------------

## ENV-06 --- Scenario framework bootstrap

**Story:** As a developer, I need reusable deterministic scenarios from
the beginning so no feature requires tedious manual setup.

  ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task        Description              Acceptance Criteria    Dependencies   Required Tests      Priority   Design
                                                                                                                                                            Ref
  ------------ --------- ---------- ------------------------- ------------------------ ---------------------- -------------- ------------------- ---------- --------
  ENV-06-T01   Not yet   QA         Create scenario           Define metadata, seed,   Scenario can be        ENV-04-T03,    Scenario framework  P0         SDD §21
               started              definition interface      builder/data,            registered, listed,    ENV-04-T07     tests                          
                                                              invariants, tags and     built, reset and run                                                 
                                                              optional run conditions. under fixed seed.                                                    

  ENV-06-T02   Not yet   QA         Create scenario           Add deterministic        Builders create valid  ENV-06-T01     Builder/invariant   P0         SDD §21,
               started              builders/factories        builders for campaign,   minimal entities with                 tests                          §26
                                                              geography, people,       targeted overrides.                                                  
                                                              formations, inventory,                                                                        
                                                              supplier and operation                                                                        
                                                              placeholders.                                                                                 

  ENV-06-T03   Not yet   Frontend   Create Simulation Lab     Build dev-only page with Controls invoke        ENV-02-T08,    Simulation Lab E2E  P0         SDD §21,
               started              shell                     Load, Reset, Advance 1/N application layer      ENV-06-T01                                    §25
                                                              Days, seed override and  without direct DB                                                    
                                                              invariant controls.      mutation.                                                            

  ENV-06-T04   Not yet   QA         Create baseline           First minimal valid      Loads via              ENV-06-T02     Scenario regression P0         SDD §21
               started              EmptyWorld scenario       scenario for             UI/programmatically;                                                 
                                                              environment/regression   invariants pass; same                                                
                                                              checks.                  seed yields same                                                     
                                                                                       state.                                                               
  ------------------------------------------------------------------------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

# EPIC-01 --- Campaign, World & Time Foundation

Implement the persistent campaign clock, countries, geography,
sectors/targets, IDs, and core world queries.

## WORLD-01 --- Campaign lifecycle

**Story:** As a player, I can create, save, load, and advance a
persistent campaign.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket         Status    Type       Kanban Card / Task  Description               Acceptance Criteria   Dependencies    Required      Priority   Design
                                                                                                                          Tests                    Ref
  -------------- --------- ---------- ------------------- ------------------------- --------------------- --------------- ------------- ---------- --------
  WORLD-01-T01   Not yet   Backend    Create Campaign     Add stable ID, root seed, Campaign round-trips  ENV-03-T02,     Unit +        P0         SDD §5,
                 started              entity and          current date/day,         through SQLite        ENV-04-T05      repository               §18
                                      persistence         build/schema/simulation   without                               integration              
                                                          version and status.       identity/version                                               
                                                                                    loss.                                                          

  WORLD-01-T02   Not yet   Backend    Implement create    Create the root campaign  Create returns a      WORLD-01-T01    Command tests P0         SDD §19
                 started              campaign command    and initial metadata      usable campaign;                                               
                                                          transactionally.          duplicate/invalid                                              
                                                                                    creation fails                                                 
                                                                                    cleanly.                                                       

  WORLD-01-T03   Not yet   Backend    Implement campaign  Expose campaign list/load Valid saves load;     WORLD-01-T01    Integration   P0         SDD §18,
                 started              load/save metadata  metadata and validate     invalid/unsupported                   tests                    §23
                                                          schema/version before     saves report                                                   
                                                          play.                     actionable errors.                                             

  WORLD-01-T04   Not yet   Frontend   Build campaign      Provide minimal New       E2E can create,       WORLD-01-T02,   E2E           P1         SDD §27
                 started              start/load shell    Campaign / Load Campaign  close/reopen, and     WORLD-01-T03                             
                                                          UI.                       load a campaign.                                               
  ---------------------------------------------------------------------------------------------------------------------------------------------------------

## WORLD-02 --- World geography

**Story:** As the simulation, I need countries, regions, sectors,
connections, and targets to express operational geography.

  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket         Status    Type      Kanban Card / Task     Description                                           Acceptance Criteria       Dependencies    Required Tests  Priority   Design Ref
  -------------- --------- --------- ---------------------- ----------------------------------------------------- ------------------------- --------------- --------------- ---------- ----------------
  WORLD-02-T01   Not yet   Backend   Create Country entity  Persist country identity, player/enemy ownership,     Countries round-trip and  WORLD-01-T01    Unit +          P0         SDD §5
                 started             and persistence        government link placeholders, and procurement funds   remain campaign-scoped.                   integration                
                                                            field.                                                                                                                     

  WORLD-02-T02   Not yet   Backend   Create Region and      Persist political owner, parent region, terrain,      Valid region/sector graph WORLD-02-T01    Integration +   P0         SDD §5
                 started             Sector entities        connections, defensive preparation, and status        loads;                                    invariant                  
                                                            fields.                                               orphaned/cross-campaign                                              
                                                                                                                  references are rejected.                                             

  WORLD-02-T03   Not yet   Backend   Create strategic       Support                                               Targets can be queried by WORLD-02-T02    Unit +          P1         GDD
                 started             Target entity          City/Base/Port/Airfield/TransportHub/IndustrialSite   sector/type and preserve                  integration                world/targets;
                                                            types with sector location.                           functional metadata.                                                 SDD §5

  WORLD-02-T04   Not yet   Backend   Implement geography    Represent allowed movement/logistics adjacency        Invalid                   WORLD-02-T02    Invariant +     P0         SDD §5
                 started             connection model       between sectors/regions.                              self/cross-campaign edges                 query tests                
                                                                                                                  rejected; traversal query                                            
                                                                                                                  works.                                                               

  WORLD-02-T05   Not yet   QA        Create BorderCrisis    Build two countries with 3--5 regions and useful      Scenario passes           WORLD-02-T03,   Scenario        P1         SDD §1
                 started             geography scenario     border/target layout.                                 invariants and supports   WORLD-02-T04    regression                 
                                                                                                                  later movement/war                                                   
                                                                                                                  stories.                                                             
  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## WORLD-03 --- Simulation time

**Story:** As the game, I need an explicit Command Phase / Advance Day
clock.

  ------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket         Status    Type       Kanban Card / Task    Description          Acceptance      Dependencies    Required      Priority   Design
                                                                                 Criteria                        Tests                    Ref
  -------------- --------- ---------- --------------------- -------------------- --------------- --------------- ------------- ---------- --------
  WORLD-03-T01   Not yet   Backend    Create game clock     Represent campaign   Time changes    WORLD-01-T01    Unit tests    P0         GDD
                 started              service               date/day and         only through                                             Daily
                                                            command/simulation   simulation                                               Turn;
                                                            phase without        command; phase                                           SDD §13
                                                            real-time ticking.   transitions are                                          
                                                                                 valid.                                                   

  WORLD-03-T02   Not yet   Backend    Create initial        Implement ordered    AdvanceDay runs WORLD-03-T01,   Unit +        P0         SDD §13
                 started              AdvanceDay            phase registry with  phases in       ENV-04-T05,     integration              
                                      orchestrator shell    no-op phases and     declared order  ENV-03-T04                               
                                                            deterministic seed   and increments                                           
                                                            context.             day exactly                                              
                                                                                 once on                                                  
                                                                                 success.                                                 

  WORLD-03-T03   Not yet   QA         Add failed-day        Force one phase to   No partial      WORLD-03-T02    Integration   P0         SDD §23
                 started              rollback regression   throw and verify the authoritative                   regression               
                                                            campaign remains at  mutations                                                
                                                            pre-day state.       commit and day                                           
                                                                                 does not                                                 
                                                                                 increment.                                               

  WORLD-03-T04   Not yet   Frontend   Add Advance Day       Expose Advance Day   E2E shows       WORLD-03-T02    E2E           P1         GDD
                 started              control and phase     only in Command      one-day                                                  Daily
                                      lock                  Phase and prevent    increment and                                            Turn
                                                            conflicting player   returns to                                               
                                                            commands during      Command Phase.                                           
                                                            simulation                                                                    
                                                            execution.                                                                    
  ------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-02 --- Personnel, Careers & Formations

Implement persistent individual service members, command positions,
hierarchy, training-ready assignments, and formation summaries.

## PERS-01 --- Persistent people

**Story:** As the game, every service member is a persistent inspectable
person.

  -----------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task       Description      Acceptance        Dependencies   Required      Priority   Design
                                                                               Criteria                         Tests                    Ref
  ------------- --------- ---------- ------------------------ ---------------- ----------------- -------------- ------------- ---------- --------
  PERS-01-T01   Not yet   Backend    Create Person            Implement MVP    Person persists   WORLD-01-T01   Unit +        P0         SDD §5,
                started              entity/schema            identity, age,   and validates                    integration              §11
                                                              career track,    ranges/status.                                            
                                                              rank, skills,                                                              
                                                              health/status,                                                             
                                                              experience and                                                             
                                                              timestamps.                                                                

  PERS-01-T02   Not yet   Backend    Create person            Support ID       Queries return    PERS-01-T01    Repository    P1         SDD §19
                started              repository/search        lookup and       campaign-scoped                  tests                    
                                                              filters for      stable results.                                           
                                                              status, career,                                                            
                                                              rank, assignment                                                           
                                                              and name.                                                                  

  PERS-01-T03   Not yet   Frontend   Build Personnel          Expose           Person can be     PERS-01-T02    Read-model    P1         SDD §20
                started              list/detail read models  roster/search    found and opened                 tests + E2E              
                                                              and persistent   by ID/name.                                               
                                                              person detail                                                              
                                                              with                                                                       
                                                              status/history                                                             
                                                              placeholders.                                                              

  PERS-01-T04   Not yet   QA         Add personnel lifecycle  Dead/retired     Invalid fixtures  PERS-01-T01,   Invariant     P0         SDD §21
                started              invariants               cannot occupy    fail exact        ENV-04-T06     tests                    
                                                              active           invariant checks.                                         
                                                              positions;                                                                 
                                                              conflicting                                                                
                                                              primary                                                                    
                                                              assignments                                                                
                                                              prohibited.                                                                
  -----------------------------------------------------------------------------------------------------------------------------------------------

## PERS-02 --- Formation hierarchy

**Story:** As military leadership, I can inspect a real hierarchy built
from persistent people and formations.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task     Description                Acceptance Criteria  Dependencies   Required Tests    Priority   Design
                                                                                                                                                        Ref
  ------------- --------- ---------- ---------------------- -------------------------- -------------------- -------------- ----------------- ---------- --------
  PERS-02-T01   Not yet   Backend    Create Formation       Support Squad, Platoon,    Formations persist   PERS-01-T01,   Integration       P0         SDD §5,
                started              entity/schema          Company, Battalion and     and validate allowed WORLD-02-T02                                §11
                                                            optional container type    parent-child                                                     
                                                            with                       relationships.                                                   
                                                            parent/location/leader.                                                                     

  PERS-02-T02   Not yet   Backend    Implement formation    Add/remove child           Cycles/self          PERS-02-T01    Unit + invariant  P0         SDD §21
                started              hierarchy service      formations and detect      containment                                                      
                                                            self/cycles/incompatible   impossible; moves                                                
                                                            hierarchy.                 update both                                                      
                                                                                       relationships                                                    
                                                                                       transactionally.                                                 

  PERS-02-T03   Not yet   Backend    Implement personnel    Assign people to           One active primary   PERS-02-T01    Unit +            P0         SDD §11
                started              assignment service     squad/roles and leaders to assignment enforced;                integration                  
                                                            command positions.         unavailable                                                      
                                                                                       personnel rejected.                                              

  PERS-02-T04   Not yet   Backend    Create formation       Compute descendant         Higher formation     PERS-02-T02,   Unit/read-model   P1         SDD §7,
                started              aggregation read model personnel counts,          summary derives from PERS-02-T03    tests                        §11
                                                            readiness inputs, leader,  children without                                                 
                                                            status, location, and      duplicate                                                        
                                                            inventory placeholders.    authoritative                                                    
                                                                                       roster.                                                          

  PERS-02-T05   Not yet   Frontend   Build Military         Render hierarchy and       E2E navigates        PERS-02-T04    E2E               P1         SDD §20
                started              formation tree/detail  selectable formation       Battalion → Company                                              
                                     shell                  detail.                    → Platoon →                                                      
                                                                                       Squad/person.                                                    

  PERS-02-T06   Not yet   QA         Create                 Build valid                Scenario loads in    PERS-02-T03,   Scenario          P0         SDD §21
                started              PeacefulSmallArmy      battalion-scale hierarchy  Military/Personnel   ENV-06-T02     regression                   
                                     scenario               with named persistent      screens and passes                                               
                                                            people.                    invariants.                                                      
  --------------------------------------------------------------------------------------------------------------------------------------------------------------

## PERS-03 --- Promotion and command appointments

**Story:** As military leadership, qualified people can progress and
fill command roles.

  -------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task      Description           Acceptance      Dependencies   Required Tests  Priority   Design Ref
                                                                                   Criteria                                                  
  ------------- --------- ---------- ----------------------- --------------------- --------------- -------------- --------------- ---------- ------------------
  PERS-03-T01   Not yet   Backend    Create                  Define MVP            Rules are       PERS-01-T01    Unit tests      P1         SDD TBD rank
                started              rank/qualification      enlisted/officer      centralized and                                           naming
                                     configuration           ranks and minimum     testable; no UI                                           
                                                             command-role          hard-coded rank                                           
                                                             compatibility in      ordering.                                                 
                                                             data.                                                                           

  PERS-03-T02   Not yet   Backend    Implement promote       Validate              Valid promotion PERS-03-T01    Unit +          P1         SDD §19
                started              person command          eligibility/vacancy   updates                        integration                
                                                             policy inputs and     rank/history;                                             
                                                             append promotion      invalid                                                   
                                                             event.                promotion                                                 
                                                                                   returns reason.                                           

  PERS-03-T03   Not yet   Backend    Implement appoint       Assign eligible       Old/new         PERS-03-T01,   Integration +   P1         GDD
                started              formation commander     officer/person to     appointment     PERS-02-T03    invariant                  commander/person
                                     command                 formation command     state and                                                 model
                                                             slot.                 history remain                                            
                                                                                   consistent.                                               

  PERS-03-T04   Not yet   Frontend   Add                     Expose minimal        E2E performs a  PERS-03-T02,   E2E             P2         SDD §20
                started              promotion/appointment   eligible actions on   valid           PERS-03-T03                               
                                     controls                person/formation      appointment and                                           
                                                             views.                sees updated                                              
                                                                                   hierarchy.                                                
  -------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-03 --- Training & Replacement Pipeline

Implement basic and officer training, standards, capacity, graduation,
failure, and assignment/replacement behavior.

## TRAIN-01 --- Training programs

**Story:** As military leadership, I can put recruits through timed
training with chosen standards.

  ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket         Status    Type       Kanban Card / Task         Description          Acceptance Criteria       Dependencies    Required      Priority   Design Ref
                                                                                                                                Tests                    
  -------------- --------- ---------- -------------------------- -------------------- ------------------------- --------------- ------------- ---------- -----------
  TRAIN-01-T01   Not yet   Backend    Create                     Represent capacity,  Capacity and enrollment   PERS-01-T01     Unit +        P1         GDD
                 started              TrainingFacility/Program   program type,        constraints validate.                     integration              Training;
                                      entities                   duration, standard                                                                      SDD §11
                                                                 and trainees.                                                                           

  TRAIN-01-T02   Not yet   Backend    Implement start training   Enroll eligible      Overcapacity/ineligible   TRAIN-01-T01    Command tests P1         SDD §19
                 started              command                    recruits while       enrollment rejected;                                               
                                                                 reserving facility   valid enrollment                                                   
                                                                 capacity.            persists.                                                          

  TRAIN-01-T03   Not yet   Backend    Implement daily training   Advance training in  Fixed seed reproduces     TRAIN-01-T02,   Simulation    P1         SDD §13
                 started              progression                AdvanceDay and       graduation results;       WORLD-03-T02    tests                    
                                                                 resolve              facility capacity frees                                            
                                                                 pass/fail/skill      on completion.                                                     
                                                                 gains                                                                                   
                                                                 deterministically.                                                                      

  TRAIN-01-T04   Not yet   Frontend   Build training management  Show facility        E2E starts training and   TRAIN-01-T03    E2E           P2         SDD §20
                 started              panel                      capacity, trainees,  advances to graduation.                                            
                                                                 days remaining,                                                                         
                                                                 standard and                                                                            
                                                                 outcomes.                                                                               

  TRAIN-01-T05   Not yet   QA         Add recruit-to-graduate    Fixture proves       Scenario batch runs are   TRAIN-01-T03    Scenario      P1         Worked
                 started              scenario                   recruit → train →    deterministic and                         regression               scenario
                                                                 graduate/fail        invariant-safe.                                                    
                                                                 lifecycle.                                                                              
  ------------------------------------------------------------------------------------------------------------------------------------------------------------------

## TRAIN-02 --- Replacement assignment

**Story:** As the military, trained personnel can fill real formation
vacancies without destroying cohesion/history.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket         Status    Type      Kanban Card / Task      Description         Acceptance Criteria   Dependencies   Required Tests  Priority   Design Ref
  -------------- --------- --------- ----------------------- ------------------- --------------------- -------------- --------------- ---------- ---------------
  TRAIN-02-T01   Not yet   Backend   Create                  Represent           Vacancies derive from PERS-02-T03,   Unit tests      P2         GDD Formation
                 started             vacancy/replacement     compatible open     formation             TRAIN-01-T03                              assignment
                                     pool model              positions and       composition; pool is                                            
                                                             unassigned trained  campaign/country                                                
                                                             replacements.       scoped.                                                         

  TRAIN-02-T02   Not yet   Backend   Implement replacement   Prioritize          Policy produces       TRAIN-02-T01   Unit + scenario P2         GDD replacement
                 started             assignment policy       understrength       explainable                                                     philosophy
                                                             formations using    deterministic choices                                           
                                                             operational         for fixed state/seed.                                           
                                                             priority,                                                                           
                                                             compatibility and                                                                   
                                                             geography without                                                                   
                                                             auto-rebalancing                                                                    
                                                             everything.                                                                         

  TRAIN-02-T03   Not yet   Backend   Implement consolidation Allow authorized    Transferred           TRAIN-02-T01   Integration +   P2         GDD
                 started             command                 understrength       personnel/equipment                  invariant                  consolidation
                                                             formation           remain accounted for;                                           
                                                             consolidation while dissolved formation                                             
                                                             retaining           becomes inactive, not                                           
                                                             historical          deleted.                                                        
                                                             formation records.                                                                  
  --------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-04 --- Equipment, Inventory & Resource Accounting

Implement item definitions, compatibility, local inventories,
condition-ready counts, and conservation invariants.

## INV-01 --- Item catalog and compatibility

**Story:** As the simulation, equipment and consumables must be typed
and compatible rather than generic points.

  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task       Description         Acceptance Criteria                Dependencies   Required Tests       Priority   Design Ref
  ------------ --------- --------- ------------------------ ------------------- ---------------------------------- -------------- -------------------- ---------- ---------------
  INV-01-T01   Not yet   Backend   Create                   Define Rifle,       Catalog is data-driven and stable  ENV-01-T03     Unit tests           P0         SDD §1,
               started             ItemType/ItemModel       RifleAmmo,          IDs are used in persistence.                                                      Equipment
                                   configuration            MachineGun, MGAmmo,                                                                                   
                                                            Truck, Fuel,                                                                                          
                                                            GeneralSupplies and                                                                                   
                                                            optional                                                                                              
                                                            armored/artillery                                                                                     
                                                            placeholders.                                                                                         

  INV-01-T02   Not yet   Backend   Implement compatibility  Model ammo→weapon   Compatible pairs pass;             INV-01-T01     Unit/property tests  P0         GDD equipment
               started             rules                    and fuel/resource   incompatible consumption/transfer                                                 compatibility
                                                            compatibility.      fails with typed reason.                                                          

  INV-01-T03   Not yet   Backend   Create Inventory         Support             Inventory round-trips;             INV-01-T01     Integration +        P0         SDD §5, §10
               started             entity/schema            owner/location,     negative/reserved-over-available                  invariant                       
                                                            item quantities,    state rejected.                                                                   
                                                            reserved quantities                                                                                   
                                                            and                                                                                                   
                                                            condition/status                                                                                      
                                                            fields as required.                                                                                   

  INV-01-T04   Not yet   Backend   Implement inventory      Atomically reserve, No transfer can duplicate/loss     INV-01-T03     Unit + integration   P0         SDD §10
               started             transfer primitives      release, debit and  material absent explicit                                                          
                                                            credit quantities   event/loss.                                                                       
                                                            with audit                                                                                            
                                                            references.                                                                                           

  INV-01-T05   Not yet   QA        Implement global         Reconcile selected  Known balanced world passes;       INV-01-T04,    Invariant/property   P0         SDD §21
               started             material conservation    item totals across  injected duplication/loss fails    ENV-04-T06     tests                           
                                   checker                  company stock,      with diagnostic.                                                                  
                                                            reservations,                                                                                         
                                                            shipments, depots                                                                                     
                                                            and units plus                                                                                        
                                                            explicit                                                                                              
                                                            production/loss.                                                                                      
  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## INV-02 --- Formation inventory/readiness

**Story:** As military leadership, I can see what a unit physically has
and whether it is usable.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type        Kanban Card / Task      Description                       Acceptance Criteria     Dependencies   Required      Priority   Design
                                                                                                                                      Tests                    Ref
  ------------ --------- ----------- ----------------------- --------------------------------- ----------------------- -------------- ------------- ---------- --------
  INV-02-T01   Not yet   Backend     Attach local inventory  Create explicit inventory         Queries identify        INV-01-T03,    Integration   P1         SDD §10
               started               to                      ownership for                     source/location/owner   PERS-02-T01                             
                                     formations/facilities   squads/formations/bases/depots.   and prevent multi-owner                                         
                                                                                               ambiguity.                                                      

  INV-02-T02   Not yet   Backend     Create ammo/fuel        Compute percentages/shortages     Readiness is derived    INV-02-T01,    Unit tests    P1         SDD §7
               started               readiness derived       from compatible assigned          and rebuildable; no     INV-01-T02                              
                                     summaries               equipment and local inventory.    stale authoritative                                             
                                                                                               percentage.                                                     

  INV-02-T03   Not yet   Frontend    Render formation        Show quantities and shortages in  E2E sees inventory      INV-02-T02     E2E           P2         SDD §20
               started               inventory/readiness     Military detail.                  changes after                                                   
                                                                                               transfer/resupply.                                              
  ---------------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-05 --- Defense Industry, Procurement & Commercial Shipping

Implement persistent region-based suppliers, product lines, funds,
immediate fulfillment, FIFO Work Orders, partial shipment, production,
and safe delivery.

## PROC-01 --- Supplier catalog

**Story:** As military leadership, I can inspect suppliers and products
before spending procurement funds.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task    Description                   Acceptance Criteria    Dependencies   Required      Priority   Design
                                                                                                                               Tests                    Ref
  ------------- --------- ---------- --------------------- ----------------------------- ---------------------- -------------- ------------- ---------- --------
  PROC-01-T01   Not yet   Backend    Create Company        Persist company ID, name, HQ  Company persists; HQ   WORLD-02-T02   Integration   P0         SDD §5,
                started              entity/schema         region, operational status    references valid                                               §9
                                                           and future-extension          region; no future                                              
                                                           metadata.                     finance simulation                                             
                                                                                         required.                                                      

  PROC-01-T02   Not yet   Backend    Create ProductLine    Persist company, item, fixed  Stock/max/rate         PROC-01-T01,   Unit +        P0         SDD §5,
                started              entity/schema         price, on-hand, max stock,    constraints validate   INV-01-T01     integration              §9
                                                           production                    and are                                                        
                                                           quantity/interval/progress.   company-specific.                                              

  PROC-01-T03   Not yet   Backend    Implement supplier    Query available               Player only sees       PROC-01-T02    Read-model    P1         SDD §19
                started              catalog read model    companies/products, prices,   campaign-appropriate                  tests                    
                                                           inventory and approximate     suppliers; data                                                
                                                           production metadata.          matches authoritative                                          
                                                                                         state.                                                         

  PROC-01-T04   Not yet   Frontend   Build supplier        List suppliers and their      E2E can navigate       PROC-01-T03    E2E           P1         SDD §20
                started              catalog/detail UI     products with price/stock/HQ. supplier → product and                                         
                                                                                         initiate purchase                                              
                                                                                         flow.                                                          
  --------------------------------------------------------------------------------------------------------------------------------------------------------------

## PROC-02 --- Procurement funds and immediate purchase

**Story:** As military leadership, I can spend limited procurement funds
on stock that exists now.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task      Description                  Acceptance Criteria              Dependencies    Required      Priority   Design
                                                                                                                                           Tests                    Ref
  ------------- --------- ---------- ----------------------- ---------------------------- -------------------------------- --------------- ------------- ---------- --------
  PROC-02-T01   Not yet   Backend    Implement military      Provide country-level        Funds never go negative; every   WORLD-02-T01    Unit +        P0         SDD §9
                started              procurement funds       available procurement funds  debit has causal reference.                      integration              
                                     ledger                  with explicit debit/credit                                                                             
                                                             transactions.                                                                                          

  PROC-02-T02   Not yet   Backend    Implement destination   Validate commercial delivery Frontline/contested/ineligible   WORLD-02-T02,   Unit +        P0         SDD §9,
                started              eligibility validator   only to eligible safe        destinations rejected; safe      INV-02-T01      scenario                 §10
                                                             military facilities.         depot accepted.                                                           

  PROC-02-T03   Not yet   Backend    Implement               Validate                     Purchase cannot partially        PROC-02-T01,    Command +     P0         SDD §9
                started              PlacePurchaseOrder      funds/product/destination,   commit; stock/funds/shipment     PROC-02-T02,    SQLite                   
                                     command                 allocate available stock,    reconcile.                       PROC-01-T02     rollback                 
                                                             debit funds, and create                                                                                
                                                             immediate shipment                                                                                     
                                                             atomically.                                                                                            

  PROC-02-T04   Not yet   Frontend   Build purchase flow     Allow quantity/destination   E2E purchase reflects funds and  PROC-02-T03     E2E           P1         SDD §20
                started                                      selection and show           stock changes.                                                            
                                                             immediate/backordered split                                                                            
                                                             before confirmation.                                                                                   
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## PROC-03 --- FIFO Work Orders

**Story:** As military leadership, shortages become transparent
persistent Work Orders rather than disappearing demand.

  -------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type        Kanban Card / Task      Description       Acceptance Criteria    Dependencies   Required Tests  Priority   Design
                                                                                                                                                 Ref
  ------------- --------- ----------- ----------------------- ----------------- ---------------------- -------------- --------------- ---------- --------
  PROC-03-T01   Not yet   Backend     Create WorkOrder        Persist original, Original quantity      PROC-02-T03    Unit +          P0         SDD §5,
                started               schema/domain model     remaining, ready, immutable; quantity                   integration                §8, §9
                                                              shipped, queue    relationships                                                    
                                                              sequence,         validate.                                                        
                                                              customer, product                                                                  
                                                              line, destination                                                                  
                                                              and status.                                                                        

  PROC-03-T02   Not yet   Backend     Implement FIFO queue    Allocate          Multiple orders fill   PROC-03-T01    Unit/property   P0         SDD §9
                started               allocator               completed         strictly by queue                     tests                      
                                                              production to     sequence under fixed                                             
                                                              oldest eligible   state.                                                           
                                                              outstanding                                                                        
                                                              WorkOrder before                                                                   
                                                              general stock.                                                                     

  PROC-03-T03   Not yet   Backend     Integrate purchase      Unfilled purchase 750/1000 purchase      PROC-03-T01,   Integration     P0         SDD §9
                started               shortage with WorkOrder quantity creates  creates 750 shipment + PROC-02-T03                               
                                      creation                one queue entry   250 WorkOrder without                                            
                                                              preserving        duplication.                                                     
                                                              request context.                                                                   

  PROC-03-T04   Not yet   Frontend    Build WorkOrder queue   Show requested,   UI accurately updates  PROC-03-T03    Read-model +    P1         SDD §20
                started               view                    remaining, ready, after production and                  E2E                        
                                                              shipped, queue    shipment.                                                        
                                                              position/status                                                                    
                                                              and destination.                                                                   

  PROC-03-T05   Not yet   QA          Create CompanyBacklog   Supplier has 750  Scenario loads to      PROC-03-T03,   Scenario        P0         SDD §21
                started               scenario                rifles; player    exact expected         ENV-06-T02     regression                 
                                                              requests 1,000;   stock/shipment/order                                             
                                                              remaining 250     state.                                                           
                                                              queues.                                                                            
  -------------------------------------------------------------------------------------------------------------------------------------------------------

## PROC-04 --- Continuous company production

**Story:** As the world advances, supplier production continuously fills
demand then replenishes stock.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type      Kanban Card / Task     Description             Acceptance Criteria     Dependencies   Required Tests  Priority   Design Ref
  ------------- --------- --------- ---------------------- ----------------------- ----------------------- -------------- --------------- ---------- -----------
  PROC-04-T01   Not yet   Backend   Implement ProductLine  Accumulate/complete     Fixed seed/state yields PROC-01-T02,   Unit +          P0         SDD §9, TBD
                started             production clock       production              same production;        WORLD-03-T02   simulation                 interval
                                                           deterministically       max-stock halt                                                    semantics
                                                           according to configured respected.                                                        
                                                           interval semantics.                                                                       

  PROC-04-T02   Not yet   Backend   Prioritize WorkOrders  Route each completed    Queue always wins over  PROC-04-T01,   Unit/property   P0         SDD §9
                started             over shelf inventory   production batch to     stock replenishment.    PROC-03-T02    tests                      
                                                           oldest outstanding                                                                        
                                                           WorkOrder; replenish                                                                      
                                                           on-hand only with no                                                                      
                                                           demand.                                                                                   

  PROC-04-T03   Not yet   Backend   Integrate production   Run production at the   Day trace shows         PROC-04-T02,   Simulation      P0         SDD §13
                started             into AdvanceDay phase  documented              production before       WORLD-03-T02   integration                
                                                           deterministic phase and downstream reporting;                                             
                                                           emit                    rollback is safe.                                                 
                                                           production/allocation                                                                     
                                                           events.                                                                                   

  PROC-04-T04   Not yet   QA        Add production         Cover empty queue/max   All scenarios pass      PROC-04-T03    Scenario        P1         SDD §21
                started             saturation scenarios   stock, queued demand,   quantity/conservation                  regression                 
                                                           multiple FIFO orders,   invariants.                                                       
                                                           and resumed stock                                                                         
                                                           replenishment.                                                                            
  --------------------------------------------------------------------------------------------------------------------------------------------------------------

## PROC-05 --- Partial Work Order shipment

**Story:** As military leadership, I can ship ready goods before an
order is fully produced without losing queue priority.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task                Description         Acceptance      Dependencies   Required Tests Priority   Design
                                                                                           Criteria                                                 Ref
  ------------- --------- ---------- --------------------------------- ------------------- --------------- -------------- -------------- ---------- --------
  PROC-05-T01   Not yet   Backend    Implement                         Create shipment     200 of 250 can  PROC-03-T02    Unit +         P0         SDD §8,
                started              RequestPartialWorkOrderShipment   from ready reserved ship; order                    integration               §9
                                     command                           quantity, decrement remains same                                             
                                                                       ready/remaining,    queue position                                           
                                                                       increment shipped,  with 50                                                  
                                                                       preserve            remaining.                                               
                                                                       ID/queue/original                                                            
                                                                       quantity.                                                                    

  PROC-05-T02   Not yet   Frontend   Add partial shipment action to    Expose              E2E ships       PROC-05-T01    E2E            P1         SDD §20
                started              WorkOrder UI                      available-ready     partial                                                  
                                                                       quantity and        quantity and UI                                          
                                                                       destination         shows 0 ready /                                          
                                                                       validation.         50 remaining.                                            

  PROC-05-T03   Not yet   QA         Create PartialWorkOrderShipment   Encode canonical    Repeated day    PROC-05-T01    Scenario       P0         SDD §21
                started              regression scenario               250 → 200 shipped → advancement                    regression +              
                                                                       50 remaining case.  never requeues                 invariant                 
                                                                                           or                                                       
                                                                                           double-counts                                            
                                                                                           shipped goods.                                           
  ----------------------------------------------------------------------------------------------------------------------------------------------------------

## PROC-06 --- Commercial shipments

**Story:** As military leadership, purchased goods physically take time
to arrive at a safe facility.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type      Kanban Card / Task          Description           Acceptance Criteria      Dependencies   Required      Priority   Design Ref
                                                                                                                              Tests                    
  ------------- --------- --------- --------------------------- --------------------- ------------------------ -------------- ------------- ---------- -----------
  PROC-06-T01   Not yet   Backend   Create Shipment             Persist               Cargo references         INV-01-T04     Integration   P0         SDD §5, §8,
                started             entity/schema               commercial/military   reserved/debited                                                 §10
                                                                type, source,         material exactly once.                                           
                                                                destination, cargo,                                                                    
                                                                departure,                                                                             
                                                                ETA/progress and                                                                       
                                                                status.                                                                                

  PROC-06-T02   Not yet   Backend   Implement commercial        Convert allocated     Source stock/reservation PROC-06-T01,   Integration   P0         SDD §9
                started             dispatch                    stock/ready WorkOrder and shipment cargo       PROC-02-T02                             
                                                                quantity into an      reconcile atomically.                                            
                                                                in-transit commercial                                                                  
                                                                shipment.                                                                              

  PROC-06-T03   Not yet   Backend   Advance commercial          Progress ETA and      Delivered cargo credits  PROC-06-T02,   Simulation    P0         SDD §13
                started             shipments daily             deliver cargo into    exact amount; shipment   WORLD-03-T02   tests                    
                                                                destination inventory becomes terminal; no                                             
                                                                when eligible.        repeat delivery.                                                 

  PROC-06-T04   Not yet   Backend   Handle supplier HQ safety   Define MVP behavior   Scenario behavior is     PROC-06-T02,   Scenario +    P1         SDD TBD HQ
                started             state                       when HQ becomes       deterministic and        WORLD-02-T02   unit                     contested
                                                                contested/unsafe:     documented; no silent                                            
                                                                block new dispatch    disappearance.                                                   
                                                                and expose status;                                                                     
                                                                preserve in-progress                                                                   
                                                                shipment policy                                                                        
                                                                explicitly.                                                                            

  PROC-06-T05   Not yet   QA        Create SupplierHQContested  Fixture validates     Scenario exposes         PROC-06-T04    Scenario      P1         SDD §21
                started             scenario                    blocked/new shipment  expected                                regression               
                                                                behavior when HQ      catalog/order/shipment                                           
                                                                safety changes.       state and passes                                                 
                                                                                      invariants.                                                      
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-06 --- Military Logistics & Resupply

Implement depots, military shipments, throughput/travel time, local
mission-critical supply, explicit Resupply Orders, and deterministic
consequences when deployed formations can no longer sustain their
assigned mission.

## LOG-01 --- Military transfer network

**Story:** As military leadership, material can move from safe depots
toward formations through military logistics.

  -----------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task         Description          Acceptance Criteria     Dependencies    Required      Priority   Design
                                                                                                                            Tests                    Ref
  ------------ --------- ---------- -------------------------- -------------------- ----------------------- --------------- ------------- ---------- --------
  LOG-01-T01   Not yet   Backend    Create logistics           Use                  Reachable/unreachable   WORLD-02-T04,   Unit tests    P1         SDD §10
               started              node/route read model      facilities/sector    outcomes are            INV-02-T01                               
                                                               connections to       deterministic and                                                
                                                               derive valid         explainable.                                                     
                                                               source→destination                                                                    
                                                               military paths for                                                                    
                                                               MVP.                                                                                  

  LOG-01-T02   Not yet   Backend    Implement military         Transfer inventory   Source cannot overship; PROC-06-T01,    Integration   P1         SDD §10
               started              shipment command           into a military      invalid route rejected; LOG-01-T01                               
                                                               shipment with        cargo conserved.                                                 
                                                               source, destination,                                                                  
                                                               quantity, travel                                                                      
                                                               time and throughput                                                                   
                                                               validation.                                                                           

  LOG-01-T03   Not yet   Backend    Advance military shipments Progress delivery    No repeated delivery;   LOG-01-T02,     Simulation    P1         SDD §13
               started              daily                      and credit           disconnected/delayed    WORLD-03-T02    tests                    
                                                               unit/facility        state follows MVP                                                
                                                               inventory.           policy.                                                          

  LOG-01-T04   Not yet   Frontend   Build Logistics shipment   Show                 E2E traces an item from LOG-01-T03      E2E           P2         SDD §20
               started              view                       inbound/outbound     depot to formation.                                              
                                                               shipments, ETA,                                                                       
                                                               source, destination                                                                   
                                                               and cargo.                                                                            
  -----------------------------------------------------------------------------------------------------------------------------------------------------------

## LOG-02 --- Resupply Orders

**Story:** As military leadership, resupply is an explicit operational
action using actual supplies.

  -----------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type        Kanban Card / Task      Description         Acceptance Criteria          Dependencies   Required Tests  Priority   Design Ref
  ------------ --------- ----------- ----------------------- ------------------- ---------------------------- -------------- --------------- ---------- -----------
  LOG-02-T01   Not yet   Backend     Add Resupply Order      Define target       Order validates compatible   OPS-01-T04     Unit tests      P1         GDD
               started               action/parameters       formation, desired  target/resources and uses                                              Resupply is
                                                             item                standard Order state                                                   an Order
                                                             quantities/source   machine.                                                               
                                                             preference and                                                                             
                                                             status semantics.                                                                          

  LOG-02-T02   Not yet   Backend     Implement auto-source   Choose eligible     Choice is                    LOG-01-T01     Unit/scenario   P2         GDD
               started               selection               source by           deterministic/explainable;                                             Logistics
                                                             availability,       impossible resupply reports                                            
                                                             compatibility,      deficit.                                                               
                                                             route and simple                                                                           
                                                             reserve rules.                                                                             

  LOG-02-T03   Not yet   Backend     Integrate resupply      Active Resupply     Order does not complete      LOG-02-T01,    System          P1         SDD §13
               started               execution with military Order               before required goods        LOG-02-T02,    integration                
                                     shipments               creates/awaits      arrive.                      LOG-01-T03                                
                                                             military shipment                                                                          
                                                             and completes on                                                                           
                                                             delivery criteria.                                                                         

  LOG-02-T04   Not yet   QA          Create                  Formation begins    Scenario proves shortage →   LOG-02-T03     Scenario        P1         SDD §21
               started               AmmoShortage/Resupply   low ammo with       order → shipment → local                    regression                 
                                     scenario                reachable depot and inventory recovery.                                                    
                                                             active operation.                                                                          
  -----------------------------------------------------------------------------------------------------------------------------------------------------------------

## LOG-03 --- Disconnected supply

**Story:** As the simulation, a formation without a route must consume
local cargo and become constrained.

  ---------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task    Description           Acceptance      Dependencies   Required     Priority   Design
                                                                               Criteria                       Tests                   Ref
  ------------ --------- --------- --------------------- --------------------- --------------- -------------- ------------ ---------- ---------
  LOG-03-T01   Not yet   Backend   Implement daily       Consume configured    Consumption     INV-02-T01,    Unit +       P1         SDD §10
               started             supply consumption    ammo/fuel/general     never exceeds   WORLD-03-T02   simulation              
                                   hooks                 supplies from local   available and                                          
                                                         inventory for         produces                                               
                                                         applicable actions.   shortage                                               
                                                                               state/events.                                          

  LOG-03-T02   Not yet   Backend   Implement route-loss  When no valid route   Disconnected    LOG-01-T01,    Scenario     P2         GDD
               started             shortage behavior     exists, prevent       unit does not   LOG-03-T01     tests                   pockets
                                                         normal resupply and   magically                                              
                                                         expose                receive supply.                                        
                                                         local-days/shortage                                                          
                                                         state.                                                                       

  LOG-03-T03   Not yet   QA        Create                Battalion has finite  Repeated days   LOG-03-T02     Scenario +   P2         SDD §21
               started             EncircledBattalion    local supplies and    visibly drain                  soak                    
                                   scenario              severed route.        inventory and                                          
                                                                               invariant                                              
                                                                               checks remain                                          
                                                                               clean.                                                 
  ---------------------------------------------------------------------------------------------------------------------------------------------

## LOG-04 --- Mission-critical local supply state and consequences

**Story:** As military leadership, deployed formations carry a finite
local supply state, and shortages change what they can realistically
continue doing instead of acting as a cosmetic readiness penalty.

**MVP boundary:** Do not model a dedicated truck permanently following
every formation, individual crates, magazines, gallons, or convoy
pathfinding. Local supply is represented through formation
inventory/readiness plus military logistics capacity, route availability
and delivery time.

  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task               Description                    Acceptance Criteria      Dependencies   Required Tests           Priority   Design Ref
  ------------ --------- --------- -------------------------------- ------------------------------ ------------------------ -------------- ------------------------ ---------- ------------------
  LOG-04-T01   Not yet   Backend   Define mission-critical supply   Define MVP categories such as  Thresholds are           INV-02-T02,    Unit/property            P0         GDD Local Supply
               started             categories and thresholds        small-arms ammo, heavy/weapon  data-driven; state is    LOG-03-T01                                         
                                                                    ammo, fuel, general            derived from actual                                                         
                                                                    sustainment and medical supply compatible local                                                            
                                                                    with configurable              inventory rather than a                                                     
                                                                    Normal/Low/Critical/Depleted   separately mutable                                                          
                                                                    thresholds.                    percentage.                                                                 

  LOG-04-T02   Not yet   Backend   Derive supply-constrained        Translate                      Example: depleted        LOG-04-T01,    Unit/property            P0         GDD
               started             capability state                 Low/Critical/Depleted supply   compatible ammo prevents INV-01-T02                                         Mission-Critical
                                                                    into explicit capability       normal offensive fire;                                                      Supply
                                                                    restrictions and penalties     depleted fuel disables                                                      
                                                                    rather than one generic        fuel-dependent                                                              
                                                                    strength modifier.             equipment; medical                                                          
                                                                                                   shortage affects                                                            
                                                                                                   casualty                                                                    
                                                                                                   treatment/recovery                                                          
                                                                                                   policy.                                                                     

  LOG-04-T03   Not yet   Backend   Integrate supply state with      Evaluate whether an Order can  A formation cannot       LOG-04-T02,    Simulation/integration   P0         GDD Orders +
               started             Order eligibility/execution      start/continue under current   continue an impossible   OPS-01-T02                                         Logistics
                                                                    mission-critical supply and    offensive mission merely                                                    
                                                                    expose                         because an Order remains                                                    
                                                                    Blocked/Stalled/emergency      Active; non-dependent                                                       
                                                                    conditions with reasons.       actions remain available                                                    
                                                                                                   where valid.                                                                

  LOG-04-T04   Not yet   Backend   Generate shortage-driven         Material Low/Critical states   Need identifies          LOG-04-T03,    Integration/scenario     P1         GDD Commander
               started             resupply need                    create explainable commander   item/quantity/context;   LOG-02-T01,                                        Requests
                                                                    need/recommendation and can    impossible resupply      CMD-01-T03                                         
                                                                    lead to a standard Resupply    remains unresolved and                                                      
                                                                    Order without silently         visible.                                                                    
                                                                    spawning supplies.                                                                                         

  LOG-04-T05   Not yet   QA        Create                           Exercise a deployed formation  Scenario proves          LOG-04-T04     Scenario regression      P0         MVP Logistics
               started             MissionCriticalSupplyDepletion   through Normal → Low →         capability changes,                                                         Proof
                                   scenario                         Critical → Depleted ammo/fuel  order stall/emergency                                                       
                                                                    states while assigned to an    behavior, reporting and                                                     
                                                                    operation.                     eventual recovery after                                                     
                                                                                                   valid resupply.                                                             
  -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-07 --- Government, Leaders & Directives

Implement narrow government authority, leader tendencies, measurable
Directives and causal issue/completion state.

## GOV-01 --- Government and leader

**Story:** As the campaign, a government/leader exists separately from
military command.

  ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task       Description                           Acceptance        Dependencies   Required      Priority   Design Ref
                                                                                                  Criteria                         Tests                    
  ------------ --------- --------- ------------------------ ------------------------------------- ----------------- -------------- ------------- ---------- --------------------
  GOV-01-T01   Not yet   Backend   Create Government and    Persist leader tendencies and country Leader data is    WORLD-02-T01   Integration   P1         GDD
               started             Leader entities          government link.                      campaign-scoped                                           Government/Leaders
                                                                                                  and available to                                          
                                                                                                  Directive/peace                                           
                                                                                                  logic.                                                    

  GOV-01-T02   Not yet   Backend   Create leader tendency   Represent MVP                         Tendencies are    GOV-01-T01     Unit tests    P2         GDD leader
               started             configuration            aggressive/cautious/proud/pragmatic   data-driven,                                              personality
                                                            etc. as numeric tendencies used by    bounded and                                               
                                                            decision scoring.                     inspectable.                                              
  ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## GOV-02 --- Strategic Directives

**Story:** As military leadership, I receive a measurable strategic
objective rather than tactical micromanagement.

  --------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task       Description        Acceptance Criteria   Dependencies   Required      Priority   Design Ref
                                                                                                                     Tests                    
  ------------ --------- ---------- ------------------------ ------------------ --------------------- -------------- ------------- ---------- ------------
  GOV-02-T01   Not yet   Backend    Create Directive         Persist objective  Directive condition   GOV-01-T01,    Integration   P0         SDD §5
               started              entity/schema            type/parameters,   is machine-evaluable  WORLD-02-T03                            
                                                             causal reason,     and                                                           
                                                             urgency, status,   history-preserving.                                           
                                                             issued/completed                                                                 
                                                             day.                                                                             

  GOV-02-T02   Not yet   Backend    Implement directive      Implement MVP      Evaluation is         GOV-02-T01     Unit tests    P0         GDD
               started              objective evaluators     evaluators such as pure/deterministic                                            Directives
                                                             establish control  and returns unmet                                             
                                                             / reduce organized conditions.                                                   
                                                             enemy presence in                                                                
                                                             target                                                                           
                                                             sector/region.                                                                   

  GOV-02-T03   Not yet   Backend    Implement issue          Government creates Duplicate active      GOV-02-T01     Command tests P1         SDD §19
               started              directive                at most one active issue blocked; issue                                          
                                    command/service          MVP Directive with event/report created.                                         
                                                             causal reason.                                                                   

  GOV-02-T04   Not yet   Backend    Evaluate Directive       Re-evaluate after  Completion occurs in  GOV-02-T02,    Simulation    P0         SDD §13
               started              completion in AdvanceDay control/world      documented phase and  WORLD-03-T02   test                     
                                                             consequences and   emits event/report.                                           
                                                             mark completed                                                                   
                                                             only when                                                                        
                                                             objective                                                                        
                                                             predicate is true.                                                               

  GOV-02-T05   Not yet   Frontend   Build Directive summary  Show active        Player can inspect    GOV-02-T03     E2E           P1         GDD player
               started              UI                       objective, reason, objective from                                                role
                                                             urgency and        Inbox/Operations                                              
                                                             measurable         shell.                                                        
                                                             completion                                                                       
                                                             criteria.                                                                        
  --------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-08 --- Orders, Routes, Projects & Operations

Implement the simplified operational command model: military units
receive small verb-based Orders, movement may use player- or
commander-selected routes, and Operations act as persistent
problem-solving workspaces containing phases, assigned forces/support
and adaptive Orders rather than rigid scripts.

## OPS-01 --- Simplified operational Order domain

**Story:** As military leadership, I can tell a formation where to go
and what to do without programming tactical execution.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task       Description                                                       Acceptance Criteria                       Dependencies   Required Tests       Priority   Design Ref
  ------------ --------- --------- ------------------------ ----------------------------------------------------------------- ----------------------------------------- -------------- -------------------- ---------- -------------
  OPS-01-T01   Not yet   Backend   Define operational Order Persist actor unit/formation, action, destination/target,         Model supports                            WORLD grid     Unit + repository    P0         GDD §11; SDD
               started             model                    optional route, optional operation/phase linkage, engagement      Move/Recon/Attack/Hold/Withdraw/Support   model          integration                     §12
                                                            policy/parameters, priority/origin, status and timestamps.        without bespoke flank/encircle verbs and                                                 
                                                                                                                              can identify the operation/phase it                                                      
                                                                                                                              serves.                                                                                  

  OPS-01-T02   Not yet   Backend   Implement Order state    Support                                                           Invalid transitions fail without partial  OPS-01-T01     Unit/property        P0         SDD §8, §12
               started             transitions              Planned/Ready/Blocked/Active/Stalled/Completed/Failed/Cancelled   mutation.                                                                                
                                                            with explicit valid transitions; represent Emergency as an                                                                                                 
                                                            origin/authority flag per SDD section 8.                                                                                                                   

  OPS-01-T03   Not yet   Backend   Implement Order commands Create/modify/commit/cancel permitted Orders through application  UI/AI use same commands; active           OPS-01-T02     Integration          P0         SDD
               started                                      layer.                                                            incompatible duplicate Orders rejected.                                                  application
                                                                                                                                                                                                                       commands

  OPS-01-T04   Not yet   QA        Add Order invariants     Validate actor/target existence, route validity, status           Corrupt/incompatible Orders fail          OPS-01-T03     Property/invariant   P0         SDD
               started                                      consistency and resource availability.                            invariant gate.                                                                          invariants
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## OPS-02 --- Route planning and delegation

**Story:** As military leadership, I can specify a route or delegate
route selection to the responsible commander.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task  Description        Acceptance Criteria    Dependencies   Required Tests         Priority   Design
                                                                                                                                                   Ref
  ------------ --------- ---------- ------------------- ------------------ ---------------------- -------------- ---------------------- ---------- --------
  OPS-02-T01   Not yet   Backend    Persist ordered     Store ordered      Route survives         OPS-01-T01,    Integration/property   P0         GDD §11
               started              cell routes         valid neighboring  save/load and cannot   GRID-01                                          
                                                        cell IDs for       contain                                                                 
                                                        movement-related   invalid/disconnected                                                    
                                                        Orders.            steps.                                                                  

  OPS-02-T02   Not yet   Backend    Implement           Produce valid      Same                   OPS-02-T01,    Unit + architecture    P0         SDD §12
               started              deterministic       weighted path      seed/state/knowledge   KNOW-01                                          
                                    commander route     using terrain and  yields same route;                                                      
                                    proposal            commander-known    hidden enemy truth                                                      
                                                        enemy risk only.   cannot affect it.                                                       

  OPS-02-T03   Not yet   Backend    Allow player route  Replace proposed   Player route becomes   OPS-02-T02     Integration            P0         GDD
               started              override            route before       authoritative Order                                                     Routes
                                                        commitment while   route after                                                             
                                                        preserving         validation.                                                             
                                                        audit/history                                                                              
                                                        metadata.                                                                                  

  OPS-02-T04   Not yet   Frontend   Build route         Show proposed path Player can issue       OPS-02-T03,    Component/E2E          P0         GDD §11
               started              preview/editor      on operational     destination-only       MAP                                              
                                                        grid and allow     Order, accept          operational                                      
                                                        accept or          proposal, or edit      grid                                             
                                                        cell-by-cell       route.                                                                  
                                                        modification.                                                                              
  ---------------------------------------------------------------------------------------------------------------------------------------------------------

## OPS-03 --- Operation workspace

**Story:** As military leadership, an Operation gives me the current
situation, objective, forces, Orders, reports and history needed to
decide what to do next.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task      Description                                           Acceptance      Dependencies   Required Tests     Priority   Design Ref
                                                                                                                  Criteria                                                     
  ------------ --------- ---------- ----------------------- ----------------------------------------------------- --------------- -------------- ------------------ ---------- -----------
  OPS-03-T01   Not yet   Backend    Define Operation        Persist objective, commander, assigned                Operation does  GOV-02, OPS-01 Unit/integration   P0         GDD §11
               started              aggregate               forces/resources, current/planned Orders, status and  not                                                          
                                                            history references.                                   autonomously                                                 
                                                                                                                  invent                                                       
                                                                                                                  strategic                                                    
                                                                                                                  objectives.                                                  

  OPS-03-T02   Not yet   Backend    Keep dependencies       Support simple optional Order dependency/condition    MVP Orders can  OPS-03-T01     Unit               P1         GDD §11
               started              lightweight             without requiring a workflow language.                execute                                                      
                                                                                                                  independently                                                
                                                                                                                  or wait on                                                   
                                                                                                                  explicit simple                                              
                                                                                                                  prerequisite.                                                

  OPS-03-T03   Not yet   Backend    Derive meaningful       Generate operation attention state from material      Minor routine   OPS-03-T01,    Scenario tests     P0         GDD
               started              Decision Points         Order/recon/contact/casualty/route/supply/commander   events do not   event system                                 Decision
                                                            events.                                               automatically                                                Points
                                                                                                                  interrupt;                                                   
                                                                                                                  material events                                              
                                                                                                                  identify                                                     
                                                                                                                  affected                                                     
                                                                                                                  context.                                                     

  OPS-03-T04   Not yet   Frontend   Build Operation         Present objective, sector grid, assigned forces,      Player can      OPS-03-T03,    E2E                P0         GDD
               started              workspace               current Orders/routes, latest reports/decision point  answer "what do MAP grid                                     Interface
                                                            and history.                                          you want to do                                               
                                                                                                                  now?" from one                                               
                                                                                                                  coherent                                                     
                                                                                                                  workspace.                                                   

  OPS-03-T05   Not yet   QA         Create Operation        Recon materially changes known situation; player      History         OPS-03-T04     Scenario/E2E       P0         MVP
               started              revision scenario       modifies route/next Order and continues.              preserves                                                    vertical
                                                                                                                  original                                                     slice
                                                                                                                  intent,                                                      
                                                                                                                  discovery and                                                
                                                                                                                  revised Order.                                               
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## OPS-04 --- Operation phases, assignments and supporting Orders

**Story:** As military leadership, one Operation can coordinate multiple
units doing different jobs at the same time, including supporting
actions that enable the main effort.

**MVP boundary:** Phases are a lightweight planning/organization layer,
not a workflow scripting language. A phase groups intent and Orders;
Orders remain the executable unit. Supporting Orders may run alongside
the primary phase.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task        Description            Acceptance Criteria   Dependencies    Required Tests     Priority   Design Ref
  ------------ --------- ---------- ------------------------- ---------------------- --------------------- --------------- ------------------ ---------- ---------------
  OPS-04-T01   Not yet   Backend    Add lightweight Operation Persist ordered        Operation can express OPS-03-T01,     Unit/integration   P0         GDD Operation
               started              phase model               operation phases with  Recon → Assault →     OPS-03-T02                                    Plan
                                                              name/intent/status and Secure without                                                      
                                                              optional simple        requiring a general                                                 
                                                              start/completion       workflow engine;                                                    
                                                              conditions.            phase history                                                       
                                                                                     survives revision.                                                  

  OPS-04-T02   Not yet   Backend    Link Orders to operation  Allow multiple Orders  A phase can contain   OPS-04-T01,     Unit/property      P0         GDD
               started              phases                    to belong to a phase   concurrent Orders;    OPS-01-T02                                    Orders/Phases
                                                              while retaining        one stalled Order                                                   
                                                              independent Order      does not corrupt                                                    
                                                              lifecycle/state.       unrelated Orders;                                                   
                                                                                     phase completion is                                                 
                                                                                     derived from                                                        
                                                                                     configured criteria.                                                

  OPS-04-T03   Not yet   Backend    Support heterogeneous     Allow an Operation to  Operation can         OPS-03-T01      Unit/integration   P0         GDD Combined
               started              operation assignments     track assigned         distinguish primary                                                 Operations
                                                              maneuver formations    maneuver forces from                                                
                                                              plus supporting        support assignments                                                 
                                                              military               and preserve                                                        
                                                              assets/capabilities    assignment history.                                                 
                                                              without forcing all                                                                        
                                                              assets into the ground                                                                     
                                                              formation hierarchy.                                                                       

  OPS-04-T04   Not yet   Backend    Implement supporting      Assigned support       Support is            OPS-04-T03,     Unit/scenario      P0         GDD Operational
               started              Order availability        assets/capabilities    unavailable when no   COMBAT-05-T01                                 Support
                                                              expose eligible        eligible asset is                                                   
                                                              support actions to     assigned; assignment                                                
                                                              that Operation         alone does not bypass                                               
                                                              according to           readiness/occupancy                                                 
                                                              readiness,             restrictions.                                                       
                                                              range/location and                                                                         
                                                              current Order.                                                                             

  OPS-04-T05   Not yet   Frontend   Show phases, primary      Operation workspace    Player can see that   OPS-04-T04,     Component/E2E      P1         GDD Operation
               started              Orders and supporting     displays phase         Company A is          OPS-03-T04                                    Workspace
                                    Orders                    sequence, active       assaulting while                                                    
                                                              phase, unit            another unit/asset is                                               
                                                              assignments, primary   reconning, holding or                                               
                                                              Orders and concurrent  supporting the same                                                 
                                                              support Orders.        Operation.                                                          

  OPS-04-T06   Not yet   QA         Create                    Build a multi-phase    Scenario preserves    OPS-04-T05,     Scenario/E2E       P0         MVP Operations
               started              CombinedOperationPhases   operation with recon,  phase/order history   CMD-02-T02                                    Proof
                                    scenario                  assault and support    and demonstrates                                                    
                                                              assignments, then      concurrent support                                                  
                                                              trigger a material     without tactical                                                    
                                                              interruption and       scripting.                                                          
                                                              continue the plan.                                                                         
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------

## OPS-05 --- Projects

**Story:** As military leadership, I can run longer
construction/repair/fortification work without overloading the
operational Order vocabulary.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task    Description                Acceptance         Dependencies      Required Tests     Priority   Design Ref
                                                                                    Criteria                                                           
  ------------ --------- --------- --------------------- -------------------------- ------------------ ----------------- ------------------ ---------- ----------
  OPS-05-T01   Not yet   Backend   Preserve Project      Implement minimal          Project progresses Inventory/world   Unit/integration   P1         GDD
               started             domain                Construct/Repair/Fortify   separately from                                                    Projects
                                                         project state with         maneuver Orders                                                    
                                                         time/resources/location.   and                                                                
                                                                                    produces/repairs                                                   
                                                                                    intended asset.                                                    

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-09 --- Commander Authority, Reports & Emergency Actions

Implement commander role assignment, assessments,
requests/recommendations, limited emergency authority and next-day
reporting.

## CMD-01 --- Operation commander

**Story:** As the player, every operation is executed/reported by a real
officer.

  -----------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task       Description              Acceptance Criteria  Dependencies   Required      Priority   Design Ref
                                                                                                                         Tests                    
  ------------ --------- --------- ------------------------ ------------------------ -------------------- -------------- ------------- ---------- -----------
  CMD-01-T01   Not yet   Backend   Implement operation      Validate officer/person  Invalid commander    OPS-02-T01,    Unit tests    P0         GDD
               started             commander eligibility    availability,            rejected; commander  PERS-03-T01                             Commander
                                                            rank/command             remains a Person ID.                                         role
                                                            compatibility and                                                                     
                                                            assignment.                                                                           

  CMD-01-T02   Not yet   Backend   Create commander         Derive assessment inputs Service produces     CMD-01-T01,    Unit tests    P1         SDD §16
               started             assessment service       from knowledge,          structured           EPIC-11                                 
                                                            operation state,         explainable          knowledge                               
                                                            resources and officer    assessment without   dependency                              
                                                            judgment/leadership.     omniscient UI        placeholder                             
                                                                                     shortcuts.                                                   

  CMD-01-T03   Not yet   Backend   Create resource          Persist commander        Requests are         CMD-01-T02     Integration   P1         GDD
               started             request/recommendation   request/recommendation   partial/quantified                                           commander
                                   records                  tied to                  and remain                                                   requests
                                                            operation/report/day.    historical.                                                  
  -----------------------------------------------------------------------------------------------------------------------------------------------------------

## CMD-02 --- Emergency authority

**Story:** As the simulation, commanders can make limited same-day
survival decisions when the player cannot intervene.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task       Description                  Acceptance Criteria  Dependencies   Required      Priority   Design Ref
                                                                                                                             Tests                    
  ------------ --------- --------- ------------------------ ---------------------------- -------------------- -------------- ------------- ---------- -----------
  CMD-02-T01   Not yet   Backend   Define MVP emergency     Encode allowed emergency     Rules are            CMD-01-T01,    Unit tests    P0         GDD
               started             authority rule set       actions and triggering       explicit/testable;   OPS-01-T04                              Emergency
                                                            conditions as data/rules.    commander cannot                                             autonomy
                                                                                         expand strategic                                             
                                                                                         objective or steal                                           
                                                                                         arbitrary resources.                                         

  CMD-02-T02   Not yet   Backend   Implement emergency      Create an Order with         A unit conducting    CMD-02-T01,    Integration   P0         SDD §12
               started             Order                    commander origin/emergency   Recon/Move/Attack    OPS-01-T02,                             
                                   interruption/insertion   flag and triggering event;   can take an allowed  OPS-03-T01                              
                                                            pause/stall/supersede the    survival action when                                         
                                                            affected current Order under conditions                                                   
                                                            explicit rules and insert    materially change;                                           
                                                            the emergency Order into     original intent                                              
                                                            operation history/plan.      remains historical                                           
                                                                                         and may                                                      
                                                                                         resume/replan later.                                         

  CMD-02-T03   Not yet   QA        Create EmergencyOrder    A unit performing a          Exact interruption,  CMD-02-T02     Scenario      P0         SDD §21
               started             scenario                 non-defensive mission        emergency Order,                    regression               
                                                            encounters a serious threat  preserved prior                                              
                                                            and commander authority      intent and report                                            
                                                            interrupts it with an        are reproducible                                             
                                                            allowed emergency            under fixed seed.                                            
                                                            Hold/Withdraw/Defend-style                                                                
                                                            Order.                                                                                    
  ---------------------------------------------------------------------------------------------------------------------------------------------------------------

## CMD-03 --- Commander reports

**Story:** As military leadership, I learn what happened, what it means,
what is needed and what is recommended through reports.

  -----------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task       Description                 Acceptance     Dependencies   Required      Priority   Design Ref
                                                                                         Criteria                      Tests                    
  ------------ --------- ---------- ------------------------ --------------------------- -------------- -------------- ------------- ---------- -------------
  CMD-03-T01   Not yet   Backend    Create Report            Persist sender/recipient,   Reports remain CMD-01-T03     Integration   P0         SDD §16
               started              entity/schema            operation/day, linked       historical and                                         
                                                             events/entities, structured queryable.                                             
                                                             sections and knowledge                                                             
                                                             timestamps.                                                                        

  CMD-03-T02   Not yet   Backend    Implement template       Generate What Happened /    No report      CMD-03-T01,    Unit +        P0         SDD §16
               started              report generator         Meaning / Needs /           directly       CMD-01-T02     snapshot                 
                                                             Recommendation from events, queries hidden                                         
                                                             knowledge and commander     enemy truth in                                         
                                                             assessment.                 presentation                                           
                                                                                         stage.                                                 

  CMD-03-T03   Not yet   Frontend   Build Inbox list/detail  Show                        E2E Advance    CMD-03-T02     E2E           P0         GDD Inbox
               started                                       reports/requests/warnings   Day produces                                           first
                                                             with links to               and opens a                                            interaction
                                                             operations/map/entities.    report.                                                
  -----------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-10 --- Operational Grid, Movement, Detection & Ground Combat

Implement the locked small operational grid and prove the proximity
model: formations move between cells, adjacent enemies create localized
subordinate-unit contacts, and same-cell opposition creates serious
ground engagement.

## GRID-01 --- Operational grid domain

**Story:** As the simulation, each relevant Sector has a stable
lowest-level operational geography.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type      Kanban Card / Task          Description             Acceptance Criteria           Dependencies   Required Tests         Priority   Design Ref
  ------------- --------- --------- --------------------------- ----------------------- ----------------------------- -------------- ---------------------- ---------- -----------
  GRID-01-T01   Not yet   Backend   Create OperationalCell      Add stable cell         Cells persist and have no     WORLD-02       Repository integration P0         GDD §5; SDD
                started             model/repository            coordinate/ID, sector,  authoritative sub-cell                                                         §12
                                                                terrain/features and    position.                                                                      
                                                                target/infrastructure                                                                                  
                                                                references.                                                                                            

  GRID-01-T02   Not yet   Backend   Create handcrafted          Build one approximately Scenario loads                GRID-01-T01,   Snapshot/invariant     P0         MVP grid
                started             reference grid              5×5/6×6                 deterministically and all     scenarios                                        prototype
                                                                Ardin/Bellin-style      topology/features validate.                                                    
                                                                sector with road,                                                                                      
                                                                river, bridge, town,                                                                                   
                                                                forest/hill/open                                                                                       
                                                                terrain.                                                                                               

  GRID-01-T03   Not yet   Backend   Persist formation cell      Maneuver-relevant       Company movement changes      GRID-01-T01,   Integration/property   P0         GDD
                started             location                    formations have valid   cell; squads remain           formation                                        Maneuver
                                                                sector + cell location; inspectable without cell      model                                            Scale
                                                                subordinate squads      micromanagement.                                                               
                                                                inherit participation                                                                                  
                                                                context without                                                                                        
                                                                independent map                                                                                        
                                                                coordinates.                                                                                           

  GRID-01-T04   Not yet   Backend   Add grid                    Return valid neighbors  Invalid/non-neighbor movement GRID-01-T01    Unit/property          P0         SDD §12
                started             topology/movement-cost      and prototype terrain   rejected; costs                                                                
                                    service                     movement costs without  deterministic/configurable.                                                    
                                                                fixed meters.                                                                                          
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## COMBAT-01 --- Route movement and occupancy

**Story:** As military leadership, my formations physically maneuver
through the operational grid and can be interrupted by what they
encounter.

  ------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket          Status    Type      Kanban Card / Task   Description          Acceptance Criteria     Dependencies     Required Tests  Priority   Design Ref
  --------------- --------- --------- -------------------- -------------------- ----------------------- ---------------- --------------- ---------- ----------
  COMBAT-01-T01   Not yet   Backend   Advance active       Progress formations  Formation never         GRID-01, OPS-02  Simulation      P0         GDD
                  started             Move/Attack routes   through ordered      teleports; progress                      integration                Movement
                                                           cells based on       persists; destination                                               
                                                           movement budget/cost completion is explicit.                                             
                                                           during AdvanceDay.                                                                       

  COMBAT-01-T02   Not yet   Backend   Track cell           Derive               Multiple                COMBAT-01-T01    Unit/property   P0         GDD Grid
                  started             occupancy/presence   friendly/enemy       friendly/opposing                                                   
                                                           formations present   formations supported;                                               
                                                           per cell after       destroyed/unavailable                                               
                                                           movement.            formations excluded.                                                

  COMBAT-01-T03   Not yet   Backend   Interrupt movement   Contact/engagement   Route state remains     COMBAT-01-T02,   Scenario        P0         GDD
                  started             on material contact  can halt/stall route valid; incidental enemy detection                                   Decision
                                                           execution according  contact does not                                                    loop
                                                           to Order/policy      require either side to                                              
                                                           whether or not the   already belong to an                                                
                                                           contact was created  Operation;                                                          
                                                           inside a formal      commander/player can                                                
                                                           Operation.           continue/change later.                                              
  ------------------------------------------------------------------------------------------------------------------------------------------------------------

## COMBAT-02 --- Detection and recon

**Story:** As military leadership, reconnaissance reveals existing Truth
rather than spawning discoveries.

  -------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket          Status    Type      Kanban Card / Task       Description         Acceptance Criteria  Dependencies     Required Tests  Priority   Design Ref
  --------------- --------- --------- ------------------------ ------------------- -------------------- ---------------- --------------- ---------- -----------------
  COMBAT-02-T01   Not yet   Backend   Generate cell/proximity  Use position,       Observation          GRID-01, KNOW-01 Unit/scenario   P0         GDD §13-14
                  started             observations             activity, terrain,  references                                                       
                                                               recon capability    pre-existing Truth                                               
                                                               and bounded RNG to  entities/features.                                               
                                                               create                                                                               
                                                               observations.                                                                        

  COMBAT-02-T02   Not yet   Backend   Implement Recon Order    Recon               Recon can materially COMBAT-02-T01,   Scenario        P0         GDD Recon
                  started             effect                   increases/reveals   alter known          OPS-01                                      
                                                               Knowledge about     route/attack risk                                                
                                                               target              without mutating                                                 
                                                               cell/route/nearby   Truth.                                                           
                                                               forces/defenses                                                                      
                                                               according to                                                                         
                                                               prototype rules.                                                                     

  COMBAT-02-T03   Not yet   QA        Add hidden-position      Enemy/feature       Truth                COMBAT-02-T02    Regression      P0         Truth/Knowledge
                  started             recon scenario           exists before       identity/location                                                
                                                               recon; player       unchanged                                                        
                                                               Knowledge lacks it; before/after                                                     
                                                               successful recon    discovery.                                                       
                                                               reveals it.                                                                          
  -------------------------------------------------------------------------------------------------------------------------------------------------------------------

## COMBAT-03 --- Adjacent localized skirmishes

**Story:** As the simulation, neighboring hostile formations create a
live front where subordinate squads may encounter each other without
starting a full company battle.

  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket          Status    Type      Kanban Card / Task    Description                                    Acceptance Criteria      Dependencies    Required Tests           Priority   Design Ref
  --------------- --------- --------- --------------------- ---------------------------------------------- ------------------------ --------------- ------------------------ ---------- -----------
  COMBAT-03-T01   Not yet   Backend   Detect hostile        Identify neighboring-cell hostile formation    Diagonal policy is       COMBAT-01-T02   Unit/property            P0         GDD
                  started             adjacency             pairs after movement/detection.                explicit/configurable;                                                       Proximity
                                                                                                           no false distant                                                             
                                                                                                           adjacency.                                                                   

  COMBAT-03-T02   Not yet   Backend   Select bounded        Choose small actual subordinate elements from  Participation remains    COMBAT-03-T01   Statistical/property     P0         GDD
                  started             skirmish participants eligible adjacent formations using seeded      materially below                                                             Adjacent
                                                            RNG/policy.                                    equivalent same-cell                                                         Contact
                                                                                                           engagement scale.                                                            

  COMBAT-03-T03   Not yet   Backend   Resolve localized     Apply simplified                               Most outcomes are        COMBAT-03-T02   Statistical/regression   P0         SDD §14
                  started             skirmish              fire/suppression/casualty/ammo/contact-break   limited; actual                                                              
                                                            effects.                                       personnel can be                                                             
                                                                                                           wounded/killed and                                                           
                                                                                                           history attributed.                                                          

  COMBAT-03-T04   Not yet   QA        Add quiet-front and   Batch adjacent formations under different      Some intervals have no   COMBAT-03-T03   Batch simulation         P1         GDD
                  started             hot-front scenarios   postures/terrain.                              serious contact;                                                             Proximity
                                                                                                           intensity distribution                                                       
                                                                                                           is tunable and                                                               
                                                                                                           deterministic.                                                               
  -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## COMBAT-04 --- Same-cell serious engagement

**Story:** As the simulation, opposing formations contesting the same
cell can produce serious formation-scale ground combat.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket          Status    Type       Kanban Card / Task     Description      Acceptance Criteria       Dependencies    Required Tests              Priority   Design Ref
  --------------- --------- ---------- ---------------------- ---------------- ------------------------- --------------- --------------------------- ---------- ------------
  COMBAT-04-T01   Not yet   Backend    Create same-cell       Detect opposing  Engagement references     COMBAT-01-T02   Unit/integration            P0         GDD Same
                  started              engagement             eligible         real                                                                             Cell
                                                              formations       formations/cell/Orders.                                                          
                                                              sharing a cell                                                                                    
                                                              and                                                                                               
                                                              create/update                                                                                     
                                                              engagement                                                                                        
                                                              state.                                                                                            

  COMBAT-04-T02   Not yet   Backend    Select formation-scale Draw materially  Participants are actual   COMBAT-04-T01   Property/statistical        P0         GDD §14
                  started              subordinate            larger eligible  squads/personnel; no                                                             
                                       participants           squad set than   tactical coordinates                                                             
                                                              adjacent         introduced.                                                                      
                                                              skirmish.                                                                                         

  COMBAT-04-T03   Not yet   Backend    Resolve combat ticks   Resolve          Outputs obey              COMBAT-04-T02   Unit/property/statistical   P0         SDD §14
                  started                                     effective fire,  casualty/ammo invariants                                                         
                                                              suppression,     and are reproducible.                                                            
                                                              casualties,                                                                                       
                                                              ammo, cohesion                                                                                    
                                                              and equipment                                                                                     
                                                              effects with                                                                                      
                                                              seeded RNG.                                                                                       

  COMBAT-04-T04   Not yet   Backend    Resolve                Apply halt,      Cell occupancy and Order  COMBAT-04-T03   Scenario/invariant          P0         GDD
                  started              withdrawal/occupancy   withdrawal,      status remain consistent                                                         Engagement
                                       outcome                continued        with result.                                                                     End
                                                              contest, seizure                                                                                  
                                                              or Order                                                                                          
                                                              stall/failure as                                                                                  
                                                              appropriate.                                                                                      
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## COMBAT-05 --- Support eligibility

**Story:** As military leadership, support is powerful before/around
close contact but constrained when friendly troops share the target
cell.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket          Status    Type       Kanban Card / Task      Description          Acceptance Criteria    Dependencies    Required Tests     Priority   Design
                                                                                                                                                         Ref
  --------------- --------- ---------- ----------------------- -------------------- ---------------------- --------------- ------------------ ---------- ---------
  COMBAT-05-T01   Not yet   Backend    Enforce                 Normal artillery/air Command                GRID-01         Unit/integration   P0         GDD
                  started              friendly-occupied       strike cannot target rejected/unavailable                                                 Support
                                       indirect-fire           a cell containing    with explicit reason;                                                
                                       restriction             friendly ground      enemy-only target                                                    
                                                               forces.              remains eligible if                                                  
                                                                                    other rules pass.                                                    

  COMBAT-05-T02   Not yet   Backend    Allow direct armored    Attached/assigned    Vehicle support is not COMBAT-04       Unit/scenario      P1         GDD
                  started              support in contested    tank/vehicle         disabled merely by                                                   Support
                                       cell                    capability can       friendly presence.                                                   
                                                               contribute to                                                                             
                                                               same-cell engagement                                                                      
                                                               under prototype                                                                           
                                                               terrain/readiness                                                                         
                                                               rules.                                                                                    

  COMBAT-05-T03   Not yet   QA         Add support-sequencing  Bombard enemy-only   Eligibility flips      COMBAT-05-T01   Scenario           P1         MVP
                  started              scenario                cell, then friendly  solely from                                                          support
                                                               assault enters and   authoritative                                                        rule
                                                               normal bombardment   occupancy/state.                                                     
                                                               becomes unavailable.                                                                      
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------

## COMBAT-07 --- Operation-assigned air/support capability

**Story:** As military leadership, assigning an eligible support
unit/capability to an Operation makes that support available to the
Operation without requiring MVP1 to simulate individual sorties or
detailed air combat.

**MVP boundary:** Represent support availability/readiness and
attributable support actions. Do not implement individual aircraft
sortie scheduling, fuel-by-aircraft, detailed air-to-air combat, or a
full air-war simulation in this slice.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket          Status    Type      Kanban Card / Task        Description              Acceptance Criteria    Dependencies     Required Tests     Priority   Design Ref
  --------------- --------- --------- ------------------------- ------------------------ ---------------------- ---------------- ------------------ ---------- -------------
  COMBAT-07-T01   Not yet   Backend   Define minimal            Represent an             Operation can answer   OPS-04-T03       Unit/integration   P0         GDD
                  started             support-unit/capability   operation-assigned       whether relevant                                                      Air/Support
                                      assignment                air/support unit or      support exists without                                                MVP
                                                                capability with          inventing support from                                                
                                                                identity, readiness,     nowhere; detailed                                                     
                                                                availability and support sortie simulation is                                                  
                                                                type.                    not required.                                                         

  COMBAT-07-T02   Not yet   Backend   Resolve operation support Allow an eligible        Support action is      COMBAT-07-T01,   Unit/scenario      P0         GDD Support
                  started             request/action            assigned support         attributable to the    COMBAT-05-T01                                  
                                                                capability to affect a   assigned                                                              
                                                                valid combat/target      unit/capability,                                                      
                                                                context while respecting consumes/configures                                                   
                                                                friendly-occupied-cell   required                                                              
                                                                and readiness            readiness/resources,                                                  
                                                                restrictions.            and cannot fire when                                                  
                                                                                         eligibility rules                                                     
                                                                                         fail.                                                                 

  COMBAT-07-T03   Not yet   QA        Create AssignedAirSupport Operation has an         Scenario demonstrates  COMBAT-07-T02    Scenario           P1         MVP Combined
                  started             scenario                  assigned support         assigned-support                        regression                    Arms
                                                                squadron/capability;     availability and the                                                  
                                                                ground assault can       existing                                                              
                                                                request support before   friendly-occupancy                                                    
                                                                close friendly           restriction                                                           
                                                                occupancy, then          deterministically.                                                    
                                                                eligibility changes as                                                                         
                                                                the assault enters the                                                                         
                                                                cell.                                                                                          
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## COMBAT-06 --- Combat harness and metrics

**Story:** As development, we can tune adjacent and same-cell combat
statistically rather than by anecdote.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket          Status    Type        Kanban Card /  Description            Acceptance Criteria    Dependencies     Required      Priority   Design Ref
                                        Task                                                                          Tests                    
  --------------- --------- ----------- -------------- ---------------------- ---------------------- ---------------- ------------- ---------- ------------
  COMBAT-06-T01   Not yet   QA          Add proximity  Run seeded adjacent    Outputs participation, COMBAT-03,       Harness tests P0         SDD Testing
                  started               combat batch   and same-cell          casualties,            COMBAT-04                                 
                                        runner         engagements at scale.  suppression, ammo,                                               
                                                                              duration and                                                     
                                                                              positional results.                                              

  COMBAT-06-T02   Not yet   QA          Assert         Compare equivalent     Same-cell engagement   COMBAT-06-T01    Statistical   P0         GDD
                  started               intensity      adjacent vs same-cell  is materially more                      regression               Proximity
                                        ordering       cases statistically.   intense on configured                                            
                                                                              participation/effect                                             
                                                                              metrics.                                                         

  COMBAT-06-T03   Not yet   Frontend    Expose         Load/run/reset/batch   Developer can inspect  COMBAT-06-T01,   Simulation    P1         SDD
                  started               proximity      adjacent and same-cell and compare without    ENV-06           Lab E2E                  Simulation
                                        combat         reference scenarios.   manual setup.                                                    Lab
                                        scenarios in                                                                                           
                                        Simulation Lab                                                                                         
  ---------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-11 --- Territorial Control, Knowledge & Strategic Map

Implement cell/sector-derived control, truth/knowledge separation, and
player-facing strategic plus operational-grid read models.

## CTRL-01 --- Cell, sector and region control

**Story:** As the game, control emerges from sustainable meaningful
presence rather than a battle victory flag.

  -------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type      Kanban Card / Task     Description          Acceptance   Dependencies    Required Tests  Priority   Design Ref
                                                                                Criteria                                                
  ------------- --------- --------- ---------------------- -------------------- ------------ --------------- --------------- ---------- -----------
  CTRL-01-T01   Not yet   Backend   Implement cell/sector  Derive cell control  Same-cell    COMBAT-04-T04   Unit/property   P0         GDD Control
                started             control derivation     from valid           opposition                   tests                      
                                                           occupancy/presence   can be                                                  
                                                           and aggregate to     contested;                                              
                                                           Sector using         tiny invalid                                            
                                                           configurable         presence                                                
                                                           prototype            cannot flip                                             
                                                           thresholds.          sector                                                  
                                                                                control.                                                

  CTRL-01-T02   Not yet   Backend   Implement region       Aggregate            Ownership    CTRL-01-T01     Unit tests      P1         GDD
                started             control summary        sector/target        and military                                            Political
                                                           control semantically control                                                 ownership
                                                           into region summary  remain                                                  vs control
                                                           without overwriting  distinct.                                               
                                                           political ownership.                                                         

  CTRL-01-T03   Not yet   Backend   Integrate control      Run after            Directive    CTRL-01-T01,    Simulation      P0         SDD §13
                started             recompute in           movement/combat and  sees current GOV-02-T04      integration                
                                    AdvanceDay             before Directive     derived                                                 
                                                           completion/report    control for                                             
                                                           generation.          same                                                    
                                                                                completed                                               
                                                                                day.                                                    
  -------------------------------------------------------------------------------------------------------------------------------------------------

## KNOW-01 --- Knowledge model

**Story:** As the architecture, player-facing enemy information must
pass through a knowledge layer.

  -----------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type      Kanban Card / Task         Description         Acceptance Criteria  Dependencies   Required Tests     Priority   Design
                                                                                                                                                     Ref
  ------------- --------- --------- -------------------------- ------------------- -------------------- -------------- ------------------ ---------- --------
  KNOW-01-T01   Not yet   Backend   Create KnowledgeRecord     Persist observer,   Knowledge is         WORLD-02-T01   Integration        P0         SDD §5,
                started             model/repository           subject, estimate   separate from enemy                                               §6
                                                               payload,            truth and queryable                                               
                                                               confidence,         by observer.                                                      
                                                               observed/updated                                                                      
                                                               time and source                                                                       
                                                               references.                                                                           

  KNOW-01-T02   Not yet   Backend   Implement                  For MVP1, mirror    UI can disable       KNOW-01-T01    Unit/integration   P0         SDD §6
                started             PerfectKnowledgeAdapter    allowed truth into  direct enemy-truth                                                
                                                               100%-confidence     access and still                                                  
                                                               knowledge while     show complete                                                     
                                                               preserving the      information.                                                      
                                                               abstraction                                                                           
                                                               boundary.                                                                             

  KNOW-01-T03   Not yet   QA        Create truth-vs-knowledge  Prevent enemy       A deliberate direct  KNOW-01-T02    Architecture test  P1         SDD §3,
                started             invariant/test rules       presentation/read   access violation is                                               §6
                                                               models from         caught by package                                                 
                                                               depending directly  boundary/lint/test                                                
                                                               on truth            or code review rule.                                              
                                                               repositories where                                                                    
                                                               architectural                                                                         
                                                               enforcement is                                                                        
                                                               practical.                                                                            
  -----------------------------------------------------------------------------------------------------------------------------------------------------------

## MAP-01 --- Strategic map

**Story:** As military leadership, I can move from strategic
regions/sectors into a known operational grid showing terrain, targets,
formations, routes, control and uncertainty.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type       Kanban Card / Task       Description                   Acceptance       Dependencies   Required     Priority   Design
                                                                                           Criteria                        Tests                   Ref
  ------------ --------- ---------- ------------------------ ----------------------------- ---------------- -------------- ------------ ---------- --------
  MAP-01-T01   Not yet   Frontend   Create strategic map     Compose                       Enemy values     CTRL-01-T03,   Read-model   P1         SDD §20
               started              read model               regions/sectors/control,      originate from   KNOW-01-T02    tests                   
                                                             friendly formations, enemy    knowledge layer;                                        
                                                             KnowledgeRecords, targets and friendly data is                                        
                                                             operation overlays.           current truth.                                          

  MAP-01-T02   Not yet   Frontend   Build simple SVG/HTML    Render MVP geography and      Player can       MAP-01-T01     E2E          P1         SDD §1,
               started              map                      selectable                    navigate from                                           §20
                                                             sectors/targets/formations.   map entity to                                           
                                                                                           related detail;                                         
                                                                                           no 3D                                                   
                                                                                           requirement.                                            

  MAP-01-T03   Not yet   Frontend   Add                      Even under perfect knowledge, Fields render    MAP-01-T01     Component    P2         SDD §6
               started              uncertainty/staleness    UI supports confidence/last   without                         tests                   
                                    presentation fields      updated representation for    special-casing                                          
                                                             later fog-of-war.             omniscience                                             
                                                                                           throughout                                              
                                                                                           components.                                             
  ---------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-12 --- Events, History & In Memoriam

Implement meaningful immutable historical events, causal references,
person/operation histories and casualty archive.

## HIST-01 --- Event system

**Story:** As the simulation, meaningful state changes leave durable
causal history.

  ----------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type      Kanban Card / Task        Description          Acceptance         Dependencies   Required      Priority   Design
                                                                                   Criteria                          Tests                    Ref
  ------------- --------- --------- ------------------------- -------------------- ------------------ -------------- ------------- ---------- --------
  HIST-01-T01   Not yet   Backend   Create Event              Persist campaign     Events are         WORLD-01-T01   Integration   P0         SDD §17
                started             schema/domain model       day/time slice,      append-oriented                                            
                                                              type, actor/source,  and queryable by                                           
                                                              entity refs,         day/type/entity.                                           
                                                              operation/order                                                                 
                                                              context and                                                                     
                                                              structured payload.                                                             

  HIST-01-T02   Not yet   Backend   Create event append       Provide one          Events share       HIST-01-T01,   Rollback      P0         SDD §17
                started             service                   application/domain   transaction with   ENV-03-T04     integration              
                                                              path for meaningful  the state change                                           
                                                              event recording      they explain where                                         
                                                              inside gameplay      required.                                                  
                                                              transactions.                                                                   

  HIST-01-T03   Not yet   Backend   Create entity/day/type    Support person,      History queries    HIST-01-T01    Repository    P1         SDD §17
                started             history queries           formation,           remain performant                 tests                    
                                                              operation, war/day   on representative                                          
                                                              filters.             event volume.                                              
  ----------------------------------------------------------------------------------------------------------------------------------------------------

## HIST-02 --- Personnel service history and casualties

**Story:** As the player, a dead or wounded soldier remains an
inspectable part of the campaign's history.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task      Description                                   Acceptance       Dependencies     Required Tests  Priority   Design Ref
                                                                                                           Criteria                                                     
  ------------- --------- ---------- ----------------------- --------------------------------------------- ---------------- ---------------- --------------- ---------- ----------
  HIST-02-T01   Not yet   Backend    Create casualty/death   Record engagement, formation, cause category, Every KIA/WIA    COMBAT-04-T04,   Integration +   P0         GDD In
                started              event payloads          known opposing formation if available, day    from combat has  HIST-01-T02      invariant                  Memoriam
                                                             and wound/death details.                      exactly one                                                  
                                                                                                           linked                                                       
                                                                                                           historical                                                   
                                                                                                           event.                                                       

  HIST-02-T02   Not yet   Backend    Create person history   Aggregate training, assignments, promotions,  Dead person's    HIST-01-T03,     Read-model      P1         SDD §17
                started              read model              operations, wounds/death and relevant events. detail uses same PERS-01-T02      tests                      
                                                                                                           person identity                                              
                                                                                                           and remains                                                  
                                                                                                           accessible.                                                  

  HIST-02-T03   Not yet   Frontend   Build In                Filter deceased personnel by                  E2E opens        HIST-02-T02      E2E             P1         SDD §20
                started              Memoriam/archive view   war/operation/unit/year/hometown/rank/cause   deceased person                                              
                                                             where data exists.                            from archive and                                             
                                                                                                           sees                                                         
                                                                                                           service/death                                                
                                                                                                           context.                                                     

  HIST-02-T04   Not yet   QA         Create HeavyCasualties  Generate a known engagement with multiple     No dead person   HIST-02-T01      Scenario        P1         SDD §21
                started              scenario                persistent casualties/history entries.        remains active;                   regression                 
                                                                                                           archive/person                                               
                                                                                                           history                                                      
                                                                                                           reconcile with                                               
                                                                                                           engagement                                                   
                                                                                                           events.                                                      
  --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

## HIST-03 --- Operation history

**Story:** As the player, an operation becomes a readable record of
planned intent versus actual events.

  -------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type       Kanban Card / Task    Description          Acceptance Criteria          Dependencies   Required     Priority   Design Ref
                                                                                                                            Tests                   
  ------------- --------- ---------- --------------------- -------------------- ---------------------------- -------------- ------------ ---------- -----------
  HIST-03-T01   Not yet   Backend    Create operation      Merge Order/Project  Cancelled/failed/completed   OPS-01-T02,    Read-model   P1         GDD
                started              timeline read model   status transitions,  plan items remain visible    OPS-03-T01,    tests                   evolving
                                                           inserted emergency   with causal context.         CMD-03-T01,                            checklist
                                                           actions, reports and                              HIST-01-T03                            
                                                           meaningful events                                                                        
                                                           chronologically.                                                                         

  HIST-03-T02   Not yet   Frontend   Render operation      Show plan evolution  E2E demonstrates stalled     HIST-03-T01    E2E          P1         SDD §20
                started              history/timeline      and linked           original order plus inserted                                        
                                                           reports/events on    emergency/revised orders                                            
                                                           Operation detail.    without deleting history.                                           
  -------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-13 --- Enemy Military Controller

Implement a simple explainable enemy controller that uses the same
commands/resources and can materially disrupt player plans.

## AI-01 --- Shared controller command boundary

**Story:** As architecture, human and AI controllers must obey the same
domain command rules.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket      Status    Type           Kanban Card / Task      Description       Acceptance         Dependencies    Required Tests      Priority   Design
                                                                                 Criteria                                                          Ref
  ----------- --------- -------------- ----------------------- ----------------- ------------------ --------------- ------------------- ---------- --------
  AI-01-T01   Not yet   Architecture   Define Controller       Expose legal      Both               OPS-02-T03,     Architecture/unit   P0         SDD AI
              started                  interface/application   military commands PlayerController   COMBAT-01-T02                                  
                                       command gateway         without direct    and AIController                                                  
                                                               state mutation.   can invoke same                                                   
                                                                                 validated command                                                 
                                                                                 services.                                                         

  AI-01-T02   Not yet   QA             Add anti-cheat          Assert AI cannot  Intentional        AI-01-T01,      Invariant tests     P0         SDD §15
              started                  controller invariants   create inventory, cheating           ENV-04-T06                                     
                                                               bypass movement,  controller fixture                                                
                                                               ignore assignment fails tests.                                                      
                                                               conflicts or                                                                        
                                                               spend player                                                                        
                                                               resources.                                                                          
  ---------------------------------------------------------------------------------------------------------------------------------------------------------

## AI-02 --- Daily tactical/operational scoring

**Story:** As the enemy, I can choose simple
Hold/Advance/Attack/Withdraw/Reinforce/Resupply actions based on my
situation.

  --------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket      Status    Type       Kanban Card / Task    Description                   Acceptance Criteria   Dependencies    Required Tests  Priority   Design
                                                                                                                                                        Ref
  ----------- --------- ---------- --------------------- ----------------------------- --------------------- --------------- --------------- ---------- --------
  AI-02-T01   Not yet   Backend    Create AI state       Summarize known threat,       Assessment uses AI    AI-01-T01,      Unit tests      P1         SDD §15
              started              assessment            objective, readiness, supply, country's             KNOW-01-T01                                
                                                         geography and available       knowledge/resources                                              
                                                         formations/resources.         only.                                                            

  AI-02-T02   Not yet   Backend    Implement explainable Score limited candidate       Fixed state gives     AI-02-T01       Unit/snapshot   P1         SDD §15
              started              action scoring        actions with centralized      deterministic                                                    
                                                         weights and reason breakdown. ranking; score trace                                             
                                                                                       lists contributing                                               
                                                                                       factors.                                                         

  AI-02-T03   Not yet   Backend    Implement AI command  Choose legal action(s) and    AI command cannot     AI-02-T02,      Simulation test P1         SDD §13
              started              issuance phase        issue through shared gateway  bypass validation;    WORLD-03-T02                               
                                                         during AdvanceDay.            failures are                                                     
                                                                                       logged/explainable.                                              

  AI-02-T04   Not yet   Frontend   Expose AI score trace Show candidate actions,       Developer can explain AI-02-T03,      Simulation Lab  P2         SDD §25
              started              in Simulation Lab     scores, rejected actions and  why enemy chose an    ENV-06-T03      E2E                        
                                                         issued commands.              action on a given                                                
                                                                                       day/seed.                                                        

  AI-02-T05   Not yet   QA         Create                Enemy                         Scenario produces     AI-02-T03,      Scenario        P0         MVP
              started              plan-disruption enemy reinforcement/counterattack   materially different  OPS-03-T05,     regression                 proof
                                   scenario              can stall or invalidate a     next decision without COMBAT-04-T04                              loop
                                                         player plan.                  AI cheating.                                                     
  --------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-14 --- Integrated Daily Simulation, Reporting & Vertical Slice

Connect all systems in deterministic order and prove the complete MVP
loop from preparation through persistent consequence.

## DAY-01 --- Full AdvanceDay pipeline

**Story:** As the game, one button advances all implemented systems in a
stable deterministic sequence.

  ---------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task          Description          Acceptance Criteria  Dependencies   Required Tests  Priority   Design
                                                                                                                                                   Ref
  ------------ --------- --------- --------------------------- -------------------- -------------------- -------------- --------------- ---------- --------
  DAY-01-T01   Not yet   Backend   Replace no-op phases with   Wire production, AI, Declared phase order WORLD-03-T02   System          P0         SDD §13
               started             system phase adapters       logistics, movement, matches SDD and      and            integration                
                                                               detection, combat,   trace records each   implemented                               
                                                               emergency reactions, phase                system phases                             
                                                               projects/training,   duration/result.                                               
                                                               control, directives,                                                                
                                                               aggregation,                                                                        
                                                               reports/events,                                                                     
                                                               invariants and                                                                      
                                                               commit.                                                                             

  DAY-01-T02   Not yet   Backend   Create day simulation       Record               A failed/interesting DAY-01-T01     Deterministic   P0         SDD §13,
               started             trace/replay descriptor     campaign/day/root    day can be re-run                   replay                     §23
                                                               seed, derived phase  from pre-day                        regression                 
                                                               streams, player      scenario/save under                                            
                                                               commands and         same version with                                              
                                                               simulation version   same result.                                                   
                                                               sufficient for                                                                      
                                                               reproduction.                                                                       

  DAY-01-T03   Not yet   QA        Run global invariants at    Execute registered   Injected invalid     DAY-01-T01,    Integration     P0         SDD §21
               started             day boundary                invariants before    phase mutation       ENV-04-T06     regression                 
                                                               commit in dev/test   blocks commit and                                              
                                                               and according to     names failing                                                  
                                                               production policy.   invariant.                                                     

  DAY-01-T04   Not yet   Backend   Add per-phase performance   Measure phase        Simulation Lab/logs  DAY-01-T01     Performance     P2         SDD §22,
               started             timings                     time/entity counts   display timing                      smoke                      §25
                                                               for profiling.       without affecting                                              
                                                                                    deterministic                                                  
                                                                                    result.                                                        
  ---------------------------------------------------------------------------------------------------------------------------------------------------------

## DAY-02 --- Command-phase player workflow

**Story:** As the player, I can read reports, inspect state, change
plan, then advance again.

  -----------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type        Kanban Card / Task    Description               Acceptance      Dependencies   Required   Priority   Design Ref
                                                                                     Criteria                       Tests                 
  ------------ --------- ----------- --------------------- ------------------------- --------------- -------------- ---------- ---------- -------------
  DAY-02-T01   Not yet   Frontend    Connect Inbox →       Report links open         E2E follows a   CMD-03-T03,    E2E        P1         GDD
               started               Map/Operation entity  relevant known sector,    report into     MAP-01-T02,                          Inbox-first
                                     navigation            formation, order or       operation/map   OPS-03-T04                           
                                                           operation.                and returns to                                       
                                                                                     Command Phase.                                       

  DAY-02-T02   Not yet   Frontend    Connect operational   Allow                     E2E changes     OPS-01-T03,    E2E        P0         MVP adaptive
               started               revision controls     add/cancel/reprioritize   plan after      OPS-02-T03,                          loop
                                     after reports         orders and resource       stalled order   OPS-03-T04,                          
                                                           assignments in response   before next     CMD-03-T03                           
                                                           to yesterday's result.    Advance Day.                                         
  -----------------------------------------------------------------------------------------------------------------------------------------------------

## SLICE-01 --- MVP vertical slice scenario

**Story:** As a studio, we can demonstrate the entire core promise in
one reproducible scenario.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket         Status    Type         Kanban Card / Task             Description             Acceptance       Dependencies   Required      Priority   Design Ref
                                                                                               Criteria                        Tests                    
  -------------- --------- ------------ ------------------------------ ----------------------- ---------------- -------------- ------------- ---------- ----------
  SLICE-01-T01   Not yet   QA           Author IronGate-style vertical Create player/enemy     Fixture includes DAY-01-T01,    Scenario      P0         Worked
                 started                slice fixture                  countries, formations,  no unsupported   AI-02-T05      regression               campaign
                                                                       supplier/depot,         future systems                                           example
                                                                       directive, operation    and passes all                                           
                                                                       setup and enemy posture invariants.                                              
                                                                       sufficient for                                                                   
                                                                       multi-day play.                                                                  

  SLICE-01-T02   Not yet   QA           Automate vertical slice golden Automate                Workflow runs    SLICE-01-T01   System + E2E  P0         SDD §27
                 started                path                           recruit/prepared force  headlessly and                                           
                                                                       → procurement/logistics via E2E at least                                         
                                                                       → Directive → Operation through the                                              
                                                                       → Recon/Advance → enemy critical path                                            
                                                                       disruption → report →   with                                                     
                                                                       revised plan → combat → deterministic                                            
                                                                       casualties/resupply →   seed.                                                    
                                                                       objective result.                                                                

  SLICE-01-T03   Not yet   QA           Add vertical slice             Cover insufficient      Each failure     SLICE-01-T02   E2E +         P0         SDD §21
                 started                failure-path tests             funds, invalid supplier preserves data                  integration              
                                                                       destination, blocked    integrity and                                            
                                                                       order, unavailable      gives actionable                                         
                                                                       formation, resupply     reason/report.                                           
                                                                       failure and                                                                      
                                                                       failed/withdrawn                                                                 
                                                                       attack.                                                                          

  SLICE-01-T04   Not yet   Production   Define MVP1 exit checklist     Create signoff          Every SDD §27    SLICE-01-T02   Review        P0         SDD §27
                 started                                               checklist tying GDD/SDD criterion maps                  checklist                
                                                                       acceptance criteria to  to automated or                                          
                                                                       demonstrable            explicit manual                                          
                                                                       tests/scenarios.        validation                                               
                                                                                               evidence.                                                
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------

# EPIC-15 --- History-Scale Stability, Packaging & Release Readiness

Validate that the vertical slice survives long runs, migration,
packaging and offline desktop distribution.

## PERF-01 --- Soak and scale testing

**Story:** As engineering, we can prove simulation integrity beyond a
few handcrafted days.

  ----------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type     Kanban Card / Task     Description           Acceptance      Dependencies   Required      Priority   Design
                                                                                Criteria                       Tests                    Ref
  ------------- --------- -------- ---------------------- --------------------- --------------- -------------- ------------- ---------- --------
  PERF-01-T01   Not yet   QA       Create synthetic       Generate valid 1k,    Generated       PERS-02-T02,   Generator     P1         SDD §22
                started            army/world generators  10k and later larger  worlds pass     ENV-06-T02     tests                    
                                                          person/entity worlds  invariants and                                          
                                                          for profiling without are seed                                                
                                                          hand-authored         reproducible.                                           
                                                          content.                                                                      

  PERF-01-T02   Not yet   QA       Create multi-year soak Run campaigns for     No crash,       PERF-01-T01,   Soak test     P1         SDD §21
                started            runner                 thousands of days     negative        DAY-01-T01                              
                                                          with scripted         inventory,                                              
                                                          controller activity   zombie                                                  
                                                          and periodic          assignments or                                          
                                                          invariants.           unbounded                                               
                                                                                obvious                                                 
                                                                                corruption over                                         
                                                                                target run.                                             

  PERF-01-T03   Not yet   QA       Create performance     Measure AdvanceDay    Report          PERF-01-T02,   Performance   P2         SDD §22
                started            budget report          phase timings, DB     identifies      DAY-01-T04     test                     
                                                          growth and memory for bottlenecks; no                                         
                                                          representative        Rust/native                                             
                                                          worlds.               extraction                                              
                                                                                without                                                 
                                                                                measured need.                                          
  ----------------------------------------------------------------------------------------------------------------------------------------------

## SAVE-01 --- Save migration and recovery

**Story:** As a player/developer, campaign files survive supported
schema changes and failed days safely.

  -------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket        Status    Type         Kanban Card / Task              Description           Acceptance     Dependencies   Required Tests   Priority   Design
                                                                                             Criteria                                                  Ref
  ------------- --------- ------------ ------------------------------- --------------------- -------------- -------------- ---------------- ---------- --------
  SAVE-01-T01   Not yet   Backend      Create representative           Archive DB fixtures   Every          ENV-03-T02     Migration tests  P1         SDD §18
                started                prior-schema migration fixtures for each schema       supported                                                 
                                                                       milestone and test    prior fixture                                             
                                                                       forward migration.    migrates to                                               
                                                                                             latest in CI.                                             

  SAVE-01-T02   Not yet   Backend      Implement                       Create                Forced         SAVE-01-T01    Integration      P2         SDD §18
                started                pre-destructive-migration/dev   backup/checkpoint     migration                                                 
                                       backup policy                   before destructive    failure leaves                                            
                                                                       migration in          recoverable                                               
                                                                       development/tooling   original DB.                                              
                                                                       as specified.                                                                   

  SAVE-01-T03   Not yet   Backend      Implement pre-day recovery      Preserve enough state Test-induced   DAY-01-T01     Crash/rollback   P1         SDD §23
                started                checkpoint strategy             to recover from       failure                       integration                 
                                                                       unexpected AdvanceDay returns to                                                
                                                                       commit failure/crash  last valid                                                
                                                                       according to chosen   committed day.                                            
                                                                       SQLite strategy.                                                                
  -------------------------------------------------------------------------------------------------------------------------------------------------------------

## REL-01 --- Desktop release packaging

**Story:** As the product, MVP1 can be handed to a tester as a normal
offline desktop application.

  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Ticket       Status    Type      Kanban Card / Task       Description       Acceptance Criteria    Dependencies   Required Tests  Priority   Design Ref
  ------------ --------- --------- ------------------------ ----------------- ---------------------- -------------- --------------- ---------- -------------------------
  REL-01-T01   Not yet   Desktop   Create reproducible      Produce           Clean CI/local release ENV-02-T02,    Build smoke     P1         SDD §27
               started             release build command    signed/unsigned   command produces       ENV-05-T01                                
                                                            development       launchable artifact.                                             
                                                            release artifact                                                                   
                                                            using documented                                                                   
                                                            build                                                                              
                                                            environment.                                                                       

  REL-01-T02   Not yet   QA        Add packaged executable  Launch built app, Core flow succeeds     REL-01-T01,    Packaged E2E    P0         SDD §24, §27
               started             smoke suite              create/load       entirely offline in    SLICE-01-T02                              
                                                            campaign, run one packaged build.                                                  
                                                            day and                                                                            
                                                            exit/reopen with                                                                   
                                                            network disabled.                                                                  

  REL-01-T03   Not yet   Desktop   Document Steam           Document app ID   Core build has no      REL-01-T01     Documentation   P2         SDD
               started             integration boundary     placeholders,     Steam requirement;                    review                     technology/distribution
                                                            save path         integration points are                                           
                                                            expectations and  isolated/documented.                                             
                                                            future Steamworks                                                                  
                                                            integration                                                                        
                                                            without making it                                                                  
                                                            a core                                                                             
                                                            dependency.                                                                        
  ----------------------------------------------------------------------------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

## MVP Working-Design Checkpoints Added in v0.4

The following are intentionally solid enough to implement against now,
but are not treated as irreversible final-design commitments:

-   **Orders are the executable unit of military behavior.** Operations
    organize objective, phases, assignments, context and history; Orders
    tell units what they are currently doing.
-   **Operation phases are lightweight.** They organize
    Recon/Assault/Secure-style intent and concurrent supporting Orders
    without becoming a general scripting/workflow engine.
-   **Emergency authority interrupts behavior through normal Orders.** A
    commander may pause/stall/supersede an inappropriate current Order
    when an allowed emergency condition occurs; the previous intent
    remains in history.
-   **Operations can coordinate heterogeneous support.** Ground
    formations and support capabilities can serve the same Operation
    without forcing every asset into the ground formation hierarchy.
-   **Assigned support creates availability, not guaranteed effect.**
    Readiness, location/range, supply and combat eligibility still
    govern whether support can actually act.
-   **Enemy contact does not require a formal Operation.** Units can
    encounter and fight opposing forces during movement/recon/other
    activity; purposeful enemy plans should use the same Order/Operation
    concepts where applicable.
-   **Local supply is real but abstracted.** Formations carry/consume
    mission-critical inventory; depot-to-unit movement takes time and
    requires a valid logistics path, but MVP1 does not simulate a
    dedicated truck following each formation.
-   **Supply depletion changes capabilities.** Ammo, fuel and
    medical/general sustainment shortages create specific
    restrictions/risks and can stall Orders or trigger commander
    needs/emergency behavior rather than applying only a generic
    combat-strength penalty.
-   **Detailed air-war simulation remains outside this slice.** MVP1
    only needs enough air/support representation to assign a support
    unit/capability to an Operation, determine availability/eligibility,
    resolve attributable support and expose the result in
    reports/history.

## Backlog Summary

-   **Epics:** 16
-   **Stories:** 58
-   **Kanban tasks/tickets:** 231

## First Coding Sequence

For a clean AI-assisted implementation, do **not** begin with gameplay
tables. Complete the minimum environment spine first:

1.  `ENV-01-T01` through `ENV-01-T04` --- pnpm workspace, versions,
    boundaries, README.
2.  `ENV-02-T01` through `ENV-02-T03` --- React/TypeScript + Tauri +
    offline launch.
3.  `ENV-03-T01` through `ENV-03-T04` --- SQLite, migrations, DB
    commands, transactions.
4.  `ENV-04-T01` through `ENV-04-T06` ---
    unit/integration/E2E/invariant/RNG/check pipeline.
5.  `ENV-05-T01` --- CI.
6.  `ENV-06-T01` through `ENV-06-T04` --- Scenario Library + Simulation
    Lab shell.
7.  Only after those are green, begin `EPIC-01` and subsequent domain
    work.

That startup sequence is intentionally strict: the game should never
have a period where core domain code exists without deterministic tests,
SQLite integration tests, reproducible scenarios, and a working
development shell.

## Definition of Done

A ticket is Done only when its acceptance criteria are satisfied,
required tests are green, relevant invariants pass, persistent changes
include migrations where required, simulation-visible behavior is
inspectable through an appropriate scenario/debug surface, and
documentation/design references remain accurate.
