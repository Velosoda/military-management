# MILITARY MANAGEMENT --- GAME DESIGN DOCUMENT

**Working project name:** Military Management\
**Document status:** MVP1 implementation baseline\
**Last architecture freeze:** 2026-09-11

# Document Purpose

This document defines the current MVP1 game design baseline for Military
Management. It is intentionally implementation-oriented: it records the
minimum coherent rules needed to build a playable simulation and
separates those rules from formulas that should be tuned through
scenario testing.

A design item is considered **defined enough to build** when the game
can coherently determine what happens without inventing a new subsystem.
Exact probabilities, thresholds, rates, and balance values are not
blockers unless the simulation cannot function without them.

# 1. Executive Summary

Military Management is a persistent, menu-driven military management
simulation. The player manages a national military rather than directly
controlling individual soldiers. The player creates operations, assigns
formations, issues formation-level missions, manages personnel and
equipment, buys materiel, and reacts to reports and decision points
while the simulation advances continuously.

The game deliberately avoids tactical pathfinding and physics-heavy
combat. The player commands formations; the simulation resolves what
happens to squads and soldiers underneath those orders.

The core operational hierarchy is:

``` text
Directive
  ↓
Operation
  ↓ many
Missions
  ↓ sequential
Commands
  ↓
Shared Simulation Systems
  ↓
World State + Events + Player Knowledge
```

The MVP1 low-level command vocabulary is deliberately small:

``` text
MOVE
OBSERVE
SECURE
HOLD
```

These commands are intended to behave like a small instruction set.
Mission types are reusable templates that generate command queues.

# 2. Design Pillars

1.  **Command at the right level.** The player gives meaningful military
    direction without manually moving squads around a cell.
2.  **Simulation creates the story.** Casualties, detection, failed
    assumptions, reinforcement, control changes, and recovery emerge
    from persistent state.
3.  **World truth and player knowledge are different.** Hidden forces
    remain hidden until some legitimate source discovers them.
4.  **Numbers are inspectable, not magical.** Strength, readiness,
    supply, casualties, and control arise from modeled state rather than
    opaque success scores.
5.  **A small command vocabulary should produce many behaviors.** New
    mission types should preferably compose existing commands rather
    than add bespoke simulation logic.
6.  **MVP abstractions must have a clean expansion path.** Simplified
    inventory, geography, combat, and medicine may later gain more
    spatial/logistical detail without invalidating their core
    identities.

## Explicit MVP Non-Goals

MVP1 does not require sub-cell squad coordinates, tactical pathfinding,
real-time animation, convoy routing, individual truck simulation,
detailed CASEVAC, wound locations, formal operation phases, a separate
emergency-order hierarchy, freeform natural-language plans, or a fully
modeled air war.

# 3. Player Role and Authority

The player controls the national military at a high organizational
level. The player can:

-   create and manage Operations in response to government Directives;
-   assign formations and support resources;
-   issue Missions to formations;
-   inspect generated Command queues and controls;
-   manage personnel, training, replacements, procurement, and
    inventory;
-   review operational information, reports, timelines, and casualties;
-   respond to Decision Points when normal execution can no longer
    continue coherently.

The player does **not** directly select which squad fires at which
squad. Squad-level encounters are generated and resolved by the
simulation.

# 4. Time Model

## 4.1 Simulation Tick

**Campaign calendar (player decision):** Display calendar dates and time.
Use 1 January 2005 at 00:00 as the fixed initial development starting point,
not a randomly selected date on each load. Starting years and warfare eras
may become selectable later, including the Cold War, World War I and Roman
eras. The current date is a configurable default, not a restriction to modern
warfare. Era-specific content and rules are future work.

MVP1 uses a **15-minute simulation tick**.

The tick is an internal simulation interval, not a mandatory player
interaction. A requested 24-hour advance may therefore execute up to 96
ticks.

Each tick can advance movement, observation, contact, combat, control,
recovery, production, training, and other time-dependent systems as
appropriate.

## 4.2 Continuous Advancement and Interrupts

The player clicks **Advance Time** to open the Advance Time screen directly;
choosing a duration is not a required step. The screen shows the game clock
progressing as committed ticks resolve, a live chronological event feed on the
left and a current-state overview on the right. The player follows what is
happening rather than waiting for an invisible jump followed only by a report.

**Pause** stops further advancement while keeping this screen open; **Resume**
continues. **Stop** ends the advancement session and returns Home/HQ. Controls
remain available while work proceeds; an in-flight tick finishes atomically before
pausing/stopping. Ordinary events, including casualty reports, populate the feed
without automatically halting time. Unresolved Decision Points or simulation
failure can force a stop. Sections 25.1-25.2 define the detailed interaction.

A backend horizon remains an internal processing/review boundary, not a required
player-selected jump. At such a boundary, the existing compact review and
interruptible auto-continue countdown may be used. Simulation execution speed
and presentation speed remain separate; no per-tick acknowledgement is required.

The feed can include a named soldier, unit and casualty outcome when those facts
are available to the player. Display actual recorded event/report times at their
supported precision; the example of a minute-specific casualty does not require
invented within-tick timestamps, hit locations or causes. Overview summarizes
current known state; the timeline describes changes. Reports and links remain
available after advancement stops.

# 5. World and Geography

The MVP1 geography hierarchy is:

``` text
Country
  ↓
Region
  ↓
Sector
  ↓
Operational Cell
```

## Countries, sides and currency

Each country is its own team; countries do not share a side identity. The
player controls one country. Every country has its own procurement balance
in a single shared world currency. Balances may be negative to accommodate a
future loan system well beyond MVP. Loans are not implemented in MVP; borrowing limits,
interest and bankruptcy rules are not established by this storage ticket.

Every country has a leader. The Government navigation link opens that
country's government page for interaction with its leader. Government/leader
entities and the interactive page are implemented in their later tickets;
country storage alone does not generate a playable government.

## Initial geography layout

The initial test layout is 2 columns by 2 rows of regions per country. Each
region contains 3 columns by 3 rows of sectors: 4 regions and 36 sectors per
country. These dimensions are configurable for future scenarios, not universal
world-size limits. This decision does not specify operational cells per sector.

Once generated, geographical parentage, boundaries and grid positions stay
fixed. Military control changes independently; capture does not reassign a
region to another country or a sector to another region.

## 5.1 One Cell = One Meaningful Objective

For MVP1, each Operational Cell inside a sector represents one militarily
meaningful objective. It has exactly one terrain type and may have zero or
one infrastructure feature on that terrain.

Initial terrain types are forest, open terrain and urban area. Initial
infrastructure types are road, bridge, factory, airfield, port and base.
For example, a port feature occupies one cell and has a terrain type beneath it;
a forest cell may have no infrastructure or one road. Infrastructure does
not occupy an additional cell or introduce a separately capturable target.

The whole cell is the objective and unit of movement, observation, contact,
combat and control. MVP1 does not support multiple infrastructure features
or independently controllable sub-targets in one cell. This metadata decision
does not yet implement placement validation, movement costs or combat modifiers,
and does not define the number of cells per sector.

Future versions may revisit richer cell contents without changing the MVP1
rule of one infrastructure feature at most and one objective per cell.

## Multi-cell facilities and terrain-aware placement (planned)

A named facility may span multiple edge-connected cells (up, down, left, right).
Those cells share one explicit facility identity: four port cells can be one port,
not four ports. Matching adjacent infrastructure does not automatically merge
facilities; neighboring ports may have different identities. Each member cell
still has at most one infrastructure feature and its own control state.

Capturing western port cells does not capture eastern cells where resistance
continues. Securing the entire facility requires controlling its entire footprint;
no facility-wide capture shortcut replaces cell control. Larger facilities require
forces to capture and hold multiple locations under the normal control rules;
this does not yet set a minimum troop count or require a separate formation per cell.
Continuous urban terrain can likewise span multiple cells with partial control.
A city is an explicitly identified area of connected urban cells; a country's
capital designation points to a city rather than introducing another terrain or
infrastructure type. City membership does not consume the infrastructure slot:
an urban cell may also contain a base or port. Downtown/suburb distinctions remain
a later design extension.

Water is required terrain in the planned geography expansion. Beach and cliff
represent distinct coastal situations, such as water next to beach next to inland
terrain, or water next to a cliff with land beyond. Their exact representation
and traversability must be agreed in GRID-02; adjacency does not by itself grant
passage. A port requires suitable access to navigable water, not beach terrain:
an urban waterfront can host connected cells of one port.

Terrain must constrain placement and usable routes. Ports need access to
navigable water, urban terrain must be on land, and bridges must span water with
usable land approaches. This reference crossing has land approaches above/below
and water extending left/right beneath the bridge:

``` text
Land  Land    Land
Water Bridge  Water
Land  Land    Land
```

Water representation, navigability and placement validators are planned under
GRID-02; current WORLD-02-T03 metadata deliberately does not enforce them.
Terrain-aware movement must feed movement/contact resolution, not merely map
appearance. Exact traversal costs, water/shore categories, bridge orientations
and facility operation under partial control require clarification in their
owning tickets. No additional terrain types or facility simulation are introduced
by recording this plan.

## 5.2 Position and Movement Progress

Players may order a group to a region, sector or specific cell. Broad destinations
must resolve to a reachable destination cell; the exact destination-selection
policy remains for the orders ticket. For MVP, a commander/system proposes a
route that the player can review and adjust with waypoints. A moving group may
be redirected from its actual position when the path appears unsafe. Multiple
commander-proposed alternatives are a later enhancement. Proposals must respect
available knowledge rather than reveal hidden threats.

A newly created group without another explicitly assigned starting location starts
at its country's Primary Base. Once placed, orders use its current location;
issuing another order never returns it to the base. Here, a unit means an orderable
group of soldiers, without prescribing its eventual squad/battalion hierarchy.
Primary Base designation and placement belong to the location/creation tickets;
route editing and redirection belong to the orders tickets.

Route planning uses only edge-sharing steps: up, down, left or right. Diagonal
movement is not allowed. A diagonal destination requires two permitted steps
through an intermediate cell, such as left then up. If both intermediate routes
are blocked, touching corners does not allow passage. Ordinary connections are
bidirectional; adjacent squares without an explicit allowed connection are not
traversable. Terrain restrictions and movement costs remain later work.


A formation has an authoritative cell location. While moving between
connected cells, the simulation may store fractional progress along the
movement leg. Fractional progress is not a hidden tactical coordinate
system.

# 6. Government Directives and Operations

A **Directive** is a government-level desired outcome. A Directive may
be satisfied by one or more Operations.

An **Operation** is a persistent military workspace centered on an
objective. It can contain:

-   objective and target area;
-   commander;
-   assigned formations;
-   assigned support;
-   operational information;
-   active Missions;
-   historical Missions;
-   reports;
-   Decision Points;
-   event history.

MVP1 does not require formal Operation phases. Operations evolve as the
player receives information and issues new Missions.

# 7. Missions and Commands

## 7.1 Core Rule

> An Operation has many Missions. A Mission has a sequential queue of
> Commands.

Commands are sequential **within one formation's Mission**. Concurrency
comes from different formations executing their own Missions at the same
time.

## 7.2 MOVE

**Intent:** Move a formation toward another Operational Cell.

Required inputs:

-   formation;
-   destination cell;
-   effort;
-   Contact Posture: AVOID or OPPORTUNISTIC.

Completion: the formation reaches the destination.

MOVE changes position. Merely moving through or entering a cell does not
automatically establish control.

## 7.3 OBSERVE

**Intent:** Deliberately gather information about an Operational Cell.

Required inputs:

-   formation;
-   target cell;
-   effort;
-   Intel Threshold;
-   Contact Posture: AVOID or OPPORTUNISTIC.

OBSERVE uses the same underlying detection/information mechanisms used
by incidental contact. Its distinction is intent: the formation
deliberately spends time and effort attempting to discover information.

### Intel Threshold

Discoverable facts have hidden Intel Values. The cell has a hidden total
discoverable value. The player selects an Intel Threshold representing
how much of that hidden value must be discovered before the command is
considered sufficiently complete.

The player does not see hidden totals or hidden item counts.

## 7.4 SECURE

**Intent:** Actively establish control over an Operational Cell.

Required inputs:

-   formation;
-   target cell;
-   Secure Approach;
-   Contact Posture: OPPORTUNISTIC or AGGRESSIVE.

SECURE does not include movement. The formation must be able to operate
in the target cell.

### Secure Approach

MVP1 uses three working approaches:

-   **CAUTIOUS** --- slower, more deliberate establishment of control
    with lower desired exposure;
-   **BALANCED** --- default rate/risk tradeoff;
-   **FORCEFUL** --- faster, broader establishment of control with
    greater exposure and contact risk.

Exact modifiers are tuning values.

SECURE activity increases opportunities to detect opposition because
squads are actively clearing and establishing presence. It does not
automatically reveal every enemy in the cell.

## 7.5 HOLD

**Intent:** Establish and maintain control of a cell while remaining
prepared to defend it.

Required inputs:

-   formation;
-   cell;
-   Contact Posture: OPPORTUNISTIC or AGGRESSIVE.

HOLD is persistent. It has no inherent completion condition. A Mission
can complete while its final HOLD remains the formation's current
persistent activity until relieved or superseded.

HOLD can establish control even if SECURE was never issued. SECURE is
the active takeover command; HOLD establishes and maintains control
through sustained presence and defensive posture.

## 7.6 Mission Templates

MVP1 mission types are macros that generate boilerplate command queues.

``` text
MOVE Mission
1. MOVE → Destination
2. HOLD → Destination
```

``` text
RECON Mission
1. MOVE → Target
2. OBSERVE → Target
3. MOVE → Return Position
4. HOLD → Return Position
```

``` text
ATTACK Mission
1. MOVE → Target
2. SECURE → Target
3. HOLD → Target
```

``` text
HOLD Mission
1. HOLD → Position
```

``` text
WITHDRAW Mission
1. MOVE → Withdrawal Destination
2. HOLD → Destination
```

A separate DISENGAGE command is not required unless implementation
proves that MOVE + AVOID and combat detachment behavior cannot express
withdrawal coherently.

# 8. Contact Posture

Contact Posture describes willingness to accept combat risk while
performing the current Command. It is intent, not protection and not a
flat combat bonus.

-   **AVOID** --- attempt to avoid or break contact; fight when
    necessary for preservation.
-   **OPPORTUNISTIC** --- voluntarily engage when local circumstances
    appear clearly favorable; otherwise avoid or detach when practical.
-   **AGGRESSIVE** --- actively prosecute viable contact and accept more
    risk/loss, while still retaining basic self-preservation.

Allowed MVP combinations:

  Command     AVOID   OPPORTUNISTIC   AGGRESSIVE
  --------- ------- --------------- ------------
  MOVE          Yes             Yes           No
  OBSERVE       Yes             Yes           No
  SECURE         No             Yes          Yes
  HOLD           No             Yes          Yes

AGGRESSIVE never means suicidal. A tiny squad that recognizes an
overwhelming enemy can still decline a voluntary engagement.

# 9. Detection, Intelligence, and Player Knowledge

## 9.1 World Truth vs. Player Knowledge

World state is authoritative and may contain information the player does
not know.

Example:

``` text
World truth: 143 enemy soldiers in C4
Player knowledge: Enemy infantry estimated 100–180, confidence MEDIUM
```

## 9.2 Detection Is a Shared Capability

Detection is not exclusive to OBSERVE. Any legitimate detection can
update player knowledge.

Examples:

-   an OBSERVE command deliberately discovers an enemy squad;
-   a HOLDING squad spots movement;
-   a MOVING squad stumbles onto opposition;
-   a SECURING squad flushes out defenders;
-   combat reveals information about an enemy force.

These should use common detection and information-quality models
wherever practical.

A detection can update an Intel Fact with subject, cell, estimated
quantity/type, confidence, source, and observation time.

One-sided detection is valid. If Blue detects Red and Red does not
detect Blue, Blue can receive an information and initiative advantage
while Red receives no corresponding knowledge update.

# 10. Contact Engine --- Game Behavior

Contact operates below the player's formation-level command layer,
at infantry team level; squads remain the smallest player-commandable formation.

For each relevant cell/time interval:

``` text
Opposing formations present/relevant
        ↓
Generate N potential team encounters
        ↓
Divide/select eligible teams among encounters
        ↓
Resolve detection for each side
        ↓
Update Intel from successful detection
        ↓
Aware sides evaluate Engagement Viability + Contact Posture
        ↓
Fight / avoid / detach
        ↓
If fighting occurs, create an Engagement
```

The exact formula for `N` is not a design blocker. It is a simulation
tuning value influenced by formation presence, terrain, current
commands, Secure Approach, observation effort, and randomness as
implementation proves useful.

## 10.1 Engagement Viability

An aware team or local leader makes a rough assessment of whether
voluntary combat is favorable enough to attempt. It uses **apparent
information**, not omniscient truth.

Potential inputs include:

-   friendly apparent strength;
-   estimated enemy strength;
-   readiness;
-   terrain;
-   defensive preparation;
-   support;
-   surprise/detection advantage.

Bad intelligence can therefore cause bad engagement decisions.

If both sides detect one another, each can make its own
posture/viability decision. If only one side detects the other, the
detecting side gets to make the first meaningful decision and may begin
combat with surprise/initiative advantage.

# 11. Combat Engine --- Game Behavior

Combat receives the teams that Contact actually brought into an
Engagement. It does not arbitrarily choose a percentage of the parent
formation after combat begins.

A formation may therefore have different teams fighting separate
engagements in the same cell during the same simulation period while
other teams are not currently fighting.

Combat resolves repeated exchanges:

``` text
Engagement
  ↓
Calculate effective fire/combat effect for both sides
  ↓
Generate hit/casualty opportunities independently
  ↓
Apply them to actual participating soldiers
  ↓
WOUND / KILL
  ↓
Recalculate Combat Effectiveness
  ↓
Continue fighting or attempt self-preservation/detachment
```

There is no single winner roll. Casualties and degradation create the
eventual outcome.

## 11.1 Combat Effectiveness

Combat Effectiveness is a derived calculation representing the current
ability of a squad/formation to continue fighting effectively. It may
draw from:

-   combat-capable personnel;
-   wounds/deaths;
-   weapons/equipment;
-   ammunition;
-   readiness;
-   suppression, if later required (no MVP cohesion or morale meter);
-   fatigue or other later factors.

The exact formula is a tuning/implementation problem.

Contact Posture influences willingness to continue accepting losses.
AVOID attempts to preserve early, OPPORTUNISTIC accepts moderate risk
when worthwhile, and AGGRESSIVE accepts more degradation. All postures
retain a self-preservation floor.

If a team wants to leave combat, it attempts to detach. If detachment
fails, combat continues. Forced displacement can change position without
creating a player-issued MOVE command.

## Team leadership, shared engagements and self-preservation

Team-leader Leadership affects the accuracy of perceived Engagement Viability,
using seeded decision error and only available knowledge. Bad intelligence can
mislead a strong leader. Leadership grants no generic damage, detection, movement,
supply or combat-effectiveness multiplier. Squad-leader Leadership coordinates
support responses between subordinate teams; Contact still determines whether the
supporter establishes contact. Higher/lower leader responsibilities beyond these
rules remain future design.

Combined teams contribute their actual capable people and usable equipment once.
There is no whole-squad bonus. Shared enemies are resolved once within a consolidated
Engagement, including firing, casualties and military-wide ammunition consumption.
Additional successful contacts sharing participants merge into that engagement;
separate unconnected engagements can coexist in the same cell.

A squad leader retains command while temporarily filling a vacant team role. That
leader participates and risks casualties whenever the attached team is engaged.
Otherwise the leader participates when all remaining combat-capable subordinate
teams are engaged. The leader fights as a soldier; count their person/equipment
once even when several teams participate. Zero capable teams must not trigger this
rule merely because an empty set is technically 'all'; isolated-leader handling
requires an explicit combat rule before implementation. Returning relief ends the
temporary role, not squad command.

An unavailable leader cannot continue exercising command. The highest-ranked
available team leader becomes acting squad leader, with Leadership breaking rank
ties. The vacated team-leader duty passes to its highest-ranked available member,
again using Leadership for rank ties. A stable final tie-breaker ensures replay.
Acting duties do not promote rank; emergency team succession can use a non-NCO.
No eligible survivor means a vacancy, not a fabricated replacement. Exact fallback
for an isolated squad leader or missing team leaders remains personnel/combat design.

Do not implement cohesion or morale meters for MVP. Reassess capability and perceived
viability after combat exchanges and casualties; posture and self-preservation should
strongly favor attempting withdrawal when badly outmatched, including a one-person
remnant against a comparable intact squad. Withdrawal is not guaranteed and AVOID
is not immunity. Scenario tests should establish this behavior before adding another
collective-state system.

# 12. Casualties, Wounds, Recovery, and Return

Combat effects apply to persistent soldiers.

MVP casualty flow:

``` text
Casualty event
  ↓
Severity resolution
  ├── KILLED
  └── WOUNDED
        ↓
     unavailable for recovery duration
        ↓
     recovery outcome
        ├── returned to service
        └── medically discharged
```

Recovered soldiers return to the military's available
personnel/replacement pool. Normal replacement rules assign them to an
open billet. Their career history persists.

Preferentially returning a recovered soldier to the old unit is a future
logistics/personnel enhancement rather than an MVP requirement.

# 13. Territorial Control

Control exists at the Operational Cell level in MVP1.

Control is a world-truth calculation based on effective opposing control
presence/pressure. Conceptually:

``` text
Blue effective control: 90
Red effective control: 10
→ BLUE CONTROL

Blue effective control: 55
Red effective control: 45
→ CONTESTED
```

A working example is that one side must exceed the other by roughly 20
percentage points, but the exact threshold is a tuning value.

Command relationship:

-   MOVE changes position but does not deliberately establish control;
-   OBSERVE gathers information but does not deliberately establish
    control;
-   SECURE actively builds offensive control pressure;
-   HOLD establishes and maintains defensive control presence.

The player does not see hidden control-pressure percentages. The map
displays the player's best known control state, subject to information
quality/staleness.

MVP1 does not simulate a literal moving sub-cell front. Progressive
SECURE/HOLD pressure and combat outcomes can create the *feel* of a
front advancing, stalling, or being pushed back without sub-cell
geometry.

# 14. Personnel, Formations, and Replacements

The simulation retains persistent individual soldiers and officers.

Player-facing formations contain lower-level units such as squads.
Formation hierarchy, capacity, commanders, training, promotion,
retirement, assignment, and replacements remain persistent systems.

The player commands formations; the simulation can inspect and resolve
lower-level teams/soldiers when required by Contact and Combat.

Replacement policy should fill valid open billets from an available
personnel pool using role/qualification rules. Recovered soldiers use
the same assignment path.

## Formation organization and strength

The planned infantry hierarchy is Battalion ? Company ? Platoon ? Squad ? Team.
The template foundation now persists teams and vacant positions; assigning people
and resolving team combat remain upcoming work. Player orders stop at Squad. Training formations remain separate from
operational formations; parents and children share campaign/country and purpose.
Supported player-commandable levels may stand alone without a parent.

Combat resolves through teams. Players may select squads or higher operational formation levels
for a Mission, including a standalone squad for small special forces operations;
higher levels contribute their subordinate teams. This is the command model for
the later operations/combat tickets, not combat implementation in PERS-02-T01.

Organization sizes are configurable targets, not minimum operating strengths.
Vacancies and missing subordinate formations are valid; losses do not change a
formation's identity or type. Replenishment/cycling is later work. The initial US
Army-derived MVP rifle core uses nine people per squad, three rifle squads per
platoon, three rifle platoons per company and three rifle companies per battalion.
The dedicated weapons squad is post-MVP. The existing four-squad platoon target is
legacy scaffolding to reconcile during template implementation, not a requirement
to instantiate an unsupported weapons squad. Direct command billets are additional
to descendant rosters. Full headquarters/support establishments are deferred.
Training uses its own recruit templates, not operational weapon jobs.

References: [US Army infantry squad](https://www.dvidshub.net/image/6342838/infantry-squad)
and [Army interoperability guide, infantry organization](https://api.army.mil/e2/c/downloads/2024/10/21/f6ec8d7b/16-18-multinational-interoperability-reference-guide-handbook-jul-16-public.pdf).

### Formation types and organization templates (planned)

Echelon (currently named `kind`: squad, platoon, company, battalion; team to be added), military
type/specialization (such as infantry), and purpose (training or operational) are
separate concepts. Type is a controlled list of supported values, not a free-text
name or cosmetic tag. It influences organization through a compatible template.
Exact supported types and compositions require design before implementation.

An organization template defines its immediate child formations by referencing
other templates, plus any direct personnel positions (billets). An infantry
company template can create specified platoons, whose templates create specified
squads and their billets. Specialized children need not share the parent's type.
Headquarters personnel can occupy direct billets above squad level. Multiple
templates may exist for the same echelon and type.

A billet is a role-bearing position, separate from the person assigned to it,
with applicable qualification and equipment requirements. Creating an organization
creates formations and vacant billets; assigning people and supplying equipment
are separate operations. Requirements never create soldiers or equipment.
The current numeric strength targets are scaffolding, not implemented billet
compositions or a complete template system.

Parent templates establish the initial organization, not a permanent lock on every
child's composition. Compatible subordinate changes are possible independently.
Editing a template affects future creation, not existing formations. Reorganizing
an existing formation is an explicit action that must account for affected people,
equipment and child formations without losing identities or history. Whether and
how players edit templates is deferred; it is not required for the first template
implementation.

Use researched US military organization as the baseline, distinguishing service
branches and documenting game simplifications. Exact rifle/weapon roles, counts,
qualification rules and allowed mixed compositions remain open. Earlier example
rosters are not approved compositions. Extending the hierarchy should reuse the
formation model, but requires explicit compatibility rules and persistence/test
updates. Teams are now required beneath squads for combat; brigades and regiments
remain future extensions. Teams are not independently player-commandable.

### Military Organization screen

Military Organization is the primary entry point for browsing the serving military,
replacing the separate Personnel sidebar destination. Expand/collapse formation rows
to reveal their all personnel assigned to the selected formation or any descendant and subordinate formations. Every row
shows name, own leader, combined staffing and vacancies; there is no separate summary
panel. Search responds to each character and exposes matches with their ancestor
paths. A person link opens the existing record; returning preserves search, expansion,
focus and browsing position. Teams can be inspected without becoming player-commandable.
Soldiers appear in the same tabular row layout as personnel records: name, rank,
career, age, status and leadership. Either their name or row opens the record.
The Add action on an unassigned person opens a battalion picker showing only
those with a compatible vacant team position. Submit assigns that person to the next
eligible opening; no choice is shown when the person cannot fill any such vacancy.

Awaiting Assignment is a permanent derived UI group for current unassigned personnel,
not a stored formation: no leader, slots, deletion or operational orders. Recruits
appear in their actual training formations or this group. Serving veterans remain in
their assignments; former personnel (including deaths) are accessible through History.
The existing personnel-record/search implementation is reused, not duplicated.

Military navigation uses a single full-width drill-down view. The overview presents top-level formation cards with real type, leader, staffing and vacancy context, under a country-named military heading. Formation cards occupy a bounded scrollable area; Awaiting Assignment is the last card at every level. Formation types use readable display labels separate from stored identifiers. Selecting a card shows that formation, immediate child cards and everyone assigned directly or through descendants. Breadcrumbs return to ancestors or the overview; there is no formation sidebar. Search offers direct formation and person destinations. Person inspection preserves selection, search and scroll on return. Formation history and earned identity belong in this context when supported by real records; do not invent historical achievements. Cards and breadcrumbs have clear hover/focus states and sections are visually separated.

### Initial-load inspection and organization

The PeacefulSmallArmy development scenario defaults to two countries, each with
three infantry battalions, 600 enlisted graduates, 40 officers and a nine-person
recruit squad. Current templates fit 486 regular enlisted personnel per country;
remaining enlisted personnel and currently ineligible officers await assignment.
Counts and country identity/controller/funds belong in scenario configuration.
The scenario begins without fighting or active orders and runs through ordinary
campaign systems as they become available; it is not a separate simulation.

Military Organization supports creating an empty top-level infantry battalion
and its template-defined children. It creates positions, not people. Clicks on enlisted personnel rows toggle selection; larger checkboxes remain directly usable. A trailing Info icon opens the person record without changing selection. Selected rows are highlighted and selections survive person inspection. Personnel rows select enlisted soldiers for transfer to a destination battalion's
compatible vacancies. Preserve identities and certificates, and record each actual
transfer's former/new position, campaign date and reason. Service history should be
captured immediately even when its presentation is delivered later.

Person detail should expose all currently supported meaningful data: identity,
birthday/age/citizenship, attributes, service dates/rank/track/status/experience,
health, current assignment, completed certificates and assignment history. Scenario
generation populates coherent supported fields; future or absent information is
shown as unavailable/empty rather than inventing injuries, combat, deployments or
promotions. A healthy person need not have a wound history.

The first Map improvement is a country overview with formation drill-down for either
country. This initial inspection phase uses perfect knowledge to verify generated
state, without enemy-management actions. Actual geographic markers and formation
locations remain later grid/map work; the inspection view must not imply that
formations already occupy cells. Formation creation/transfers, person-detail work
and country browsing are separate tickets from scenario generation.

### MVP template scope and authoring

Formation staffing summaries show assigned personnel versus defined positions,
vacancies and missing command assignments. Higher formations include their own
positions and all descendants, counting each person once: a squad leader plus four
people in Team A and two in Team B is 7 of 9, with two vacancies. The formation's
own leader remains distinct from the count of vacant command positions beneath it.
These are staffing measures, not a combat-readiness percentage. Equipment readiness
and unconnected location data remain unavailable. Older formations without billet
definitions show unknown capacity/vacancies rather than inferred rosters.

The initial catalog includes only organization necessary to exercise the MVP combat
loop, plus the training assignment structure required by personnel progression.
Do not populate a complete real-world support establishment merely for realism.
Record US Army reference organizations separately from the implemented catalog,
including the source era and deliberate omissions. For the initial infantry
organization, platoon, company and battalion each have one direct commissioned-officer
leader billet; full headquarters staffs are deferred. Squad and team leaders require
enlisted NCOs. NCO is a category within the enlisted career track, not a separate
career track. Exact rank eligibility belongs to PERS-03; an enlisted private or
unqualified officer recruit does not qualify simply by matching a career track.
The initial catalog and worked counts are recorded in the template authoring guide;
larger training establishments and support compositions remain later content.

Teams are persistent combat elements within squads. A default rifle squad contains
two four-person teams plus a direct squad-leader billet. Templates must support
other compositions rather than hard-code two teams into the engine. Teams resolve
contact, engagement participation and detachment without sub-cell coordinates or
independent player orders.

Adding a template should begin with a plain-English worksheet describing its
purpose, children, positions, requirements and compatible parents. Translate that
reviewed worksheet into validated static data rather than a new formation class or
per-template simulation branch. A future transport squad can be represented this
way, but transport tasks, vehicle operation and logistics behavior need their own
system support before that formation is playable in that role. Player-facing
custom template editing and an automatic worksheet converter are not MVP scope.

See [formation template authoring](formation_template_authoring.md) for the worksheet,
reference outline and proposed data format. This guide is a design aid, not a
working generator or an approved full initial roster.

### Initial leadership appointments (agreed, PERS-03 implementation pending)

Each initial operational formation has one direct leadership position. Rank and
completed qualifications determine eligibility; appointment gives the person that
job. A vacant position stays vacant when no eligible person is available. Training
squads retain their separate trainee/student-leadership rules.

The agreed baseline uses typical US Army infantry leadership ranks:

| Formation | Position | Baseline rank/category |
| --- | --- | --- |
| Team | Team leader | Sergeant, enlisted NCO |
| Squad | Squad leader | Staff Sergeant, enlisted NCO |
| Platoon | Platoon leader | Lieutenant, commissioned officer |
| Company | Company commander | Captain, commissioned officer |
| Battalion | Battalion commander | Lieutenant Colonel, commissioned officer |

Reference: [US Army ranks and organization](https://www.army.mil/ranks/).
These are typical appointments, not universal real-world restrictions. PERS-03-T01
will encode approved ranks per position and settle adjacent-rank exceptions before
implementation. Do not interpret this as a maximum rank for everyone in a formation
or assume every higher-ranked person automatically qualifies for every smaller role.

Promotion changes rank; appointment changes responsibility. Promotion does not
silently move someone, grant command, or resize their formation. An arriving senior
person does not automatically replace its appointed leader. Additional staff,
deputies and senior-enlisted support positions are deferred. Temporary acting
leadership remains separate PERS-03-T05 work, not a prerequisite for these initial
appointments.

### Initial rifle-squad roles and qualification

The agreed rifle squad has nine personnel: one squad leader and two teams, each
with a team leader, automatic rifleman, grenadier and rifleman. Leaders retain their
leadership billets while carrying weapons; carrying a rifle does not change a team
leader's role to the separate rifleman billet. Leadership is explicitly assigned,
not automatically transferred to the highest-ranked arriving person.

Completed Basic Training is the MVP course requirement for these operational
rifle-squad roles, with no separate weapon-specialist certificates initially.
Leadership still has the agreed officer/NCO category requirements; exact rank and
appointment rules belong to PERS-03. This is a game simplification of real training.
Recruit training positions do not require a certificate trainees are there to earn;
student leadership does not confer operational leadership qualification or NCO rank.

Initial training squads contain nine recruit slots. Optional student-leader duties
are held by existing trainees and do not confer NCO rank or operational leadership
eligibility. Regular enlisted NCOs, such as sergeants, can be assigned as instructors
separately from trainee slots. No drill-sergeant specialization or qualification is
required for MVP. Instructor staffing ratios and exact rank eligibility are later
training/rank-policy decisions, not an implied extra instructor in every squad.

The initial catalog uses the infantry military type with separate operational and
training purposes. Recruit squads are training leaves with nine direct trainee
positions; they do not need operational teams. Larger training-class structures
remain with the training system. Operational teams belong to squads, while squads
and higher player-commandable levels may be standalone. Template child relationships
are explicitly validated; future compatible compositions are reviewed content additions.
See [the catalog and compatibility examples](formation_template_authoring.md).

### Changing formation membership

Attaching or transferring a formation changes its immediate organizational parent;
its subordinate formations stay attached to it. Detaching makes it standalone and
does not disband it or delete personnel/history. These are organizational changes,
not physical movement orders. The agreed adjacent-level, same-country and same-purpose
rules remain in force, and strength targets are not hard membership limits.

### Formation reorganization and deployment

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


Player-directed formation organization is an important management activity, but
is allowed only for undeployed formations. Personnel transfers and hierarchy
changes must not reorganize a deployed source or destination, including deployed
subordinate elements affected by the change. A playable formation is always physically somewhere, whether deployed or
undeployed. It starts at an explicitly assigned location or its country's Primary
Base; undeployed never means locationless. Reorganization does not change
physical locations or teleport personnel. Undeployed does not imply that two
formations share a location; location compatibility or movement requirements must
be resolved before location-aware transfers are implemented.

Consolidation and absorption remain deferred. Future high-level player commands
must respect this same undeployed-only boundary and preserve historical identities.
The authoritative definition of deployed (including operation assignment, travel
and partially deployed hierarchies) must be settled with deployment/order work;
do not infer it solely from being in combat or from a screen selection. This
restriction concerns player reorganization, not automatic casualty handling or
acting-leader succession during deployment.

### Formation names and retained identities (future)

Official formation names are system-controlled and follow branch-appropriate US
military conventions, explicitly adapted to supported game echelons. The agreed
initial Army example is **1st Infantry Battalion -> A Company -> 1st Platoon ->
1st Squad -> Team A**. Top-level numbering is unique within each country's service
branch; subordinate names are scoped to their parent. Different companies can
both contain a 1st Platoon; the full organizational path supplies context. These
are persistent designations, not deployment order or active formation counts.
The 75th Ranger Regiment is not a sequential-numbering rule or a requirement to
implement regiments. Regimental affiliation and other service-branch templates remain future design.

On an allowed hierarchy transfer, retain the incoming formation's local name if
it is available in the destination. If A Company joins a battalion already
containing A Company, allocate the next available company letter to the incoming
formation. Existing destination formations are not renamed. Preserve the incoming
formation's stable identity, nickname and history, and record the old/new official
name and parent. Children retain their own local names; their displayed ancestor
path changes with their parent. Reorganization remains undeployed-only and never
changes physical location.

Disbanded formations retain searchable identity, names and history. New formations
receive new numbers rather than reusing retired designations. Reactivation is a
separate future possibility. When and why a formation disbands, and the effects on
personnel, equipment and children, remain deferred and are not required by this
naming ticket or established as MVP mechanics.

Nicknames are optional and separate from official designations; a formation without a nickname
is valid. No nickname generator or invented nickname is required now.
The desired future direction is major, recorded events creating an opportunity
to earn a name and potentially a distinctive logo or patch. This is an exploratory
post-MVP feature, not a promised image-generation service or gameplay mechanic.
A stock nickname pool is not the intended approach. Player nickname permissions,
event thresholds and generation/approval rules remain undecided for that future
work. Official identity must remain intact regardless of nickname or insignia.

## Civilian population and recruitment

Civilian population groups are counts located in world cells, not individually
simulated Person records. Recruitment removes people from the eligible anonymous
population and creates the same number of persistent recruits with seeded attributes.
Once materialized, a Person remains individually recorded and searchable after
retirement, discharge or death; they never become an anonymous count again.
Population accounting must not count these individuals twice. Eligibility, civilian
movement and how former personnel contribute to displayed population totals are
later design decisions. This does not add civilian simulation to PERS-01-T01.

## Career and qualification records (MVP)

Person is the common identity for individually recorded military members and
civilians. Military service is an optional linked career record, not a separate
identity. The MVP person detail includes a Career section with military track,
rank, assignments, service history and Training & Certificates. Civilian careers,
contractor work, intelligence roles and specialty catalogs are later expansions;
unknown civilian career information remains unknown rather than fabricated.

Training status belongs to each course record. For example: Basic Training -
Complete; Recon School - Day 20 / 120; Ranger School - Enrolled, not started.
These specialist course names illustrate the interface, not additional MVP courses.
Each record retains progress, interruptions, attempts and credited progress;
only completion earns a certificate. Advanced-course participation does not undo
existing qualifications. Qualified status derives from required completed courses,
rather than a single manually maintained training-stage flag.
An earned certificate remains in the person's history with its course, earned date
and origin, including when that person becomes unavailable or leaves service.
Authored starting personnel may already hold certificates; this does not fabricate
training attempts or award qualifications to existing people on loading an older save.

A completed Basic Training certificate is required for assignment to a deployable
unit. Partial progress or enrollment is insufficient. Certificate search returns
all holders, including wounded, retired or discharged people. Deployable search
additionally applies current service, health and applicable assignment rules.
Backend assignment commands enforce those same rules even when the UI already
filtered candidates. Additional role prerequisites are later configuration.

## 14.1 Recruit attributes and training

All personnel share six attributes on a 0-100 scale: Marksmanship, Fieldcraft,
Fitness, Discipline, Technical and Leadership. Use Discipline consistently, not
Composure. Enlisted recruits, officer recruits, qualified soldiers and officers
share one person identity. Career track and course-based qualification are separate
from availability: an injured recruit remains a recruit while recovering. The
current foundation training-stage field is transitional until course records exist.

Generated recruits start predominantly with very low attributes, with occasional
higher individual strengths rather than uniformly capable recruits. For example,
4/3/20/2/0/10 illustrates a recruit with relative Fitness and Leadership strengths;
these are illustrative values, not fixed generation or balance requirements.
Generation is seeded and reproducible. The same starting principle applies to
both recruit tracks; officer training provides leadership preparation and takes
longer than enlisted training.

Starting-world and scenario generation may create already-trained graduates,
veterans and officers with stronger attributes and explicit completed certificates.
These are initial conditions, not simulated training attempts. Recruits retain their
low starting attributes and lack those certificates. Combat testing and personnel
assignment must not depend on implementing or running the training pipeline first.
PERS-02-T03 tests assignment with explicit mock certificates attached to ready soldiers;
TRAIN-01 owns real certificate records and awards. Full world population
remains GEN-01-T04. Generation profiles are configurable tuning, not a rule that
military rank automatically grants attributes or qualifications.

Training develops attributes. Configurable graduation standards set the required
levels in relevant attributes, separately from training quality and gains. Raising
a standard does not grant that score. With equivalent training, stricter standards
produce fewer or equal graduates meeting higher requirements; lower standards
allow more graduates with lower readiness who may need further training. This
structure should support later specialist courses without implementing them now.
Exact distributions, gains, durations and handling of unsuccessful trainees remain
tuning/design decisions for their owning implementation tickets.

Recruits are assigned to training formations, such as recruit companies, which
participate only in training activities. Graduation qualifies them for transfer
to suitable operational vacancies through normal assignment rules. Officer recruits
follow the corresponding officer-training path. Transfers retain identity and
career history; completing training does not guarantee an immediate vacant billet.

### Practice-based attribute development

Personnel improve relevant attributes by performing the activities those attributes
influence. Training remains one source of development; practical use during service
and operations is another. Attribute improvement is separate from military rank:
gaining skill or experience does not automatically promote a person. Promotion rules
need their own review before implementation.

The intended direction is use-based growth, not a committed numbered-level system.
Exact activity-to-attribute mappings, gain rates, success/failure credit, progression
curves and repeat-action safeguards must be agreed at the progression ticket kickoff.
Existing attributes remain on the 0–100 scale. No gain formula is implemented by
this design update.

### Interrupted training and certificates

Injury removes a trainee from their lower-level training formation and makes them
unavailable/recovering. Recovery may end service or clear the trainee to continue.
Cleared trainees enter a waiting queue for a suitable class with capacity. Matching
the previous training stage is optional for MVP; restarting the course is acceptable.
All earned attributes/experience remain. A persistent course record tracks attempts,
interruptions and furthest credited progress; graduation earns a certificate.
Replaying already credited course progress gives zero duplicate gains. Once the
trainee passes the previous credited point, normal gains resume. These are future
TRAIN-01 requirements, not training behavior in the Person foundation.

# 15. Equipment and Military-Wide Inventory

MVP1 deliberately uses a **military-wide persistent inventory** rather
than location-based supply depots or high-level-unit inventories.

Core loop:

``` text
BUY / PRODUCE
      ↓
MILITARY INVENTORY
      ↓
ASSIGN / USE
      ↓
CONSUME / LOSE
      ↓
REPLACE
```

The military-wide inventory stores quantities of equipment, ammunition,
medical supplies, and other modeled materiel. Equipment may be assigned
to formations/soldiers, while consumables are deducted as systems use
them.

This abstraction intentionally ignores the physical question of how a
box of ammunition reaches a company in a particular cell. Detailed
logistics, depots, trucks, convoy routes, and local supply isolation are
deferred.

Persistence and conservation still matter: purchased/produced items must
be recorded, assignments and consumption must be persisted, and
inventory should not duplicate or disappear except through explicit
events.

## Individual loadouts and supply scope

MVP loadouts have optional single-item slots for primary weapon, helmet, body armor
and clothing, plus a list of special equipment assignments. Item definitions govern
compatibility, quantity limits and use; special items cannot bypass rules or multiply
one person's firing capacity. Slots can be empty due to shortages. All equipment is
issued from persistent military stock; assigned items cannot be created or duplicated.
Capabilities, protection and any modeled load effects derive from actual equipment.

Food and ammunition remain military-wide consumables for MVP, not personal magazine
or backpack contents. No localized supply simulation is required. A supply boundary
allows later squad or individual stores and explicit resupply without changing what
a loadout means; their granularity is not decided now. Test operation planning, combat,
government directives, acquisition and AI response first. AI and players use the same
supported command rules; these priorities do not remove other MVP acceptance criteria.

# 16. Defense Industry and Procurement

Companies/manufacturers can expose products, inventory/production, and
work orders. Procurement spends national/military funds and ultimately
adds delivered materiel to the military-wide inventory.

MVP1 may model supplier production and FIFO work orders without
requiring spatial commercial shipping. Physical supplier-to-front
logistics are deferred.

# 17. Commanders and Decision Points

Commanders are officers assigned to formations/operations. They execute
normal local behavior within the constraints of Mission, Command,
posture, and simulation state.

A separate Emergency Order hierarchy is not required.

The governing rule is:

``` text
Unexpected event
      ↓
Can the current Command still execute coherently?
      ├── YES → continue
      └── NO / player authority needed → Decision Point
```

Examples:

-   brief combat during OBSERVE does not automatically cancel OBSERVE if
    the formation remains capable of observing;
-   severe combat displaces a formation away from a SECURE target,
    making SECURE impossible and creating a Decision Point;
-   a commander may recommend a normal MissionDraft using the same
    Mission form available to the player.

# 18. Events, Reports, Timelines, and History

Simulation systems emit structured events. Events are infrastructure,
not merely UI text.

Examples include:

``` text
FormationMoved
FormationDetected
IntelUpdated
EngagementStarted
SoldierWounded
SoldierKilled
FormationDetached
FormationDisplaced
CellControlChanged
CommandCompleted
DecisionPointCreated
```

Events feed:

-   Mission Timeline;
-   Operation History;
-   reports/inbox;
-   strategic map;
-   Operational Information;
-   unit history;
-   soldier career history;
-   In Memoriam;
-   Decision Points;
-   simulation interruption/significance logic.

The event log makes the 15-minute simulation useful without requiring
the player to watch every tick. The game can advance through quiet
intervals and stop with a compact account of meaningful changes.

## Named civilian casualties (MVP)

When a resolved incident kills anonymous civilians, subtract that count from the
affected population and materialize the same number of permanent named Person
records using seeded generation. A previously identified civilian keeps their
existing identity; never generate a duplicate or debit an anonymous count for them.

Present a casualty summary with an expandable list and individual records: name,
birth date, citizenship and recorded incident/date/location. Save/load preserves
those identities and links. Civilian casualties have no invented military service,
occupation or full biography. Respect player knowledge: world-truth losses are not
automatically exact known reports. This conveys the human cost of war without
requiring a full life simulation or one notification per death. Civilian casualty
resolution rules and report visibility must be agreed in the owning ticket before
implementation; named records alone do not decide who is killed.

## 18.1 Personnel career records and archive

The Personnel roster is a dedicated page with one row per person and basic
information. Clicking a name or row opens a separate person page. Its Back control
restores applied filters, sorting and roster page; browser Back behaves consistently.
Column headings toggle ascending/descending sorting across the full filtered roster.
Filters offer valid choices for categorical fields and bounded whole-number ranges
for attributes (0-100), age and experience. Killed personnel biographies show their
recorded date of death; missing dates display "Not recorded" and are never inferred
from the last record update.
The roster presents the player country's current and former personnel, not hidden
foreign records. Detail shows identity, attributes, Career and Health Report;
unimplemented assignments, certificates and history are explicitly unavailable.

Personnel search can combine criteria across existing person stats, such as
available officers with Leadership at least 60 and age between 20 and 30.
Categories allow multiple selections; numeric stats and dates allow ranges.
Former personnel remain searchable rather than disappearing from default records.


Every soldier or officer who served remains searchable by identity regardless of
current status: available, wounded, recovering, retired, discharged or killed.
Leaving service never deletes the person or their career. This applies to records
the player is entitled to inspect; it does not reveal hidden enemy personnel.

Health and military service are independent. A named civilian has no invented
military career; former personnel retain their service even after retirement,
discharge, later injury or death. Older records that contain only retirement or
discharge do not imply a known health condition; show unknown health explicitly.

The player-facing **Health Report** presents current health/recovery and accumulated
wound history, including severity and recorded outcomes. This names the existing
health information; it does not add diagnoses or a new medical simulation.

The personnel detail/history section shows:

- Persistent name/ID, citizenship, military country, birth date and age derived
  from the current campaign date, career track, rank and current status.
- A chronological service record: joining service, formation/role assignments
  and departures, promotions, and retirement/discharge with recorded reasons.
- Recorded combat participation with links to relevant engagements, missions,
  operations and reports when those records exist and are visible to the player.
- Every recorded wound, including its date, severity (Minor, Major or Severe),
  recorded cause/context, recovery and final outcome. Previous wounds remain
  inspectable after recovery, reassignment, discharge or death.
- Current wound/recovery situation separately from historical wounds, and death
  date/circumstances where recorded. In Memoriam links to the same career record.

Entries use game time and link to their related people/formations/events where
available. Present only recorded detail; do not invent precise injury locations,
causes or timestamps that the simulation did not resolve. Grouping reports for
readability must not remove individual career or wound records. Save/load must
preserve both the current person and their accumulated history.

For MVP, a wounding hit removes the soldier from combat into recovery; a killing
hit records death. Recovery can return the person to the available replacement
pool, result in death, or medical discharge, using seeded outcome rolls. A returned
soldier is assigned through normal rules to a suitable vacant billet. Severity
informs recovery duration/outcome; exact probabilities and timing remain for the
casualty/recovery tickets. Configurable doctrine that discharges people based on
wound severity is beyond MVP. Retirement remains distinct from medical discharge.

PERS-01 establishes person records; HIST-01/HIST-02 implement persistent career
events, history queries and archive presentation. This requirement does not pull
combat, recovery processing or the full history UI into the person-schema ticket.

# 19. Enemy Military Controller

Enemy AI should use the same core application and simulation boundaries
as the player where practical. It should not receive omniscient
player-forbidden knowledge simply because it is AI.

The controller evaluates its knowledge and issues normal Missions.
Tactical team-level Contact/Combat behavior remains shared simulation
behavior.

# 20. Interface Philosophy

Primary MVP surfaces include:

-   strategic map;
-   Operations workspace;
-   Mission form and Command queue;
-   Inbox/reports;
-   formation/personnel details;
-   inventory/procurement;
-   Simulation Lab (development only);
-   history/In Memoriam.

The interface should let the player drill from a high-level report into
the formation, Mission, cell, soldier, inventory item, or event that
produced it.

# 21. MVP1 Vertical Slice

## Save upgrades after game updates (MVP and release requirement)

When a player selects a supported older save after updating the game, the game
backs up the original, upgrades the save and loads the existing campaign. The
player keeps their campaign identity and progress; upgrading must not generate a
replacement world. Show upgrade progress and a clear recovery message if it fails.
The original must remain recoverable, and a failed upgrade must not load partially
converted state. Unsupported saves, including saves from newer game versions,
remain untouched and receive an actionable compatibility message.

This workflow is required for MVP1 and release under SAVE-01-T05. Individual
migrations define how newly added systems and data apply to existing campaigns;
the upgrade framework alone does not make every historical format compatible.

## Full-world save/load preservation (MVP requirement)

Saving and loading must preserve the world as it exists at the last committed
simulation point. The map and its connections, facility footprints/control,
units and their cell positions, civilian presence, resources and ongoing actions
must not disappear, reset or be regenerated when a campaign is reopened.

Multiple fighting groups and civilians may occupy a cell. Each modeled occupant's
identity or population representation, location and gameplay-relevant state must
survive loading. Civilian representation (individuals, groups or population counts)
requires clarification in its owning ticket; this requirement does not introduce
a civilian behavior or civilian combat system.

A save during movement or an ongoing engagement must retain enough state to resume
consistently, including pending orders and the simulation's random progression.
Full-world persistence is an MVP completion requirement, not a promise that the
current load implementation already handles unimplemented systems.

## Playable world generation (MVP requirement, planned)

New Campaign must generate a playable two-country world from the campaign seed,
then let the player choose either country before entering play. Exactly one country
is player-controlled; the other uses the AI controller. The map, governments and
leaders, initial bilateral relationship, military forces/personnel, equipment,
procurement funds and other resources required by the supported gameplay loop must
exist and be valid at the start. Generation must provide usable routes and logical
terrain/facility placement, not just fill the map with random cell labels.

The MVP configuration is one island shared by two countries with a common land
border and ocean access for each. Each country must start with at least one city
and a designated capital city, a designated Primary Base, an airfield and a port
with access to the surrounding navigable ocean. Starting facilities need usable
land connections. Multi-cell cities, ports and airfields retain the per-cell
terrain/infrastructure and control rules. Shape, coastline and border may vary
by seed; minimum footprint sizes and exact placement constraints remain generation
configuration decisions. These requirements apply to playable generation, not
focused geography fixtures such as the current BorderCrisis.

MVP uses one constrained two-country configuration with the agreed initial 2x2
regions and 3x3 sectors per region; cells per sector remain a kickoff decision.
Contrasting government tendencies (one more aggressive than the other) should
exercise conflict directives early. Both countries must be playable choices;
choosing a country does not regenerate the world or replace its government's
personality. Equal resources or guaranteed symmetrical starts are not implied.

The MVP scenario must also exercise peacetime gameplay through a bounded ceasefire
period. The duration, trigger, initiation/expiry behavior, permitted actions and
existing-order handling must be agreed before its implementation. A configurable
number of days is a design direction, not a duration or automatic war/peace cycle
already decided. Neither aggression nor a ceasefire may bypass normal commands,
Directives, time advancement or causal reporting.

Handcrafted maps remain focused test fixtures; they are not the only New Campaign
experience at MVP completion. Generated worlds need validity, reproducibility and
playability tests in addition to those controlled fixtures. A generated campaign
is saved as full state, not reconstructed from its seed on every load.

More than two countries, varied country sizes, historical diplomatic relationships,
complex governments and separate markets are future expansion, not prerequisites
for testing the core MVP loop. The interim New Campaign flow creates the starting military described below;
GEN-01 will extend it with full world generation and country selection once its
dependencies exist. This does not expand WORLD-02-T03.

**Interim starting military:** Create 100 healthy personnel (80 enlisted soldiers
and 20 officers) with authored completed Basic Training certificates, one infantry
battalion hierarchy and the existing nine-person recruit training squad. Fill
compatible vacant team billets automatically in stable order. Personnel who do
not qualify or cannot fit remain in Awaiting Assignment. Officer/NCO command
positions stay vacant until command eligibility is implemented; certificates alone
do not confer command eligibility. This setup runs once during New Campaign, never
when loading an existing save. It is a fixed starter roster, not the final seeded
world generator or a requirement to run training before testing combat.


**Save-file ownership (player decision):** The player can keep multiple save
files. Each save file contains exactly one campaign.

**Campaign name (WORLD-01-T02):** A new campaign defaults to `New Campaign`.
The player may supply a custom name. An omitted, empty or whitespace-only
name uses the default; names do not need to be unique across save files.

The root seed is generated when omitted or blank; players may supply an
unsigned 64-bit seed to reproduce the starting setup. Save filenames include
the real creation date/time and a unique identifier so repeated names or
simultaneous creations never overwrite another save. The creation date is
separate from the campaign's starting game date (2005-01-01 by default).

**Saving the current campaign (WORLD-01-T03):** Save updates the current
campaign file, not a new checkpoint or copy. Committed game changes already
persist; Save confirms that the current file has been saved successfully.
Failed saves must report an error without replacing another campaign.

### Playable scenarios and scripted situations

For development, a named scenario can be generated into a new ordinary campaign
save and selected through Load Campaign. Its authored setup defines the starting
world and grows as supported systems arrive; it is not a separate game mode with
different simulation rules. Rebuilding the scenario creates a fresh starting save,
while loading an existing generated save continues the player's changes normally.
Development fixtures may exercise only current systems and must clearly distinguish
that scope from a complete playable scenario.

A playable scenario supplies a complete starting campaign and optional scripted
situations; the normal game simulation runs that campaign. BorderCrisis should
become playable through the same government, supply, escalation, military and
save/load systems as a generated world when those systems are available. Focused
geography or subsystem fixtures remain useful without claiming to be playable.

A script may cause an enemy government to issue an aggressive Directive sooner
than its natural decision process would. The Directive enters the normal system:
commanders, resources, movement and combat determine the consequences. Scripts
force situations, not victory, capture or other predetermined outcomes. Ordinary
systems keep operating and the player can respond freely. Exact triggers, pacing
and interaction with an already active Directive require scenario-authoring
clarification; the example does not establish a universal day or deadline.

A minimal playable scenario should prove the following loop:

``` text
Create/load campaign
↓
Persistent soldiers → squads → formations
↓
Place formations in connected Operational Cells
↓
Give formations equipment from military-wide inventory
↓
Create Operation
↓
Issue Missions
↓
Advance time in 15-minute ticks
↓
MOVE / OBSERVE / SECURE / HOLD execute
↓
Contact generates team encounters
↓
Detection updates Intel
↓
Engagement Viability + posture determine behavior
↓
Combat produces wounds/deaths/degradation
↓
Control recalculates
↓
Commands continue/complete/become impossible
↓
Events accumulate into reports/timelines
↓
Player responds to meaningful interruption/Decision Point
```

Reference pressure-test map:

``` text
[C1 Base] — [C2 Forest] — [C3 Airfield]
```

Example forces:

-   Blue Infantry Company: 10 squads;
-   Red Infantry Company: 6 squads;
-   optional Blue Recon Platoon.

Example Blue Mission:

``` text
MOVE C2
SECURE C2
HOLD C2
```

The scenario becomes richer by adding Recon against C3 and a later
ATTACK Mission against the Airfield.

**Title screen and saving (player decision):** Show the title screen first
on every application startup, including when saves already exist; do not
automatically resume a campaign. It provides `New Campaign`, `Load Campaign` and `Quit`. The
in-campaign Settings screen provides current campaign information and `Save`.
Other options/settings are outside this initial title-screen scope. The flow must
support manual testing of creation, saving, quitting the application,
reopening it and loading the saved campaign with its state preserved.

New Campaign opens optional name and seed fields; Load Campaign lists local
saves with their names, game dates and seeds. In the current foundation UI, successful creation/loading
opens Home. The planned GEN-01 creation flow adds world generation and country
selection before Home; loading an existing campaign retains its selected country. The in-campaign Settings screen provides `Quit to title screen`, which returns to the title
without exiting the application. Only the title-screen `Quit` exits the app.
Save updates the current campaign file; it does not create a checkpoint/copy. The placement of the button does not
establish a manual-only persistence policy or imply that committed changes
are currently unsaved.

Online campaign storage and browsing shared seeds are deferred beyond the
first playable version. MVP1 continues to use local save files. Seed entry
and selection must distinguish starting a campaign from a seed from resuming
stored progress; a seed alone is not a save, and several campaigns may share
one seed. Refine the local seed-entry/selection workflow during the campaign
screen ticket without introducing a hosted service.

# 22. Defined vs. Tunable

The following are intentionally **not blockers** for implementation:

-   encounter-count formula;
-   detection probability;
-   Engagement Viability weights/thresholds;
-   hit/casualty generation formula;
-   wound/kill distribution;
-   Combat Effectiveness formula;
-   detach/retreat thresholds;
-   control-pressure formula and dominance threshold;
-   Secure Approach modifiers;
-   terrain modifiers;
-   defensive preparation values;
-   ammunition consumption rates;
-   recovery-duration distributions;
-   activity/significance interruption thresholds.

These should begin with simple deterministic/seeded formulas and be
tuned through named scenarios and batch simulation.

# 23. Explicitly Deferred

The following are outside the MVP1 core vertical slice unless
implementation demonstrates they are unexpectedly cheap and necessary:

-   local depots and high-level-unit supply inventories;
-   truck/convoy movement and route interdiction;
-   detailed resupply pathfinding;
-   sub-cell tactical coordinates/front geometry;
-   multiple independently controllable targets per cell;
-   detailed CASEVAC/hospital system;
-   wound location/infection/prosthetics;
-   detailed stealth mechanics;
-   detailed air-sortie simulation;
-   formal Operation phases;
-   separate Emergency Order hierarchy;
-   natural-language commander planning;
-   hundreds of specialized Command types.

# 24. MVP1 Architecture Freeze Summary

The following decisions are the baseline to build against:

1.  15-minute simulation ticks; player advancement can span many ticks
    and interrupt early for meaningful events.
2.  One Operational Cell equals one meaningful terrain/infrastructure
    objective in MVP1.
3.  Directive → Operation → Mission → sequential Command queue.
4.  Commands are MOVE, OBSERVE, SECURE, HOLD.
5.  Contact Posture is AVOID / OPPORTUNISTIC / AGGRESSIVE and represents
    combat willingness, not protection.
6.  SECURE Approach is CAUTIOUS / BALANCED / FORCEFUL for now.
7.  Detection is shared and always capable of feeding Intel.
8.  Contact generates team-level encounters, resolves detection, and
    creates Engagements.
9.  Combat resolves the teams Contact actually placed in the
    Engagement; there is no arbitrary formation participation
    percentage.
10. Casualties/degradation produce outcomes rather than a winner roll
    producing casualties.
11. Combat Effectiveness plus posture/self-preservation determines
    willingness to continue or detach.
12. SECURE and HOLD both establish control; SECURE actively takes it,
    HOLD establishes/maintains it.
13. Hidden control pressure remains world truth and is not directly
    exposed to the player.
14. Military-wide persistent inventory is the MVP supply abstraction.
15. Detailed logistics are deferred.
16. Exact formulas are implementation/tuning work, primarily validated
    through scenario tests.

# 25. Stress-Test Decisions --- 2026-09-11

This section is canonical where it conflicts with earlier wording.

## 25.1 Time and Advance Time

The 15-minute tick is internal resolution. The world runs 24 hours, with
a configurable **16-hour operational window / 8-hour rest window** in
MVP1. MOVE, OBSERVE, and SECURE progress only in the operational window
and resume automatically next period. HOLD remains in place and
maintains defensive/control presence overnight while active work is
reduced/paused. Deliberate night offensive operations are deferred.

Normal Events do not automatically stop time. **PAUSE** freezes time but
stays on the Advance Time screen; **RESUME** continues; **STOP** freezes
time and returns Home/HQ. Clicking a Timeline/Overview item stops time
and navigates to the relevant screen. Only unresolved Decision Points or
simulation failure force an automatic stop. At an internal horizon boundary,
show a compact review and short auto-continue countdown. Simulation
speed and presentation speed are separate.

## 25.2 Advance Time Information

**Timeline = what changed. Overview = what is true now.**

Timeline has a collapsible pinned **Ongoing** section for active
multi-event Incidents and chronological Recent items. Overview has
expandable Operations, Training, Personnel, Inventory/Procurement,
Maintenance, and other implemented summaries. Titles lead; details
appear underneath when useful.

Raw Events remain granular. Related Events may be grouped into an
**Incident** by explicit causal identity (Engagement, air strike,
training class, shipment), never merely because timestamps are close.

Example:

``` text
14:15–14:41  ENGAGEMENT — C3 Forest
             9 friendly casualties
             17 enemy casualties observed
             4 enemy squads detached
             Engagement ended
```

## 25.3 Detection and OBSERVE

Detection identifies persistent enemy entities. Repeat sightings update
the same entity. Detection may also identify observable activity: moving
northbound/southbound/eastbound/westbound, attempting to SECURE,
HOLDING, or OBSERVING. This does not reveal hidden Mission parameters.
Identified teams may be associated with a parent formation without
revealing its undiscovered total strength. Friendly discoveries become
faction-wide knowledge immediately in MVP1.

When a player-level formation executes OBSERVE, all subordinate teams
abstractly conduct reconnaissance. **Effort** controls deliberate
detection intensity, **Intel Threshold** controls completion, and
**Contact Posture** controls willingness to fight. OBSERVE does not
inherently make ordinary infantry stealthier or weaker.

## 25.4 Contact, AVOID, Support, and Detachment

Command activity may influence encounter generation, but **AVOID is
never a casualty shield**. An AVOID force may refrain from seeking
contact; an enemy that detects and chooses to prosecute it can still
attack it, and it fights at real capability.

An **available team** is combat-capable and not currently in an active Engagement.
An engaged team may request help when posture and perceived viability justify it.
An available supporting team must establish normal Contact with the known target.
Successful contacts sharing participants consolidate into one Engagement: Blue A
and Blue B versus Red A, not two copies of Red A. The squad name is a presentation
summary; individual teams and people remain the authoritative participants.

Detachment is an abstract maneuverability contest using terrain,
mobility, condition, initiative, pursuer intent, and seeded variance.
Failed detachment returns to normal Combat resolution.

## 25.5 Control Capture

Control is **dominance-gated capture**. A side must exceed the opponent
by the configured dominance threshold. Once eligible, capture fills over
time; a larger effective dominance gap fills faster, up to a maximum.
Even uncontested capture takes non-zero time.

If an established controller falls below the dominance threshold,
control is lost and the cell becomes **CONTESTED**. No side gains
capture while neither side meets the threshold. **NEUTRAL** means no
established controller/no active challenge to prior control. SECURE need
not eliminate every concealed enemy; it must establish sufficient
effective dominance. SECURE and HOLD use the same capture system.


## Shared world time and advancement pacing

All countries and systems share one world clock. A tick may be quiet or contain
many events. The live advancement screen stays close to committed world time;
batched report presentation must not conceal substantial already-resolved
simulation progress. Players can pause to read, or stop to change orders. Both
settle at a completed tick, and new orders affect future ticks without rewinding
past outcomes. Time zones, if added later, are local displays of the same instant.
