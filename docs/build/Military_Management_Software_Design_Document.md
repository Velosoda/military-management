# MILITARY MANAGEMENT --- SOFTWARE DESIGN DOCUMENT

**Working project name:** Military Management\
**Document status:** MVP1 implementation baseline\
**Architecture freeze:** 2026-09-11

# 0. Purpose and Authority

This SDD translates the current Game Design Document into implementation
boundaries for the Tauri/React/TypeScript/SQLite application. It is the
technical baseline for the MVP1 vertical slice.

The key architectural constraint is that player-facing Missions do not
contain bespoke simulation code. They emit a small sequential Command
vocabulary that is executed by shared simulation systems over
authoritative persistent state.

# 1. MVP1 Product Scope

MVP1 must prove a persistent offline desktop loop containing:

-   campaign/world/time persistence;
-   Operational Cells and formation locations;
-   persistent people, squads, and formations;
-   Directive → Operation → Mission → Command hierarchy;
-   15-minute tick advancement with interruption;
-   MOVE / OBSERVE / SECURE / HOLD execution;
-   shared detection and knowledge updates;
-   team-level Contact encounter generation;
-   Engagement Viability and Contact Posture behavior;
-   team-level Combat and persistent casualties;
-   control derivation;
-   military-wide inventory, procurement, assignment, and consumption;
-   events/reports/history;
-   deterministic scenarios and batch simulation.

Detailed local logistics and sub-cell tactical simulation are explicitly
deferred.

# 2. Technology Baseline

-   Desktop shell: Tauri
-   UI: React + TypeScript + Vite
-   Package manager: pnpm workspace
-   Persistence: SQLite with explicit migrations
-   Unit/integration testing: Vitest
-   UI testing: React Testing Library
-   E2E: Playwright
-   Property/invariant testing: fast-check where valuable
-   Styling/component foundation: Tailwind + shadcn/ui/Base UI + Lucide

The game is offline-first and must launch as a desktop application
without requiring a hosted backend.

# 3. Architectural Principles

1.  **Domain/simulation packages do not depend on React or Tauri.**
2.  **SQLite persistence is explicit and transactionally safe.**
3.  **World truth is authoritative; player knowledge is a separate
    model.**
4.  **All simulation randomness is derived from explicit deterministic
    RNG streams/seeds.**
5.  **Simulation-visible behavior should emit structured Events.**
6.  **Derived values such as Combat Effectiveness and control pressure
    are recalculable from authoritative state where practical.**
7.  **Exact tuning values belong in configuration, not scattered
    constants.**
8.  **No sub-cell tactical coordinates in MVP1.**

# 4. High-Level Architecture

``` text
React UI / Read Models
        ↓ commands / queries
Application Layer
        ↓
Domain + Simulation
        ↓
Repositories / SQLite

Simulation:
AdvanceTime
  ↓ 15-minute ticks
Mission Execution
  ↓
Movement / Observation / Secure / Hold effects
  ↓
Contact + Detection
  ↓
Intel Updates + Engagements
  ↓
Combat
  ↓
Casualties / Effectiveness / Detachment
  ↓
Control
  ↓
Events / Decision Points / Interrupt Evaluation
```

Inventory, recovery, training, production, and other time-based systems
plug into the same tick orchestrator as their MVP stories are
implemented.

# 5. Core Domain Model

Suggested core aggregates/entities:

``` text
Campaign
Country
Region
Sector
OperationalCell
Person
Formation
FormationMembership
ItemType / ItemModel
MilitaryInventoryEntry
EquipmentAssignment
Company / ProductLine / WorkOrder
Directive
Operation
Mission
ExecutionCommand
DecisionPoint
IntelFact
Engagement
CombatState (if engagement persists across ticks)
Event
Report
```

Stable IDs are required for all persistent identities. Every entity is
campaign-scoped unless explicitly configuration/catalog data.

## Person search contract (PERS-01-T02)

The native person repository accepts composable filters with whitelisted fields
and operators. Combine filters with AND; category selections within a filter use
OR. Numeric/date bounds are inclusive. Support literal name substring search,
category membership, numeric/date/derived-age ranges and absence of active wounds.
Campaign scope is mandatory; all statuses are included unless explicitly filtered.
Age uses the campaign clock, including the Person birthday convention. Results
use stable binary Person ID ordering with bounded keyset pagination; a page has a
consistent read snapshot, while later pages reflect later committed changes.
No arbitrary SQL fields/operators cross the boundary. Assignment filters arrive
with PERS-02-T03; no placeholder assignment state is introduced here.

Person records include nullable `deathAt` (`death_at` in SQLite), in authoritative
campaign minutes. A recorded death requires dead health status and lies between birth
and the last record update; retained military service cannot start after death.
Null means unknown, including preexisting killed records; migration 0006 does not invent dates. Presentation formats the recorded
date using the campaign calendar. Saved campaign upgrades remain the separate
SAVE migration workflow; ordinary load never silently rewrites an older save.

## Personnel roster bridge and route state (PERS-01-T03)

The search_personnel Tauri command reads an existing compatible selected save
through the native persistence boundary, checks campaign identity and adds mandatory
player-country ownership filtering for both list and detail reads. Caller filters
cannot widen that scope. Without a player country the roster is empty. Reads never
migrate, seed or reset saves. Native work runs on the blocking worker pool.

Roster transport uses validated filter DTOs, a sort field/direction and zero-based
page; pages contain 25 rows. SQL sorts the entire filtered result before pagination,
with stable ID tie-breaking. Unlike the generic ID-keyset search API, the roster
uses bounded offset pages for direct Back restoration; concurrent changes can alter
later pages. React stores applied filters/sort/page in the personnel hash route,
with an encoded optional Person ID for detail. It ignores stale asynchronous results
on navigation/campaign changes and never treats displayed rows as authoritative state.
The shared table delegates column-header sorting to the backend for this roster.
Initial entry loads the view; query refreshes retain the last displayed rows until
the latest result arrives. Refresh errors retain rows with an explicit error/retry.
Campaign or person-detail navigation resets that presentation snapshot.

## Population-to-person persistence boundary

GRID-03 stores anonymous civilian counts by campaign/cell. The later recruitment
command atomically decrements eligible population and inserts the corresponding
Person records using explicit seeded generation; reject insufficient population
and roll back both sides on failure. Retries must not duplicate recruits or debit
population twice. Individually recorded former personnel remain persistent and
must not also be included in anonymous counts. Person identity is separate from
optional military service through composition (PERS-01-T05), preserving existing
IDs and search behavior.
The standalone recruit factory does not debit population and must be wrapped by
the future recruitment command for live gameplay.

## Shared Person and later career/qualification integration

PERS-01-T05 migrates the original Person record into shared identity/life data and
an optional linked MilitaryService record, preserving stable IDs, citizenship,
birth dates, attributes and existing military data. Do not add a speculative class
hierarchy or implement civilian professions. Search/read models must distinguish
people with no service from former service members and retain campaign/visibility
boundaries. Civilian casualties must not need placeholder ranks or career tracks.

PERS-01-T05 composition contract: Person owns identity, citizenship, birthday,
attributes, experience, healthStatus (healthy/wounded/recovering/dead/unknown),
wound severity, deathAt and record timestamps. Optional MilitaryService owns
serving country, rank, enlisted/officer track, transitional training stage,
joinedAt and nullable separationReason (retired/discharged). Absence means no
recorded military service; separation or death makes retained service former.
Current service requires a service record, no separation and a living person.
Health and service remain independent: retirement history survives later injury
or death. The legacy personnel status is a read projection: death first, then
separation, then health (healthy displays available).

Migration 7 splits existing records without changing IDs or generating people.
Available maps to healthy; wounded/recovering retain health; killed maps to dead.
Retired/discharged health maps to unknown rather than inventing healthy status.
Unknown death dates remain null. New civilian records need no rank, track or
joinedAt. Record creation may precede military entry. Repository search includes
people without service and supports none/current/former service-state filters;
the existing Personnel UI remains scoped to the player's serving-country records.
Migration catalog execution is tested separately from the later SAVE-01-T05
player-facing upgrade flow; normal loading still does not rewrite older saves.

PERS-02-T03 consumes completed-certificate evidence through an explicit qualification
boundary. Assignment tests may attach person- and campaign-scoped mock certificates
to ready soldiers. Missing evidence fails qualification; training_stage is not a
certificate substitute. Mocks are test fixtures, not client-supplied authority or
persisted claims about existing soldiers. Production integration must use an
authoritative provider and must not default to granting qualifications.
TRAIN-01-T07 introduces immutable earned-certificate records, keyed by stable ID and
uniquely scoped to campaign/person/course. Each record retains earned campaign time
and provenance. An earned certificate is completed evidence; enrollment, attempts and
credited progress remain separate course records in TRAIN-01-T01. This permits future
course retakes without erasing the original qualification. Awards are trusted native
repository operations, never frontend qualification flags. The assignment provider
reads certificates within the same transaction; command-rank eligibility remains denied
until PERS-03 supplies its policy. No certificate is inferred from legacy training_stage.
Explicit development fixtures may author earned certificates through the same validated
API. Migration adds an empty certificate table and preserves prior people/assignments.
TRAIN-01 owns certificate persistence and awards, as well as per-person, per-course
enrollment, progress, credited progress and interruptions. It will implement the
same evidence boundary used by assignment tests. Required certificates become the source
of qualification; migrate/remove or derive the foundation training_stage field to
avoid competing writable truths. Legacy qualified records must not silently invent
completed courses: define supported migration/fixture mapping before conversion.

A shared backend eligibility policy combines completed Basic Training certification
with current service, health and assignment requirements. Both deployable search
and assignment commands use it; certificate-only search intentionally does not imply
availability. Enrollment/partial progress cannot satisfy certification. Define
additional command-role requirements in the owning rank/assignment configuration.

### Assigning an unassigned person to a battalion

PERS-02-T10 lists battalions containing a compatible vacant team billet for the
selected current unassigned person. The desktop supplies save/campaign/person and
selected battalion IDs; serving country is derived from the save's player country.
Submission reevaluates eligibility and vacancy under the same immediate transaction
as the existing assignment command, selecting the first eligible billet in stable
ID order. It records ordinary assignment history and never advances time. Missing,
foreign, occupied or stale destinations fail without transferring existing assignments.
The modal closes after a successful commit and refreshes the authoritative organization;
search and expansion state remain local. No certificate or command-rank override is added.

### Personnel assignment boundary (PERS-02-T03)

The native assignment service takes a campaign/country/person, target persistent
billet (or none to release), expected previous billet and a causal reason. Schema 10
stores one current primary assignment per person and one occupant per billet.
Transactions atomically release/assign, update the command billet's formation leader
projection and append immutable assignment history at the authoritative campaign time.
Stale expectations, occupied slots, scope mismatches, unavailable people and failed
qualification checks reject without changing the prior assignment, even when callers
catch an error inside a larger transaction. Repeating an unchanged valid assignment
does not append history. Personnel transfers retain person and billet IDs.

`AssignmentQualifications` is a trusted application-owned evidence boundary:
`has_completed_certificate` must attest completed person/campaign-specific evidence;
`eligible_command_rank` checks the typed NCO/officer category. Missing/error evidence
never authorizes an assignment. TRAIN supplies production certificate evidence and
PERS-03 supplies production rank configuration; no permissive production implementation
or frontend-supplied qualification flags are provided here. Integrators must evaluate
evidence from the same authoritative transaction snapshot as the assignment. Tests
use explicit mock evidence, including complete and incomplete certificate examples.
No training_stage fallback, automatic certificate migration or training simulation
is introduced by assignment. Availability and career track are read from stored people.

Training-purpose recruit billets accept enlisted and officer trainees without requiring
the certificate they are there to earn; program/track enrollment matching and facility
capacity remain TRAIN-01. Operational billets require Basic Training plus their stored
template requirements. Existing service must be current and healthy. Injury, separation
or eligibility-changing service updates must release assignments in the same transaction
first; automatic injury/replacement behavior belongs to the owning simulation tickets.

Person search supports direct-formation assignment and unassigned filters. Bounded
person-scoped assignment history is available separately; it is not yet the general
HIST event feed. Legacy formations/leaders are preserved without guessed assignments;
legacy command must be released before the person enters the billet system. Billet
definitions cannot be edited in place to change occupied roles. Explicit reorganization
and adoption remain future work. No Tauri command or new player screen is added here.

HIST-02-T05 atomically records civilian losses, debits anonymous population and
creates seeded permanent casualty identities linked to the causal incident. Existing
named people reuse their IDs; retries must not duplicate deaths/people or population
debits. The later read model groups visible casualties without discarding individual
records. Career records may be absent; do not manufacture biographies or service.
Casualty determination and visibility rules require explicit kickoff decisions.

## Person and recruit foundation (PERS-01-T01)

The implemented foundation uses one campaign-scoped Person model for enlisted/officer recruits and qualified
personnel. Persist citizenship separately from serving-country ownership, birth
date (derive age from campaign date), rank reference, career track, training stage,
availability, active wound severity, experience and game-time timestamps. The six
attributes are Marksmanship, Fieldcraft, Fitness, Discipline, Technical and
Leadership, each constrained to 0-100. Health is status/wound data, not hit points.
Use Minor/Major/Severe wound severity; retain historical wounds through HIST events.

A reusable explicit-seeded recruit factory generates low-biased attributes with
occasional relative strengths. Validate bounds, reproducibility and distribution
behavior with deterministic tests; no uncontrolled randomness. Keep generation
parameters centralized for tuning. Training progression remains TRAIN-01.

Initial recruit-v1 tuning independently samples each attribute: 90% uniformly
0-10, 10% uniformly 11-30. Streams are keyed by root seed, generation version,
campaign ID, person ID and attribute, making batch ordering irrelevant. Identity,
birth date and rank are caller-supplied; this is not world population generation.
Birth dates are whole days since 1970-01-01; person timestamps use whole campaign
minutes. Feb 29 birthdays age on March 1 in non-leap years. Experience is a
nonnegative safe integer; its gain formula remains future work. Citizenship and
serving-country references must both exist in the same campaign. Rank IDs remain
opaque configuration references until PERS-03. Health status and active wound severity
must agree; former-person records cannot be deleted through normal SQL mutations.
Migration 5 adds Person without generating personnel in existing campaigns.

TRAIN-01 persists course identity, attempts/interruption state and furthest credited
progress separately from current enrollment progress. Repeating a credited segment
awards zero duplicate gains. Completion produces a certificate, and recovery queues
cleared trainees for eligible class capacity without losing previous attributes.
Restarting the schedule is MVP-safe; matching a class's progress is optional.

Formation purpose (training/operational) and assignment eligibility belong to
PERS-02; do not embed a placeholder formation in Person. TRAIN-01 separates program
attribute development from graduation thresholds, tracks enlisted/officer training,
and uses normal assignment boundaries for graduation/transfers. Availability never
implicitly graduates or de-qualifies a person. Exact rank catalogs, qualification
rules and recovery probabilities remain in their later owning tickets.

## Personnel attribute progression boundary

Practice-based attribute gains belong to domain/simulation policy, with persistence
through application transactions and causal history. The frontend must not award
stats. Training and practical activities must use agreed development rules without
silently coupling attribute gains to rank promotion. Any stochastic gain must use
explicit seeded randomness; identical inputs must reproduce the same result.
PERS-04-T01 defines activity credit, progression tuning and how the existing
experience field relates to attribute development before implementation is scoped.
The existing no-duplicate-training-credit rule remains in force.

## Formation persistence contract (PERS-02-T01)

Formation is a campaign/country-owned identity with a name, kind (squad, platoon,
company or battalion), purpose (training or operational), nullable parent and
leader references, and explicit target personnel/child counts. Child links are
stored once on the child. Only adjacent hierarchy levels in the same country,
campaign and purpose may link; every level may be a root. Strict descending kinds
also exclude cycles. The optional generic container is deferred until required.
Targets are configuration snapshots, not actual roster counts or hard capacity
limits; do not silently refill losses or derive authoritative strength from them.
The domain exports the initial infantry defaults described in the GDD; persistence
stores explicit targets so later default changes cannot rewrite an existing army.

Construction validates an optional leader against a healthy, current military
service in the same campaign/country. A leader may be absent. Rank/qualification,
billet uniqueness, appointment commands and causal appointment history remain
PERS-02-T03/PERS-03 work. Clear a leader reference before making that person
unavailable or changing their service country; SQLite guards both directions.

Location is a reserved nullable cell reference, constrained to null in this
foundation because persistent Cell identity is GRID-01-T01. GRID-01-T03 will add
the validated foreign key, primary-base starting location and movement progress.
Do not use a sector as a substitute cell or store unvalidated cell IDs. This is a
scaffolding boundary, not a playable formation's eventual location behavior.

Schema version 8 adds the formation table without changing existing personnel or
geography. Repository insertion joins the caller's transaction; reads are scoped
by campaign and country with stable ID ordering. Hierarchy mutation is described
below; person assignments, aggregation and UI remain their own PERS-02 tickets.

### Formation summary read model (PERS-02-T04)

The formation overview and single-panel drill-down consume the authoritative military read model, including the saved player-country name (null if no player country exists). Formation-kind display labels are frontend presentation data; persisted identifiers remain unchanged. Selected formation, search and return context are local presentation state, never persisted as campaign truth. The selected roster is derived from direct assignments plus all descendant formation IDs, independently of navigation search; no duplicate person records or additional database queries are needed. Formation navigation does not issue simulation commands or change assignment eligibility. Keep the drill-down view mounted while showing person details to retain interaction context.

PERS-02-T05 exposes a read-only Military Organization transport through the selected
compatible save and its player country, never a client-supplied country selector.
Read formation summaries and lightweight current-service personnel/assignment rows
in one snapshot. Local search filters that snapshot on each keystroke and reveals
ancestor paths without altering staffing totals or issuing per-character SQL queries.
Expanded rows and search belong to the page; person navigation preserves those controls
and scroll/focus. Former service is excluded from organization and Awaiting Assignment.
The latter is a derived group over null assignment references, not a fake formation.
History links into retained person browsing. Existing Personnel links remain compatible
but Personnel is removed from core navigation. Assignments use the battalion command
described below; playable scenario generation and bulk/performance tuning remain their
own work.
New Campaign and the development-only military fixture use a shared starting-roster builder with
catalog-generated operational formations and an assigned nine-person recruit squad.
It creates 100 healthy personnel (80 enlisted privates and 20 second
lieutenants), each with an authored Basic Training award; trainees receive none.
Both the fixture and New Campaign fill compatible team vacancies in stable
person/billet order using the production assignment service and persisted
certificate evidence. Only automated assignment tests create an unassigned variant. Officers remain in Awaiting
Assignment while officer command eligibility is deferred. Recruit assignments use the production command and transaction-scoped certificate
reader, with command-rank eligibility still denied;
this does not replace the future playable scenario generator.

Native `formation_summaries(campaign, country)` returns stable-ID-ordered summaries
from a single read snapshot, or the caller's transaction context. It batches formation
and direct billet/assignment reads, then rolls each direct contribution up the parent
chain exactly once per ancestor. No roster cache, per-node SQL query or duplicate
authoritative personnel list is stored. Cycle and missing-parent checks fail explicitly.

Each summary carries formation identity, own leader/location, immediate and descendant
formation counts, and direct/total assigned personnel, slots, vacancies, command slots
and vacant command slots. Staffing status is Unknown, NoPositions, Empty, Understaffed
or Full; it is not combat readiness. Inventory is explicitly Unavailable. Location
remains the formation's own nullable field, never inferred from subordinate locations.
Legacy target numbers are retained as configuration, not interpreted as billets;
missing template definitions make capacity/vacancy/command totals unknown through
ancestors. Assigned counts include only actual assignment records, not extra leader
references. Reparenting and personnel transfers are reflected on the next read.
PERS-02-T05 owns the player screen/transport; inventory integration remains INV-02.

### Hierarchy mutation contract (PERS-02-T02)

Reparenting is one command for attach, transfer and detach (`parentId = null`).
It is scoped by campaign/country and requires the expected previous parent, rejecting
stale requests rather than silently overwriting newer organization. Requesting the
current parent with a matching expectation is a no-op. A duplicate old transfer
request is stale after the first transfer, rather than a second mutation.

The pure domain service validates an entire scoped hierarchy, including unique IDs,
parent references, cycles and the established formation structure. Unchanged leader
references do not require loading Person records for an organizational edit. It returns a new
immutable hierarchy and a change receipt. Native repository operations update the
single authoritative child `parent_id` inside an immediate transaction; old/new
parent membership is derived from that link, not duplicated lists. Descendants,
leader, name, targets and identity are unchanged. SQL constraints remain authoritative
for native writes. Both standalone and caller-owned transaction APIs are available.

The receipt contains formation ID and previous/new parent IDs, plus whether a change
occurred. Durable causal event append remains HIST-01 integration: this foundation
does not add a second history store or a player-facing command before that system.
No schema change, person assignments, map movement, disbandment or UI is added.

### Organization template and billet boundary (planned)

Keep echelon (`kind` today), a closed military-type enum, and training/operational
purpose distinct. Do not rename the existing kind values to infantry or derive
military type by parsing a display name. Type and organization-template identity
are separate: several templates can serve one type/echelon. Only implement agreed
supported types, with equivalent domain/native validation and persistence checks.

Templates define immediate child-template references/counts and direct billet
specifications. Validate references, recursive cycles, echelon/type/purpose
compatibility and billet requirements before instantiation. Compatibility policy
must permit explicitly approved specialized children without requiring identical
types throughout a subtree. Keep hierarchy policy centralized rather than adding
new hard-coded traversal implementations for each echelon.

Instantiation creates stable formation and billet identities transactionally;
it does not recruit people or allocate inventory. Billets belong to formations;
assignments reference people separately and enforce eligibility/uniqueness through
the personnel assignment boundary. Direct headquarters billets must remain
possible; aggregation counts direct personnel plus descendants without duplication.
Equipment requirements are specifications, not authoritative inventory allocations.

Persist the instantiated organization and sufficient template provenance so save/
load and later default/template changes cannot reshape an existing army. Choose
revision/snapshot representation and existing-save backfill in the implementation
ticket before migration. Templates are creation blueprints, not live inherited
state. Child overrides and reorganization must validate the actual resulting
structure; existing hierarchy moves must also enforce the new compatibility rules.
Reorganization is a separate explicit transaction that must resolve displaced
assignments/equipment/children and preserve identities/history; no cascading
replacement on a type or template edit.

Schema 8 introduced targets and parent links. Schema 9 adds template snapshots and
billets under PERS-02-T09, following the catalog and compatibility decisions from
PERS-02-T08. PERS-02-T03 will consume those billets for personnel assignments.
Additional echelons require deliberate enum/policy/schema/test changes; the shared
formation model is extensible, not an already arbitrary-depth configuration API.
Player template editing and reorganization commands remain deferred pending design.

### Leadership eligibility in templates (planned)

Initial infantry leader billets require enlisted NCOs at team/squad level and
commissioned officers at platoon/company/battalion level. Represent eligibility as
a validated billet requirement, not a check against a display title. Keep existing
enlisted/officer career tracks; derive NCO eligibility from rank configuration,
not a third career track or a separately editable person flag. Career track alone
cannot establish rank or training eligibility. PERS-03-T01 owns the shared rank
classification and exact compatibility policy consumed by assignment commands.
The template contract records these requirements before implementation; current
schema 8 leader checks do not yet enforce them. Acting succession is now planned separately under PERS-03-T05; it changes duty,
not permanent rank, and does not weaken regular appointment requirements.

The first appointment implementation keeps one direct leader billet per operational
formation. Use the GDD's US Army baseline (Sergeant/team, Staff Sergeant/squad,
Lieutenant/platoon, Captain/company, Lieutenant Colonel/battalion). Store approved
rank compatibility with billet policy in shared configuration rather than assigning
a maximum rank to a whole formation. PERS-03-T01 must explicitly settle allowed
rank ranges/exceptions; ordinal rank comparison alone does not prove eligibility.
No suitable candidate means a vacant billet, not a fallback qualification override.

Rank mutation and billet appointment are separate commands with their own causal
history. Promotion must not implicitly transfer personnel, replace leaders or alter
formation templates. Appointment must not confer a rank. Preserve existing primary
assignment uniqueness and current leader projection. Staff/deputy/support billets
and acting succession are separate scope. The current production qualification
provider continues to reject command appointments until PERS-03 implements this
policy; documenting the baseline does not enable officer assignments.

The initial operational rifle-squad course requirement is completed Basic Training;
do not add weapon-role certificate gates ahead of later training design. Use the
shared per-course certificate policy, not a role-specific qualified boolean or an
inference from legacy training stage. Leadership category/rank checks are separate
from course completion. Training slots admit uncertified recruits; any student
leadership designation is distinct from operational appointment eligibility.
Role and equipment are independent: a leader carrying a rifle still occupies the
leader billet. Neither rank comparison nor equipment assignment silently changes
who holds that billet.

Training squad templates provide nine trainee billets. Student leadership is a duty
of an existing trainee, not another billet/person or an operational NCO appointment.
Instructor assignments reference regular enlisted NCOs separately from trainee
positions and enrollment counts. Do not introduce a drill-sergeant qualification,
career track or entity for MVP. The training system owns staffing counts and effects;
template instantiation must not invent an instructor or assume a staffing ratio.

The initial catalog uses infantry as its military type. Operational rifle templates
chain battalion/company/platoon/squad/team; the enlisted recruit squad is a training
leaf with nine direct billets. Validate allowed child relationships per template
and purpose, not a universal requirement for squads to contain teams. Operational
teams require squad parents; higher supported levels retain standalone capability.
Authoring-guide examples define counts, invalid links and compatible transfers.
Exact officer-course structures and instructor staffing remain TRAIN-owned.

### Template implementation contract (PERS-02-T09)

The shared catalog is `packages/domain/src/formation/catalog.json`. TypeScript
imports it and native Rust embeds the same file; Serde/serde_json provide strict
native decoding, alongside matching domain checks. JSON is selected here because
both existing runtimes consume it without a second content source or an authoring
service. It is content, not a runtime code generator. Unknown fields/values,
invalid counts, missing references, incompatible edges and recursive definitions
reject before creation. Per-field counts/revisions are bounded to 1..10000 and one
creation is limited to 10000 combined formation/billet records.

Schema 9 permits operational teams under squads and stores immutable per-formation
template snapshots plus persistent vacant billets. The snapshot owns military type,
revision, child compatibility and billet requirements. Native FormationRecord stays
a structural record; `formation_template` and `formation_billets` retrieve its content
and positions. New target_personnel values count direct billets, not descendants;
legacy target fields retain their original meaning/values until explicit adoption.

Existing formations retain IDs, names, parent links, leaders and targets. No template,
team, billet, assignment or qualification is guessed for them. Template and legacy
hierarchies cannot be mixed by a transfer; a future explicit adoption/reorganization
command is needed. Existing save-load compatibility policy is unchanged: this ticket
adds an explicit migration, not the automatic player save-upgrade workflow.

Native creation validates and expands before writing, then uses a savepoint within
the caller transaction so a caught error cannot leave half a tree. Default creation
uses the embedded catalog; a transaction API accepts validated authored catalogs.
Previously used template ID/revision content is immutable within the database;
changed content requires a new revision. `children` defines default creation quantities; `compatibleChildren` independently
defines accepted child IDs/revisions, including alternatives that are not created
by default. Existing parent snapshots determine accepted child revisions. Compatible transfers preserve IDs/billets; teams cannot detach to
standalone roots. Changing catalog files never edits existing instances.

The caller supplies a new root ID natively; descendant/billet IDs use deterministic
root-prefixed paths and remain unchanged after transfer. These IDs are opaque identity,
not a source of current parentage. Collisions reject without replacement. TypeScript
creation accepts an explicit ID supplier and returns an immutable in-memory tree.
Generated display names are provisional numbered template labels; official designation
and nickname generation remain PERS-02-T07. No personnel assignment, combat resolution,
frontend transport or player-facing creation UI is introduced by this foundation.

### Static template authoring contract (planned)

Content is authored as validated definitions consumed by generic systems. English
worksheets describe the content to create; they do not prescribe a file format,
automatic converter or authoring UI. Select the catalog representation during
PERS-02-T09 to fit the existing TypeScript/native boundaries, validation, packaging,
and save compatibility. JSON was illustrative, not an approved technology decision.
Keep one authoritative, reviewable content source rather than separately maintained
frontend and native catalogs. No runtime prose parser or LLM dependency is required.

Distinguish content definitions from campaign instances. An authored weapon definition
makes a weapon type available to applicable systems; it does not give a country free
weapons. A formation template similarly makes an organization available for creation,
without spawning troops. Adding content with existing properties/behaviors should be
an authoring change; adding a new mechanic still requires code and tests. Weapon
fields and combat formulas belong to their equipment/combat tickets, not this one.

Validate stable template IDs/revisions, known enum and role/qualification/equipment
references, counts, child-reference cycles and allowed parent/child compositions.
Reject unknown capabilities rather than silently treating them as infantry. The
native creation boundary must validate catalog data; frontend-only validation is
insufficient. Avoid independent TypeScript and Rust copies of template content.

Another composition using supported types, roles and requirements should be a data
addition with catalog validation, not new formation-specific code. Adding a new
military type still extends its closed enum and relevant compatibility constraints;
new simulated behavior requires domain implementation/tests. Data cannot confer
transport, medical or other unsupported capabilities by naming them.

Infantry teams become persistent CombatElements beneath squads, not presentation-only
labels. Select the concrete representation and schema migration in PERS-02-T09;
existing schema 8 still supports only squad through battalion. Preserve stable IDs
and explicit child/billet compatibility. Player command validation rejects direct
team orders; squad commands apply through their teams. No sub-cell positions are
introduced. Other combat-element types require explicit future design.


### Reorganization eligibility boundary

T11 interim exception: the current starter military, before authoritative
location/deployment exists, is treated as undeployed and co-located for formation
creation and enlisted transfers. This is an explicit temporary workflow, not a
general inference that unknown location means eligibility. Located formations
are excluded until real location/deployment checks replace this policy. No map
or movement implementation is required for this ticket. Preview who fits and why
others remain; confirmation revalidates assignments and vacancies. Transfer all
eligible selections in stable ID order, leave rejected people in place and report
the result. Unexpected errors roll back all writes. Every successful transfer
records old/new assignment, campaign time and reason. Creating a battalion makes
only its empty template hierarchy, never personnel or equipment. Official naming
allocation remains T13; this ticket uses provisional system-generated labels.


Player organization commands must validate authoritative deployment eligibility
for source, destination and affected descendants; UI disabling alone is not an
authorization boundary. Reject changes affecting deployed formations and recheck
eligibility transactionally alongside capacity, qualifications and stale-assignment
checks. This is a shared application/domain policy for human and AI commands.
Playable formations retain authoritative physical location independently of
deployment status, including while undeployed. Creation uses an explicit starting
cell or the country's Primary Base as already specified by the movement contract.
Current nullable location scaffolding does not represent intended locationless
gameplay. Organization mutations preserve physical location; being undeployed is
not proof of co-location. Deployment state ownership and location compatibility must be
resolved in their implementation tickets rather than guessed from absent location
data. Existing assignment APIs do not yet implement a deployment model; this is
an accepted requirement for integration, not a claim of current enforcement.

### Future formation naming and history boundary

Stable formation IDs remain independent of human-readable names. Later naming
work must distinguish generated official designations from optional nicknames and
record earned-name provenance through history. Use branch-appropriate US military
naming conventions; designation numbers do not encode deployment order or require
a sequence of earlier units of the same specialization. Numbering must not be
computed from the current active formation count; allocation is scoped to the country's service branch for top-level designations
and to the parent for subordinate labels. Allocation must persist independently
of active counts, retain retired numbers and occur transactionally. On transfer, keep a non-conflicting local designation; otherwise allocate the
next available destination designation only for the incoming formation. Commit
parent change, allocation and dated rename history atomically. Child local names
and all stable IDs remain unchanged; ancestor paths are derived. Existing display
names must be preserved during migration rather than parsed as authoritative
allocation state. See [formation naming specification](../design/formation_naming.md)
for the initial templates, allocation and migration contract. Any randomized
name selection must be seeded and reproducible.

Disbandment is intended to retain a queryable historical identity, not delete a
formation or break references to its past. Lifecycle state, archival queries,
reconstitution and disposition of personnel, equipment and child
formations need an explicit design. The current name field and stable ID support
future migration, but there is no naming generator or disbandment command today.
Nicknames remain optional and independent of official designations. Future earned
names or insignia should reference their causal historical events and persist
the chosen result; do not regenerate identity on reads or require external image
generation to load a campaign. No asset generator is introduced by this design.

## Country persistence contract (WORLD-02-T01)

Country has stable `id`, `campaignId`, `name`, `controller` (player or AI),
optional `governmentId` and `procurementBalanceMinor`. Its side ID is its own
country ID, derived rather than independently mutable. A campaign may have at
most one player-controlled country in storage; a playable scenario must assign
exactly one. Empty campaign construction may temporarily have none.

The common world currency uses 100 minor units per unit. Balances are signed
64-bit minor-unit integers: TypeScript bigint and SQLite INTEGER/Rust i64.
Negative balances are valid and preserve room for a post-MVP loan system.
Loan contracts, interest and repayment scheduling are not part of MVP.
No floating-point money or currency conversion is
introduced. Future transport must encode these integers as decimal strings.

The government link is a data relationship, separate from the UI navigation
link to the Government page. Every playable country has a leader, implemented
with Government/Leader in GOV-01-T01. Until those entities exist, country records
reserve a nullable government ID; no dangling non-null reference is accepted.
The later government migration must establish campaign-scoped referential
integrity before enabling that relationship. This is staged construction, not
a gameplay rule allowing leaderless countries.

Country insertion requires a caller-owned transaction. Identity and campaign
ownership cannot change. Reads require campaign scope and deterministic ID
ordering. WORLD-02-T01 adds storage, not balance-changing gameplay commands or
a new frontend bridge. Save-file upgrades remain explicit under the existing
compatibility policy; loading older saves does not silently migrate them.

# 6. Geography Model

## Region and sector storage (WORLD-02-T02)

A country layout stores campaign/country IDs and positive integer region
columns/rows and sector columns/rows. Defaults for test construction are 2x2
regions and 3x3 sectors per region. Dimensions are explicit persisted data,
not global bounds. Each dimension supports 1 through 2^32-1; callers must avoid
materializing huge grids. This ticket stores explicitly supplied records and
does not automatically generate a full country at campaign creation.

Region stores stable id, campaignId, countryId, name and zero-based column/row
within its country layout. Sector stores stable id, campaignId, regionId, name
and zero-based column/row within its region. Coordinates describe geography,
not sub-cell tactical positions. IDs and coordinates provide graph-node
metadata; allowed movement edges remain WORLD-02-T04's responsibility and
must not be inferred simply from adjacent squares.

Composite foreign keys enforce campaign-scoped parents. Coordinate pairs are
unique within each parent and must fit the persisted layout. Layout dimensions,
IDs, parentage and coordinates are immutable after insertion. Names are labels;
control is not stored in these geographical records. Sparse/partially built
layouts are valid during construction; fixture completeness is checked by the
owning scenario. Nonempty parents cannot be deleted while children reference them.

The repository inserts through the caller's transaction and reads a whole
country hierarchy from one SQLite snapshot, in row/column/ID order. A missing
or differently scoped layout returns no hierarchy. Domain validation independently
rejects invalid parents, coordinates, duplicate IDs and overlapping positions.
Schema migration 4 adds these tables without generating geography or changing
existing country balances; save upgrades remain explicit.



`OperationalCell` is the lowest authoritative spatial unit.

Minimum fields:

``` text
OperationalCell
- id
- campaignId
- sectorId
- terrain: forest | open-terrain | urban-area
- infrastructure: road | bridge | factory | airfield | port | base | null
- movementCost / terrain metadata
- defensivePreparation state
```

Cell metadata is layered, not an exclusive TERRAIN/INFRASTRUCTURE union.
`createCellMetadata` validates one required terrain and an optional single
infrastructure value, normalizing omitted infrastructure to null and returning
an immutable record. Stable lower-case IDs are configuration values, not display
labels. Unknown values, extra fields, arrays/multiple infrastructure entries,
and legacy classification/featureType input are rejected rather than discarded.

All declared terrain/infrastructure combinations are representable at this stage;
no undocumented compatibility or simulation modifiers are inferred. The metadata
contains no independently controllable children, IDs, state or sub-targets.
WORLD-02-T03 owns the catalog and validation only; GRID-01-T01 owns cell identity,
sector linkage and persistence. No save migration is needed for this metadata-only
ticket. Future consumers must validate metadata at their application/storage boundary.

### Planned facility footprints and geographical validation

GRID-02 extends the initial catalog with water/shore and navigability metadata
and adds a campaign-scoped Facility identity with explicit member-cell references.
A facility footprint consists of edge-connected cells with the same infrastructure
type; cells cannot belong to multiple infrastructure facilities. Membership is
explicit and validated, never inferred solely from matching neighboring types.
Facilities and members must share campaign scope. Cross-sector footprint geometry
requires a common adjacency representation; settle that contract before implementation.

Facility-level control is a derived summary of authoritative member-cell control,
not another independently mutable capture state. Loss/capture of one member never
flips other members. Knowledge-filtered presentation must preserve the distinction
between known partial control and actual full-footprint control. Urban terrain can
remain continuous without inventing multiple infrastructure slots or city sub-targets.

Planned City identity groups explicitly associated connected urban cells;
country capital designation references that city. City membership is separate
from infrastructure Facility membership, allowing an urban cell to belong to a
city and contain one port/base feature. Persist campaign-scoped memberships and
country landmark references; validate capital/city and Primary Base/facility
references without deriving identities from touching terrain alone. City control
remains derived from member cells. GRID-02-T05 owns these geographic identities
and designations; detailed ownership/capture behavior requires clarification there.

Water/shore representation must distinguish the agreed beach and cliff coastal
situations without imposing beach as a universal port substrate. Ports on urban
waterfront cells are valid candidates when navigable-water access and the other
placement requirements pass. Decide whether coastal properties use terrain values
or additional edge metadata in GRID-02-T01 before changing the schema.

Placement validation belongs at scenario-generation/import and future mutation
boundaries. It must reject landlocked ports, urban areas on water, and bridges
without water spans and usable land approaches. The current structural metadata
constructor remains separate: accepting a terrain/feature pair does not certify
its geographical placement. Deterministic traversal eligibility and costs consume
terrain, infrastructure and explicit connections; visual adjacency alone never
creates a traversable route. These rules feed the existing movement/contact
pipeline without inventing combat formulas in a catalog ticket.

GRID-02 owns the future representation, validation and route restrictions;
CTRL-01-T04 owns partial-control summaries and regression scenarios;
MAP-01-T04 owns footprint presentation. Before implementation clarify navigable
water, detailed placement/orientation rules, force traversal capabilities and
facility functionality under partial control. No facility table, water enum or
save migration is added by WORLD-02-T03.

Connections are explicit graph edges between cells.

### Geography connections (WORLD-02-T04)

An immutable in-memory graph describes one campaign and one level (`cell` or
`sector`). Nodes have stable IDs and campaign/level references plus integer
row/column positions in one shared coordinate frame for that graph. These are
geographic grid positions, not tactical sub-cell coordinates. Existing local
region/sector coordinates must be translated by the caller before composing a
graph across parent boundaries; this ticket does not invent a cells-per-sector
scale or country placement algorithm. Cell identity/persistence remains GRID-01-T01.

Each explicitly allowed connection links distinct existing nodes whose Manhattan
distance is exactly one. Diagonal, distant, self, duplicate/reversed duplicate,
missing-endpoint, overlapping-position and mixed campaign/level graphs are rejected.
Connections are bidirectional, never implicitly created from proximity. Sector
connectivity does not create a cell crossing automatically; each graph is queried
independently. Explicit valid boundary connections may cross countries within the
same campaign; movement eligibility is distinct from territorial ownership.

Neighbor results are sorted by stable ID using ordinal string comparison, not
locale. Unweighted breadth-first routing returns a minimum-hop path with this
stable tie-break, independent of input order. Equal endpoints return one node;
valid disconnected endpoints return null; unknown endpoints are errors. Paths
contain every intermediate node, so diagonal targets cannot skip blocked corners.
This is topology-only routing: terrain/capability/cost integration belongs to
GRID-01-T04 and GRID-02-T04. There is no movement command, save migration or new UI.


A formation has one authoritative current cell when stationary. A moving
formation can additionally store:

``` text
MovementProgress
- fromCellId
- toCellId
- progress 0..1
- startedAtGameTime
```

`progress` must not be interpreted as a tactical coordinate.

# 7. Simulation Time

## 7.1 Clock

**Campaign calendar (player decision):** Persist calendar date/time, with
2005-01-01 00:00 as the initial development default. Treat it as campaign
time independent of the host computer's clock and timezone. Keep the
starting date configurable and avoid a modern-era-only validation rule so
future starting-year/era selection can support historical campaigns.
Historical calendar conventions and era-specific gameplay are deferred;
this decision does not add those systems to WORLD-01-T01.

**Initial campaign storage contract (WORLD-01-T01):** Represent campaign time
as signed whole minutes from 1970-01-01 00:00 on a timezone-independent
proleptic Gregorian timeline. Negative values permit historical dates;
restrict values to the JavaScript Date range (±144,000,000,000 minutes) for
lossless later presentation. The default 2005-01-01 date is configuration,
not a lower bound. WORLD-03-T01 provides pure single-tick clock advancement;
transactional advancement remains WORLD-03-T02.

Use an authoritative campaign game timestamp with a fixed **15-minute
tick duration**.

``` text
SIMULATION_TICK_MINUTES = 15
```

A 24-hour horizon is 96 ticks.

The single-tick domain clock consumes an explicit valid Campaign and returns a
new immutable Campaign with gameTimeMinutes increased by exactly 15. It preserves
all other campaign fields, does not mutate the input, and neither reads the host
clock nor draws randomness. Existing whole-minute timestamps need not be aligned
to a quarter hour; advancement adds 15 without rounding. Missing/invalid current
time or overflow beyond the supported calendar range fails before a result is
published. The application orchestrator owns transaction boundaries, events and
persistence; this pure clock does not write SQLite or expose a UI command.

## 7.2 AdvanceTime Application Command

Replace the old conceptual `AdvanceDay` boundary with:

``` text
AdvanceTime(campaignId, horizon)
```

The application command opens an advancement transaction/checkpoint
strategy and executes ticks until:

``` text
currentTime >= requestedHorizon
OR interruptRequested == true
OR unrecoverable invariant/error
```

WORLD-03-T02 accepts a duration in whole 15-minute ticks (zero is an inspection-only
request). It computes a fixed target from the initially loaded campaign. The
TypeScript application shell uses the domain clock and submits each transition
to a native repository operation that validates the expected campaign identity,
version and prior timestamp inside an immediate SQLite transaction. A stale
request fails rather than overwriting another advancement. The current shell
commits only campaign time; adding gameplay state requires extending the atomic
tick write set before those phases are enabled, not separate per-system commits.

Interruption is checked before each tick and after each successful commit. A
post-commit interrupt takes precedence over horizon completion. Failure returns
an explicit failed result with the last acknowledged committed campaign and
per-tick trace; it never reports a rejected transition as committed. Transport
failures can leave commit acknowledgement uncertain: reload the save before
retrying. The trace is an in-memory diagnostic, not persisted causal history;
durable events and RNG checkpoints arrive with their owning systems. A shared
command instance rejects overlapping requests; SQLite expected-time validation
also protects against separate instances. No open transaction crosses the Tauri
bridge and no database transaction remains open between ticks.

## 7.3 Tick Result

Each tick returns/records a result such as:

``` text
TickResult
- startTime
- endTime
- emittedEventIds
- createdDecisionPointIds
- significanceScore / interruptFlags
- invariantResults
```

Do not require the player to acknowledge every tick.

## 7.4 Interrupt Policy

Hard interrupt:

-   unresolved Decision Point that requires player authority;
-   simulation failure/invariant violation.

Soft/material interrupt:

-   significant event or burst of operational activity crosses
    configured threshold.

Exact significance scoring is intentionally deferred. The event model
must contain enough metadata to support it.

# 8. Directive, Operation, Mission, Command Domain

## 8.1 Hierarchy

``` text
Directive 1..* Operation
Operation 1..* Mission
Mission 1..* ExecutionCommand
```

An Operation is a living workspace. It does not require a phase state
machine in MVP1.

## 8.2 Mission

Suggested state:

``` text
DRAFT
ACTIVE
COMPLETED
CANCELLED
BLOCKED
```

A Mission references one primary assigned formation for MVP execution.
Multi-formation operations are expressed through multiple concurrent
Missions.

## 8.3 ExecutionCommand

Command type enum:

``` text
MOVE
OBSERVE
SECURE
HOLD
```

Commands are ordered by `sequenceIndex` and execute sequentially for the
assigned formation.

Suggested shared fields:

``` text
ExecutionCommand
- id
- missionId
- sequenceIndex
- type
- status
- startedAtGameTime
- completedAtGameTime
- targetCellId?
- effort?
- contactPosture?
- intelThreshold?
- secureApproach?
```

Do not create a separate engine implementation per Mission type. Mission
templates create these Command records.

## 8.4 Contact Posture

``` text
AVOID
OPPORTUNISTIC
AGGRESSIVE
```

Validation:

-   MOVE: AVOID \| OPPORTUNISTIC
-   OBSERVE: AVOID \| OPPORTUNISTIC
-   SECURE: OPPORTUNISTIC \| AGGRESSIVE
-   HOLD: OPPORTUNISTIC \| AGGRESSIVE

Posture is consumed by Contact and Combat continuation behavior. It must
never be implemented as a flat rule limiting how many enemy attacks can
affect the unit.

## 8.5 Secure Approach

Working enum:

``` text
CAUTIOUS
BALANCED
FORCEFUL
```

It modifies SECURE progress/exposure/contact generation rather than
combat willingness.

# 9. Mission Execution Coordinator

For each active Mission:

1.  find the first non-completed Command;
2.  validate that the formation can currently execute it;
3.  invoke the appropriate shared system behavior for the current tick;
4.  update Command progress/status;
5.  if completed, allow the next Command to become active on a
    later/same tick only according to explicit coordinator rules;
6.  if execution becomes impossible and requires authority, create a
    Decision Point rather than silently rewriting the Mission.

Combat/contact alone does not imply Command failure. The governing test
is whether the formation remains capable of executing the current
Command.

# 10. Movement System

An order may name a region, sector or cell, but execution follows a validated
cell path. The orders layer resolves broad destinations and validates proposed
routes and player waypoints against traversal rules and available knowledge.
Destination selection and redirection during a partially completed movement leg
must be clarified in OPS-02 before implementation; never silently discard progress
or teleport a group to a new route's first cell.

Creation assigns an explicit authoritative cell location: an explicitly supplied
starting cell, otherwise the country's designated Primary Base cell. Save/load
preserves that assignment and later movement progress. Subsequent orders start
from current authoritative position, never reapply the creation default. This
contract applies to an orderable soldier group without fixing hierarchy levels.

Responsibilities:

-   validate cell adjacency/route;
-   consume movement progress according to formation/terrain/time;
-   update movement leg/progress;
-   emit movement events;
-   complete MOVE when destination is reached.

Movement must not directly alter territorial control.

Forced combat displacement can update formation location through a
specific displacement result/service without fabricating a player-issued
MOVE command.

# 11. Detection and Knowledge

## 11.1 Shared Detection Function

Implement detection as a reusable simulation function/service, not as
OBSERVE-only logic.

Conceptual signature:

``` text
resolveDetection(observer, subject, context, rng) -> DetectionResult
```

Context can include:

-   cell terrain;
-   current commands;
-   OBSERVE effort;
-   SECURE approach;
-   HOLD preparation/activity;
-   stealth/detection capability when later modeled;
-   time/weather when later modeled.

## 11.2 Detection Result

``` text
DetectionResult
- detected: boolean
- observerId
- subjectId
- estimatedType/strength details
- confidence
- source
- timestamp
- initiative/surprise metadata if relevant
```

Successful detection is offered to the Knowledge/Intel updater
regardless of whether it came from OBSERVE, MOVE, HOLD, SECURE, or
Contact.

## 11.3 IntelFact

Suggested structure:

``` text
IntelFact
- id
- campaignId
- observerSideId
- subjectRef / locationRef
- informationType
- estimatedValue/range
- confidence
- source
- observedAt
- lastUpdatedAt
```

The UI queries IntelFacts/read models rather than raw hostile world
state.

## 11.4 OBSERVE and Intel Threshold

OBSERVE repeatedly attempts detection/discovery during ticks and
accumulates hidden discovered Intel Value against a hidden cell total.
The player sees progress only through permitted read-model abstractions;
hidden totals are never exposed.

# 12. Contact System

Contact is responsible for turning co-located/relevant opposing
lower-level units into zero or more potential engagements.

## 12.1 Encounter Generation

Per relevant cell/tick:

``` text
1. collect eligible opposing teams
2. calculate/generate N potential encounters
3. distribute/select eligible teams among those encounter candidates
4. resolve detection independently for each side in each candidate
5. update knowledge for detections
6. evaluate engagement behavior for aware sides
7. create Engagement records/events for candidates that become combat
```

The exact `N` formula is configurable/tunable. MVP implementation may
begin with a simple seeded function of team counts, command activity,
terrain, and random variance.

A team should not be duplicated into incompatible simultaneous
engagements within the same resolution slice unless the combat model
explicitly supports that later.

## 12.2 Engagement Viability

Conceptual function:

``` text
calculateEngagementViability(sideView, encounterContext) -> score/band
```

It must use the acting side's available knowledge/observations rather
than omniscient hostile state.

Possible inputs:

-   apparent friendly strength;
-   estimated enemy strength;
-   readiness;
-   terrain/defensive preparation;
-   known support;
-   detection/initiative advantage.

Posture maps viability to behavior:

``` text
AVOID          -> normally avoid/detach
OPPORTUNISTIC  -> engage clearly favorable encounters
AGGRESSIVE     -> engage favorable and some uncertain encounters
```

All postures can refuse obviously suicidal voluntary engagements.

## 12.3 One-Sided Detection

When only one side detects the other:

-   only the detecting side receives the corresponding Intel update;
-   the detecting side can choose whether to initiate;
-   if it initiates, the Engagement carries surprise/initiative context
    into Combat;
-   the unaware side's AVOID posture cannot prevent an attack it has not
    detected, though it affects behavior after awareness/contact begins.

# 13. Combat System

Combat operates on `Engagement` participants supplied by Contact.

It must **not** recalculate a formation-wide participation percentage
based solely on posture.

## 13.1 Engagement

Suggested state:

``` text
Engagement
- id
- campaignId
- cellId
- participantCombatElementIds by side
- startedAt
- status
- contactContext (detection/initiative/surprise)
```

Multiple Engagements may exist in the same cell at the same time
involving different teams from the same parent formations.

### Consolidation and leadership contract

Successful Contact links sharing a participant belong to one active Engagement in
the same cell. Merge intersecting participant sets before resolution, preserve causal
references to prior engagements and count each person/equipment assignment once.
Do not resolve pairwise copies of the same enemy or multiply firing/ammunition budgets.
Aggregate actual participating capability without a whole-squad multiplier. Global
supply debits are transactional and deterministic; no local ammo store is implied.

Leader participation is derived from temporary team attachment or all remaining
capable teams being engaged. Require a nonempty capable-team set for the latter.
Attach a direct squad leader to at most one team role, retaining command; derive one
combat participant ID, never a cloned person or a second primary assignment. Model
relief explicitly. Leader fire and casualty exposure follow participation together.

Leadership changes perceived viability through seeded error, never hidden truth or
raw combat bonuses. Squad coordination may affect support response timing/reliability,
not Contact success. Reassess after exchanges; no cohesion/morale state is added.
Acting succession uses available candidates, rank policy then Leadership then a stable
ID tie-break. Release the old active duty and fill the vacated team duty atomically;
retain rank and causal history. Exact rank mapping belongs to PERS-03. Zero-survivor,
isolated-leader and engagement-splitting behavior remain explicit implementation
kickoff questions; do not infer invulnerability or unlimited capability from omissions.

## 13.2 Combat Tick

For each active Engagement:

``` text
1. load participating teams/soldiers/equipment/current state
2. calculate effective combat/fire effect for each side
3. generate casualty/hit opportunities independently for each side
4. assign opportunities to actual opposing participating soldiers
5. resolve wound/kill severity
6. persist casualties and state changes
7. recalculate Combat Effectiveness
8. evaluate continue vs detach/self-preservation behavior
9. resolve detach attempt or forced displacement if applicable
10. keep Engagement active or close it
11. emit events
```

No single "winner roll" should create casualties after the fact.
Outcomes emerge from persistent losses/degradation/detachment.

## 13.3 Combat Effectiveness

Implement as a derived/calculated value from available properties.
Initial MVP inputs can be deliberately small, e.g.:

``` text
combat-capable personnel
weapon/equipment capability
ammo availability
readiness
suppression (only if separately required; no MVP cohesion/morale state)
```

Do not block the engine on a perfect formula. Keep weights/configuration
centralized and scenario-tested.

## 13.4 Continue / Detach

Each combat tick evaluates capability plus posture-driven willingness.

-   AVOID prefers preservation and attempts detachment readily.
-   OPPORTUNISTIC accepts moderate degradation when the fight remains
    worthwhile.
-   AGGRESSIVE accepts greater risk/loss but still respects a
    self-preservation floor.

Detachment success may depend on encounter context, relative capability,
terrain, mobility, initiative, and randomness. Exact formula is
deferred.

A trapped unit may fail to detach and continue fighting.
Surrender/final-stand depth is not required for the first slice unless
tests expose a logical need.

# 14. Casualty and Recovery System

Combat creates persistent soldier casualties.

Suggested person availability states may include:

``` text
AVAILABLE
WOUNDED
RECOVERING
DISCHARGED
KILLED
```

A wound stores severity/recovery timing sufficient for the recovery
system to process later ticks.

When recovery succeeds, the soldier returns to the military-wide
available personnel/replacement pool. Replacement assignment chooses an
appropriate open billet. Previous-unit preference is deferred.

# 15. Control System

MVP control is cell-level only.

Conceptual calculation:

``` text
friendlyControlPressure
opposingControlPressure
↓ compare dominance
FRIENDLY | CONTESTED | ENEMY
```

Exact pressure formula and dominance threshold are configuration/tuning.

Inputs can include:

-   capable formations/squads present;
-   HOLD activity and defensive preparation;
-   SECURE progress/activity;
-   combat degradation/displacement;
-   terrain modifiers when useful.

MOVE and OBSERVE do not directly establish control merely by presence.

SECURE actively increases offensive control pressure/progress. HOLD
establishes and maintains defensive control presence.

Control recomputes from world truth. Player-facing map control comes
from Knowledge/read models and may be stale or uncertain.

# 16. Military-Wide Inventory

MVP1 uses a single campaign/side-wide military inventory.

Suggested model:

``` text
MilitaryInventoryEntry
- campaignId
- militarySideId
- itemModelId
- quantityAvailable
- quantityReserved/assigned if needed
```

Persistent equipment assignments can reference formations/persons
separately.

Core invariants:

-   purchase/production adds explicit quantity;
-   assignment cannot create quantity;
-   consumption/loss explicitly subtracts quantity or assigned stock;
-   quantities never become negative;
-   all mutations are transactional and auditable through Events/ledger
    entries where practical.

There is no MVP requirement to answer where a consumable is physically
stored or how it reaches a formation. Local depots, routes, shipments,
trucks, and encirclement supply are deferred.

## Soldier loadout boundary (planned)

Persistent equipment assignments are authoritative. A loadout projects optional
single primary-weapon/helmet/body-armor/clothing assignments and multiple validated
special items. Definitions specify slot compatibility, quantity limits and use.
Do not separately edit weapon-role/protection/load fields that can contradict the
assigned equipment. Qualification policy and equipment availability remain separate.

Consume food/ammunition through an application/domain supply boundary backed by
military-wide inventory for MVP. Future personal/squad stores would require explicit
ownership, transfer/resupply conservation and migrations; no such local inventories
are created now. Keep required loadout equipment distinct from issued equipment and
from consumable expenditure. Validate concurrency and shortages transactionally.

# 17. Procurement and Production

Companies/ProductLines/WorkOrders may remain part of MVP1 economic
origin.

A simple purchase path is:

``` text
funds validation
↓
supplier available inventory allocation
↓
shortage creates FIFO WorkOrder if enabled
↓
production progresses over ticks
↓
completed/delivered quantity enters MilitaryInventory
```

Spatial commercial shipping is not required for the MVP core loop.

# 18. Events and History

Every material simulation change should emit a structured Event.

Minimum event fields:

``` text
Event
- id
- campaignId
- gameTime
- type
- subject/entity references
- cellId/operationId/missionId where relevant
- visibility/reportability metadata
- significance
- payload
```

Events support:

-   Mission Timeline;
-   Operation History;
-   Inbox/Reports;
-   player Knowledge updates where appropriate;
-   In Memoriam/person history;
-   simulation interrupt evaluation;
-   deterministic replay/debug traces.

Do not use UI prose as the source of truth. Reports are derived from
structured events and knowledge.

## Personnel history persistence contract

The player-facing Health Report projects current health/recovery and retained wound
events. The display name does not change event ownership or add another source of truth.


Retain the stable campaign-scoped Person record after retirement, discharge or
death. Citizenship is distinct from the country whose military the person serves.
Birth date is authoritative; derive age from campaign time, never the system clock.
Career and wound history use structured, persistent events linked to Person ID;
current status/active wound data must not replace or erase past wound records.
Joining, assignment changes, promotion, casualties, recovery and leaving service
record game time, relevant references and reasons/outcomes when known. Append
material history atomically with the corresponding state mutation through HIST-01;
HIST-02 projects the chronological career and accumulated wound record. Save/load
preserves these records. Archive/detail queries respect visibility and include
former personnel rather than filtering them out as inactive. Do not introduce a
second prose-only history store or require full event-sourced state reconstruction.

# 19. Decision Points

`DecisionPoint` is created when a meaningful situation requires player
authority or the active Command cannot continue coherently.

Suggested fields:

``` text
DecisionPoint
- id
- campaignId
- operationId?
- missionId?
- formationId?
- createdAt
- reasonType
- relatedEventIds
- recommendedMissionDraft?
- resolvedAt?
```

Creation requests a hard simulation interrupt.

No separate Emergency Order execution hierarchy is required.

# 20. Application Commands and Read Models

Important application commands/read paths include:

``` text
CreateCampaign
AdvanceTime
CreateOperation
CreateMission
ActivateMission
CancelMission
ResolveDecisionPoint
PromotePerson
AssignPersonToFormation
PurchaseItems
AssignEquipment
```

Read models should include:

``` text
StrategicMapView
OperationWorkspaceView
MissionDetailView
FormationDetailView
PersonnelDetailView
MilitaryInventoryView
ProcurementView
InboxView
TimelineView
```

Read models must respect player Knowledge for hostile information.

# 21. Persistence and Transactions

SQLite is authoritative persistent storage.

**Save-file ownership (player decision):** Support multiple separate save
files, with exactly one campaign per save file. Campaign persistence must
enforce this boundary; do not store several campaigns in one save database.

**Campaign record (WORLD-01-T01):** Store stable ID, display name, root seed,
game-time minutes, positive save-schema version, simulation-version label,
and status. Initially the only supported status is `active`; future lifecycle
states require explicit rules and migration. Domain records live in the
TypeScript domain package; native persistence exposes a storage record and
transaction-scoped repository methods, not SQL or connection handles.
Persist unsigned 64-bit seeds as canonical decimal TEXT because SQLite
INTEGER is signed. A singleton slot enforces at most one campaign in each
save database; an empty migrated database may contain none until creation.
Campaign ID and root seed cannot be changed in place. Schema migrations
preserve an existing campaign and update its saved schema version atomically.
Simulation-version compatibility checks and save-file selection remain in
the later campaign-loading ticket.

**Campaign creation (WORLD-01-T02):** The TypeScript application command
normalizes blank names to `New Campaign`, validates explicit seeds and builds
the domain record. Inject ID, seed and wall-clock providers; the desktop
adapter uses Web Crypto for IDs/generated unsigned 64-bit seeds. This entropy
initializes a campaign only; subsequent simulation randomness remains seeded.
The installed native migration catalog supplies the schema version; the
initial simulation compatibility label is `simulation-v1` (loading policy
remains WORLD-01-T03). Creation time affects the filename, not simulation time.

A narrow Tauri adapter transports seeds as decimal strings. Native persistence
reserves a new file exclusively and applies migrations. The metadata-only
`campaign_save::create` remains available for minimal scenarios/tests. The desktop
New Campaign command calls `new_campaign::create`, inserting metadata, placeholder
country records, the fixed starter roster, certificates, formations and initial
assignments in one transaction through shared repository APIs. Dates derive from
the supplied campaign time; IDs remain stable within each separate campaign save.
The shared builder also creates the automatically assigned development fixture. Any setup
failure rolls back and removes the newly reserved file; loads never invoke setup.
Only a committed record is returned. This interim roster does not implement GEN-01
map/government/equipment generation, seeded variation or country selection. Existing paths are
never opened for replacement; ordinary creation failure cleans up only the
newly reserved file. A process crash can leave an incomplete file, which must
not be considered a usable campaign by future loading code. Filenames use
`campaign-<UTC creation timestamp>-<UUID>.sqlite`, with Windows-safe timestamp
separators. The display name is not a filesystem path. Development saves live
in `saves/` beside the configured development database; packaged saves live in
the Tauri application-local-data `saves/` directory. Creating a save does not
select a global active campaign or replace the development database.

**Loading and saving (WORLD-01-T03):** List local campaign files with metadata
or a per-file error, so one damaged save does not hide healthy saves. Listing is always read-only. The initial loading implementation never creates
a campaign file, changes campaign data, migrates, repairs or resets a save. Initially accept
only the installed schema version with validated migration history and the
application's supported simulation label; reject incompatible or incomplete
saves with actionable errors. SAVE-01-T05 must extend the application load workflow before MVP1/release:

- Declare supported source schema and simulation versions explicitly. Listing
  remains read-only; selection initiates upgrade for supported older saves.
- Use the existing ordered migration runner behind the persistence boundary.
  Preserve a consistent, recoverable original backup before changing the save.
- Apply upgrades atomically and validate migration history, schema/simulation
  metadata and domain invariants before exposing the campaign to the session.
  Failure or interruption must not publish partially upgraded playable state;
  preserve the original or provide a verified recovery path from its backup.
- Preserve campaign identity, seed and existing world/progress data. Each
  migration owns required transformations, defaults and semantic compatibility;
  adding tables is not sufficient evidence that an old campaign can resume.
- Reject unsupported and future formats without mutation. Surface progress and
  actionable recovery errors through the application/UI; never reset a save.
- Test supported prior fixtures, successful continuation, injected failures and
  recovery, and verify the workflow in the offline packaged release smoke suite.

This extends initial exact-version loading; it does not require upgrades during
listing or route player saves through development database commands.

The application session retains only the selected filename and stable campaign
ID, not authoritative campaign state. Failed loads preserve that selection.
Save targets the selected existing file and verifies its identity and versions.
Because mutations already commit to SQLite, Save performs a durability barrier
(checkpoint pending WAL data and sync the current file) and returns fresh
metadata. It does not accept frontend state for overwriting the database, create
a new file, change campaign time/seed/identity, or introduce manual-only saving.
Load/save operations within one session cannot overlap; callers receive an
actionable busy error. The UI and active-world loading remain later tickets.

Rules:

-   every schema change has a migration and migration test;
-   material application commands use explicit transactions;
-   simulation advancement must not leave a half-applied tick;
-   an interrupt is a normal committed result, not a rollback condition;
-   invariant failure should prevent committing invalid state;
-   save schema and simulation version are persisted on Campaign.

A practical implementation may commit each 15-minute tick
transactionally rather than holding one 24-hour transaction open. The
`AdvanceTime` command then orchestrates a sequence of committed ticks
and can stop cleanly after any tick.

## Full-world persistence contract (planned MVP)

Persist authoritative world state behind repository boundaries, including cell
metadata, explicit connections, facilities/membership, per-cell control, formations,
personnel, civilian presence, inventory, orders and any ongoing simulation state.
Cell occupants are references to campaign-scoped entities/populations, not UI-owned
objects or duplicated copies embedded in map projections. Enforce valid cell and
campaign references; loading cannot silently drop unrecognized or invalid occupants.

GRID-01-T05 persists explicit connections and reloads the validated graph; it must
not regenerate edges from positions or terrain. GRID-01-T03 and OPS-02-T01 already
own military location and movement progress; preserve those responsibilities.
GRID-03-T01 owns civilian presence persistence after its representation is agreed.

Restore a consistent committed simulation boundary, including current game time,
active commands/engagement continuation and sufficient RNG stream state or defined
replay position to continue deterministically. A root seed alone is not enough to
resume progressed randomness. Rebuild derived caches/read models from restored
truth, while preserving authoritative Knowledge/history rather than revealing or
regenerating them. Save failure follows existing transaction/recovery semantics;
no partial mixture of simulation times may be presented as a valid restored world.

SAVE-01-T04 verifies a populated-world round-trip and deterministic continuation
against an uninterrupted control run: connections, unit/civilian presence, resource
state, orders and applicable ongoing engagements survive. Corrupt/incompatible
state produces an actionable error instead of a silent reset. This is future
integration coverage; WORLD-02-T04 remains an in-memory connection model with no
new save schema or civilian gameplay implementation.

## Playable generation integration (GEN-01, planned MVP)

The agreed generator configuration describes one island split into two countries,
each with coastline and a shared land border. Validation requires each country
to have a capital city reference, Primary Base reference, an airfield, an
ocean-accessible port and usable land connections among starting facilities.
Reuse GRID-02 city/facility identities and placement rules, preserving all
references in the published campaign save. GEN-01-T01 must settle minimum footprint
sizes and the land traversal capability used to validate initial reachability.
Reject unsatisfied minima through the existing bounded generation failure path;
never publish a partially valid playable world or silently remove a requirement.

Application-owned generation composes existing domain services and persistence
repositories to build exactly two countries and a valid, playable starting world.
A versioned generation configuration specifies dimensions, placement constraints,
government profiles and starting-resource templates; it must not encode a new
simulation engine. Required geography, government/relationship state, formations,
people, equipment, funds and resources are validated before entering gameplay.

Use explicit seeded RNG with deterministic generation-stage streams/IDs. Same
seed, generation version and configuration produce the same gameplay world;
real file timestamps/UUIDs are not part of that equality. Persist generation
version/configuration provenance and the full generated state. Load restores
stored state and does not rerun generation, even if generator algorithms change.

Build and validate before publishing a playable save. Failures/cancellation must
not leave a partial world presented as a valid campaign, overwrite an existing
save, or consume an unbounded retry loop. Define bounded constraint-resolution
attempts and actionable failures in GEN-01-T01; creation uses one transactional
publication boundary. No generated world mutation occurs merely because the
player inspects or selects a country.

Generation previews must not assign two player controllers or reveal enemy world
truth during gameplay. Country selection finalizes exactly one player controller
and one AI controller through application commands before entering Home. Decide
preview persistence/cancellation and allowed country-summary fields in the owning
UI ticket. Until GEN-01-T05, creation uses the fixed starting military and
placeholder countries described above, with no country-selection preview.

Government differences use existing leader tendencies and Directive services;
initial bilateral relationship and a bounded ceasefire use campaign-scoped
GOV-03 state and normal time/events/command eligibility. Define ceasefire duration,
triggers, expiry and order handling before implementation; no hard-coded forced
combat or fabricated ceasefire duration is authorized by this plan.

GEN-01 tests retain handcrafted fixtures alongside generated-world seed sweeps,
invariants, failure/rollback checks and both player choices. Validate conflict and
peacetime loops, route viability, inventory conservation and no knowledge leaks.
Generation is an MVP completion dependency, not a replacement for existing
focused simulation regression scenarios or performance-only synthetic generators.

# 22. Deterministic RNG

All simulation randomness must come from an explicit RNG service derived
from the Campaign root seed plus stable context.

Useful stream keys can include:

``` text
campaignId
gameTime
systemName
cellId
engagementId
entityId
```

The same scenario seed and inputs must reproduce the same simulation
results.

# 23. Tick Pipeline

Initial recommended tick ordering:

``` text
1. load/validate campaign tick context
2. production/training/recovery time progression as implemented
3. Mission Execution: MOVE / OBSERVE / SECURE / HOLD progress
4. shared detection/intel opportunities generated by command activity
5. Contact encounter generation + detection + engagement decisions
6. Combat resolution for active/new Engagements
7. casualty/equipment/inventory effects persist
8. Control recomputation
9. Mission/Command completion/impossibility evaluation
10. reports/Decision Points/event significance evaluation
11. global invariants
12. commit tick
13. decide continue vs interrupt
```

Exact sub-order can change if implementation proves a causality problem.
Any change should be protected by scenario regression tests.

# 24. UI Architecture

Online campaign storage and shared-seed browsing are post-MVP features;
MVP1 retains local SQLite saves and offline startup. Future remote storage
must retain campaign state as well as its root seed and must not use the
seed as a unique campaign identifier. Server technology, accounts and sync
policy remain future design work, not requirements for the local load screen.

**Initial campaign shell (player decision):** Every application startup opens
the title screen without automatically resuming a campaign. The title screen
exposes New Campaign, Load Campaign and Quit; the in-campaign Settings screen exposes current campaign information and Save. Other options/settings are not
part of this initial title-screen ticket. WORLD-01-T03 owns the application
and persistence behavior consumed by WORLD-01-T04's UI. Save updates the current campaign file rather than creating a checkpoint/copy; SQLite already persists committed mutations. New Campaign has its own title-screen action and optional name/seed form.
The current foundation flow enters Home after creation or loading. GEN-01-T05 will add generation and country selection before Home for new campaigns; loads restore the stored selected country. The in-campaign Settings screen exposes Quit to title screen as UI navigation; it must not invoke native application exit. Only title-screen Quit invokes native exit. QA must cover create, save, quit, reopen and load, including
state preservation and actionable errors. Do not invent a browser-only
replacement for the native save or quit behavior.

Primary screens:

-   Campaign start/load
-   Strategic Map
-   Operations workspace
-   Mission form / Command queue
-   Formation/personnel detail
-   Military Inventory / Procurement
-   Inbox / Reports
-   History / In Memoriam
-   Simulation Lab (dev-only)

The primary Advance Time action opens a live advancement screen without a
required duration picker. Display committed clock progress and knowledge-filtered
events on the left, with current-state overview on the right. Pause/Resume and
Stop stay responsive; requests take effect at an atomic tick boundary. Internal
horizons/batches do not make the player workflow a blind 24-hour jump. Preserve
the section 31 lifecycle and review/auto-continue semantics.

Publish committed progress incrementally through the application boundary. Do not
wait for the final multi-tick result to populate the screen, or display tentative
writes from a tick that may roll back. Presentation must neither drive simulation
time nor fabricate event precision; source event/report timestamps and knowledge
control what can be displayed. WORLD-03-T04 adds an optional committed-progress observer to the application
shell and connects a clock-only advancement screen. One click starts an internal
24-hour batch without a duration picker. Stop waits for an in-flight tick, then
returns Home with acknowledged progress. At batch completion the foundation screen
shows a review and explicit Continue action; automatic countdown, Pause/Resume,
Decision Point producers and the full timeline/overview remain TIME-01/CMD work.
No fictional gameplay events are presented. Save/load/create/quit cannot overlap
advancement through the shared desktop service; unmount requests a stop. The UI
shows last confirmed time on failure and reloads before subsequent advancement.

# 25. Testing Strategy

## 25.1 Scenario Library

Named deterministic scenarios are a first-class development tool.

### Developer scenario-to-save workflow

Scenario definitions live in the existing `packages/scenarios/src` package; a growing
scenario such as `peaceful-small-army` may use its own directory there. Its setup
composes the campaign, countries, geography, personnel, formations, assignments and
other required initial state. The scenario owns the composition; shared builders
and production application/repository APIs own valid entity creation and persistence.
Extract reusable setup from backend tests where useful, but keep test assertions,
negative fixtures and qualification mocks outside the loadable-save path. Avoid
another scenario-only implementation of gameplay or direct SQL fixture shortcuts.

PERS-02-T06 introduces the root command
`corepack pnpm scenario:generate peaceful-small-army --seed 12345`, with optional
`--config <json-file>` country configuration. Resolve the registered definition, construct against the current schema and
rules, validate declared requirements/references, and publish a fresh independent
campaign save. Print its identity and path; existing saves must never be overwritten
and failed generation must not leave a loadable partial campaign. The TypeScript scenario registry uses shared seeded RNG/person factories to build
a versioned JSON plan. A dedicated native `mm-scenario` CLI validates its supported
capabilities and country/person counts, then calls the existing new-file transaction
boundary and repositories. Export UUID/timestamp identify the save only; they do not
influence generated content. Schema 12 adds optional immutable `scenario_origin`
metadata with definition ID/version, seed, country configuration and capability
declarations; existing saves gain no invented origin. SQLite remains native and
Rust unit-test modules are not imported as runtime code.

PeacefulSmallArmy defaults to two country configurations, each with three infantry
battalions, 600 enlisted graduates, 40 officers and nine recruits. Configurable
country identity/controller/funds and population/formation counts are validated
before export; exactly one controller is the player. Population size does not
implicitly enlarge formation capacity. Use ordinary persistent certificate and
assignment APIs; unplaceable people remain unassigned. Include fixed country/region/
sector geography only; actual operational cells and formation positions remain GRID.
The scenario definition must declare unsupported governments, diplomacy, combat,
equipment and other not-yet-populated systems; peaceful means no authored active
orders/fighting, not an implemented diplomatic treaty.

Follow-up inspection reads expose supported person data, real earned certificates
and existing personnel_assignment_history. Transfers record history in the same
transaction as the assignment, independently of the history UI. Checkbox transfer
commands must revalidate each selected person's authoritative current assignment;
batch atomicity is an explicit kickoff decision, not a frontend assumption. Country
inspection is a separate read contract under the initial perfect-knowledge phase;
player management commands retain their country ownership restrictions. Do not
weaken current personnel reads merely to expose enemy rosters. No geographic marker
may be synthesized from a formation with an unset location.

Definitions and builders are the maintained source, not checked-in binary saves.
Grow them with implemented systems while retaining small focused test fixtures.
Record scenario ID/version and seed for reproduction; fixed inputs reproduce authored
content, while repeated exports receive separate save identities. A generated save
loads through ordinary Load Campaign and uses normal save/continue behavior. Real
persisted qualification evidence is required for assigned operational personnel;
TRAIN owns that implementation, and mocks remain acceptable in isolated tests only.
PeacefulSmallArmy first exercises the available Military/Personnel systems; SCEN-01
later validates complete playable-loop requirements and scripts. An incomplete fixture
must not be advertised as a full-game scenario.

A scenario definition supplies initial state and optional deterministic scripted
triggers. Playable definitions instantiate complete campaigns through the normal
application/persistence boundary and execute through the shared simulation tick
pipeline. Focused test fixtures may supply only a subsystem; declare required
capabilities explicitly and do not present incomplete fixtures as playable.
There must be no parallel scenario-only implementation of combat, supply,
government or save/load behavior.

Script actions invoke the same validated application/domain commands as ordinary
controllers, including government Directive issuance. Scripts may alter when a
situation is introduced but cannot bypass invariants or force simulated outcomes.
Trigger processing uses simulation time/state and explicit seeded randomness,
never wall-clock timing. Record causal events for scripted actions. Persist the
scenario identity/version, trigger progress and any RNG continuation state so
save/load neither repeats a consumed trigger nor loses a pending one. Specify
phase ordering, simultaneous-trigger ordering, retry/failure semantics and
conflicts with natural AI or an active Directive before implementing the runner.

WORLD-02-T05 supplies geography-only BorderCrisis data. Playable campaign
instantiation, scripted triggers and a scenario picker are later SCEN-01 work;
the existing synchronous test harness is not a second gameplay engine.

Required early scenarios should include:

-   empty world/time smoke;
-   movement between connected cells;
-   hidden enemy detection;
-   one-sided detection/ambush;
-   both sides avoid;
-   one side seeks contact, other detaches;
-   small force refuses suicidal voluntary engagement;
-   multiple simultaneous team Engagements in one cell;
-   SECURE vs HOLD contested control;
-   heavy-casualty recovery;
-   military inventory purchase/use/persistence;
-   full vertical slice.

## 25.2 Statistical Harness

Exact tuning values should be tested by repeated deterministic seed
batches. The harness should report distributions such as:

-   engagement frequency;
-   detection rate;
-   casualties by side;
-   combat duration;
-   detachment/displacement rate;
-   control outcomes;
-   ammo/resource use;
-   recovery outcomes.

A design question that can be answered by changing a formula and
rerunning scenarios is not an architecture blocker.

# 26. Core Invariants

At minimum:

1.  No entity references another campaign illegally.
2.  A person cannot be alive and killed simultaneously.
3.  A person cannot occupy incompatible active formation billets
    simultaneously.
4.  A team in an Engagement must be eligible and present in the
    relevant cell/context.
5.  A team is not duplicated into incompatible simultaneous Engagements
    in the same resolution slice.
6.  Hostile world truth never leaks directly into player read models
    without Knowledge.
7.  Inventory quantities never go negative.
8.  Material conservation holds except for explicit
    purchase/production/consumption/loss events.
9.  Command queue sequence is stable and only the appropriate Command
    executes.
10. MOVE does not directly flip control.
11. Control is derived from authoritative world state, not player
    Knowledge.
12. Same seed + same initial state + same commands reproduces the same
    result.

Personnel lifecycle checks (PERS-01-T04) consume a campaign-scoped snapshot of
real Person records and assignment references. Every active assignment requires
current military service and known healthy status (the available status projection);
wounded, recovering, retired, discharged and killed personnel
cannot occupy active positions. Historical/inactive assignments remain valid.
A person may have at most one active primary assignment. References must resolve
uniquely within the campaign; invalid snapshots report invariant ID, entity and
field path without mutating state. The assignment snapshot is a validation input,
not a persistent formation/assignment schema. PERS-02-T03 integrates these checks
with assignment commands; DAY-01-T03 integrates committed-tick checks. This QA
ticket does not enforce rank, certificate or formation compatibility ahead of those
systems.

# 27. Implementation Sequence

Recommended first playable path:

``` text
Foundation already in progress/completed
↓
SQLite test harness + deterministic RNG + scenarios
↓
Campaign + 15-minute clock + AdvanceTime
↓
OperationalCell graph
↓
Person / Squad / Formation persistence
↓
Military-wide inventory
↓
Operation / Mission / Command domain
↓
MOVE
↓
shared Detection + Intel
↓
Contact encounter generation
↓
Combat + casualties + effectiveness/detach
↓
SECURE / HOLD + Control
↓
Events / timeline / interrupts / Decision Points
↓
Strategic map + Operation/Mission UI
↓
Vertical slice + statistical tuning
```

Procurement/production can be layered once the inventory exists;
advanced logistics stays deferred.

# 28. Decisions Explicitly Deferred to Prototype/Tuning

-   encounter-count function;
-   detection equations;
-   Intel Value distributions;
-   Engagement Viability calculation;
-   surprise/initiative modifiers;
-   combat/fire equations;
-   casualty opportunity rate;
-   wound/kill severity distribution;
-   Combat Effectiveness weights;
-   detach/displacement formula;
-   control-pressure equation and dominance threshold;
-   Secure Approach multipliers;
-   terrain and defensive-preparation modifiers;
-   ammo consumption rates;
-   recovery-duration/discharge probabilities;
-   soft interrupt/significance thresholds.

These values must be centralized, deterministic under seed, and easy to
change in scenario tests.

# 29. Explicit Post-MVP Architecture

Do not build these into the core vertical slice:

-   local/unit-level supply inventories and depots;
-   shipment/convoy pathfinding and interdiction;
-   sub-cell tactical coordinates;
-   multiple independent targets per cell;
-   detailed medical evacuation/hospitals;
-   detailed stealth;
-   detailed air-sortie simulation;
-   formal Operation phase state machine;
-   Emergency Order hierarchy.

# 30. Engineering Definition of Done

A simulation feature is not Done until:

-   persistent schema/migrations exist when required;
-   unit/integration tests cover the core rule;
-   at least one named scenario exercises the behavior;
-   deterministic seed behavior is verified;
-   relevant invariants are enforced;
-   the Simulation Lab can expose the behavior where practical;
-   player-facing hostile information respects Knowledge boundaries;
-   no architecture dependency rule is violated.

# 31. Stress-Test Implementation Addendum --- 2026-09-11

This section is canonical where it conflicts with earlier sections.

## 31.1 Time Models

``` text
OperationalSchedulePolicy
- operationalStartMinute
- operationalDurationMinutes = 960
- restDurationMinutes = 480
- canProgress(commandType, gameTime)

AdvanceRequest
- id
- campaignId
- requestedUntil
- status: RUNNING | PAUSED | COMPLETED | STOPPED | INTERRUPTED
- startedAt
- stoppedAt?
```

MOVE/OBSERVE/SECURE call `canProgress`; HOLD retains position/control
presence during rest. Pause/Resume/Stop affect advancement state.
Routine Events never hard-interrupt; unresolved DecisionPoint/error
does. Auto-continue countdown is presentation state only.

## 31.2 Detection / Knowledge

``` text
DetectionResult
- detected
- observerId
- subjectId
- subjectParentFormationId?
- observedActivity?
- observedDirection?
- confidence
- source
- timestamp
- initiative/surprise?
```

Knowledge is keyed by observing side + stable `subjectId`; repeat
sightings update history/last-known state. Parent identity does not
reveal undiscovered total formation size. MVP friendly propagation is
faction-wide after tick commit. `ObserveExecutionContext` uses all
subordinate teams; `effort` changes deliberate detection-opportunity
intensity and `intelThreshold` controls completion.

## 31.3 Contact Support

``` text
CombatElementAvailabilityService.isAvailableForContact(elementId)
= combat-capable AND not in active Engagement

SupportRequest
- requestingCombatElementId
- targetCombatElementId
- parentFormationId
- viabilityBand
- requestedAt
```

Supporting teams use normal Contact to establish their own contact. No
teleport/join shortcut. Successful contacts sharing participants consolidate into
one Engagement. Shared target teams cannot duplicate
personnel/equipment/ammo/combat capability across simultaneous contacts.

## 31.4 Control

``` text
CellControlState
- controllerSideId?
- state: NEUTRAL | CONTESTED | CONTROLLED
- captureSideId?
- captureProgress: 0..1
- lastChangedAt

ControlEvaluation
- pressureBySide
- dominanceGap
- thresholdMetBySide?
- captureRate
```

`captureRate = f(dominanceGap)` is centralized/configurable/capped.
Falling below threshold removes established control. Capture cannot
progress without threshold dominance.

## 31.5 Generic Events / Incidents / Advance Projections

``` text
Event
- id
- campaignId
- gameTime
- type
- importance: ROUTINE | NOTABLE | CRITICAL
- incidentId?
- engagementId?
- operationId?
- missionId?
- commandId?
- formationId?
- squadId?
- personId?
- cellId?
- sourceEventId?
- payload

Incident
- id
- campaignId
- type
- status: ACTIVE | COMPLETED
- startedAt
- endedAt?
- primaryContextRef
- relatedEntityRefs[]
```

`IncidentTimelineProjector` groups by explicit causal identity, never
timestamp proximity alone.

``` text
AdvanceTimelineView
- ongoing[]
- recent[]

MilitaryOverviewView
- operations
- training
- personnel
- inventoryProcurement
- maintenance
```

Timeline is Event/Incident-derived history. Overview is current-state
projection. Clicking either issues Stop then navigation. Simulation
execution speed is independent of UI presentation pacing.


## Advancement ownership and presentation pacing (TIME-01 implementation contract)

The world has one authoritative clock shared by every country and subsystem;
future local time zones may affect presentation, not independent simulation time.
TIME-01-T02 moves the advancement loop into the native backend: start once,
process countries and systems in a defined deterministic order, validate and
commit each world tick atomically, then publish committed progress. Simulation
working state stays in memory; state changes and persistent reports for a tick
are saved together, not in a transaction per event. A quiet tick may only advance
time; a busy tick may produce many reports.

TIME-01-T03 consumes batched updates with bounded buffering/backpressure so the
backend cannot progress significantly beyond displayed world time. UI readiness
means an update was incorporated, not that the player read every report. Exact
transport, pacing and buffering limits require measurement during implementation.
Pause/Stop finish the in-flight tick and synchronize the displayed state before
allowing new orders; resumed advancement applies those orders to subsequent ticks.
Do not introduce speculative advancement or rollback to the displayed timestamp.
The current WORLD-03-T04 frontend-orchestrated clock shell remains transitional.
