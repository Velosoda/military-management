**MILITARY MANAGEMENT**

**GAME DESIGN DOCUMENT**

Version 0.1 — Foundation / Pre-Prototype

*Persistent Military Management Simulation*

Status: Working source of truth. Established decisions are stated directly; unresolved mechanics are explicitly marked TBD.

# Document Purpose

This document defines the intended player experience, simulation model, major systems, rules, and interface philosophy for Project \[TBD\]. It is not a balance sheet and it is not a software architecture specification. Exact formulas, tuning constants, database structures, and implementation details belong in the Software Design Document (SDD) unless they materially define player-facing behavior.

The game is deliberately designed around a high-granularity persistent simulation presented through low-friction management interfaces. The player should make consequential military decisions without being required to micromanage individual soldiers in combat or race through menus in real time.

## Design Status Legend

| **Status** | **Meaning**                                                                                    |
|------------|------------------------------------------------------------------------------------------------|
| LOCKED     | Foundational decision. Change only if implementation or playtesting exposes a serious problem. |
| DEFINED    | Conceptually specified; details may still be tuned.                                            |
| TBD        | Open design question that does not currently block the overall architecture.                   |
| PROTOTYPE  | Exact behavior should be established experimentally rather than by document alone.             |

# Executive Summary

Project \[TBD\] is a persistent, turn-based military-management simulation in which the player serves as the senior professional military leader of a fictional nation. Across decades of peace, crisis, and war, the player recruits and develops personnel, organizes formations, maintains equipment, builds stockpiles and infrastructure, develops an officer corps, and positions forces. When the government issues a strategic directive, the player must accomplish a measurable military objective using the institution they actually built.

War is not a separate tactical game. The same persistent people, formations, equipment, ammunition, fuel, infrastructure, logistics networks, officers, and historical records continue into conflict. The player builds an operation as an evolving plan composed of Orders and Projects. The simulation advances one day at a time. Enemy action, incomplete information, casualties, logistics failures, and unexpected opportunities disrupt the plan. Operation commanders report what occurred, request resources, recommend changes, and exercise narrow emergency authority; the player decides how the plan changes.

The intended fantasy is not omniscient battlefield control. It is command through an institution: issuing operational intent, receiving imperfect reports, allocating scarce resources, trusting or replacing officers, and living with consequences that can be traced down to actual formations, equipment, and people.

## Core Pitch

A persistent military-management simulation where the player builds and maintains a nation's armed forces across decades of peace and war, then designs and continually revises military operations to accomplish political objectives using the force they actually built.

Useful shorthand: Football Manager, except war is the match — but the management layer remains the game before, during, and after the match.

## Core Player Experience

- Build an institution whose strengths, weaknesses, traditions, shortages, and personalities persist for years.

- Receive strategic problems from civilian government rather than choosing national policy directly.

- Construct operational plans from understandable action/resource buckets rather than tactical waypoints.

- Advance the simulation deliberately, one day at a time, with unlimited planning time between turns.

- Receive war primarily through reports and known information, then inspect the map and drill into underlying reality.

- Adapt plans when the enemy, logistics, terrain, casualties, or bad intelligence make the original checklist obsolete.

- Trace strategic consequences all the way down to real units, equipment, officers, and individual service members.

- Lose battles and even wars without necessarily ending the campaign; rebuilding after failure is part of the experience.

# 1. Design Pillars

| **Pillar**                  | **Design Rule**                                                                                                    |
|-----------------------------|--------------------------------------------------------------------------------------------------------------------|
| Persistent Institution      | Peace and war use the same military. Nothing important is reset merely because combat begins or ends.              |
| Command, Not Twitch         | Decision quality matters; menu speed and reflexes should not.                                                      |
| Plans Meet Reality          | Operations begin as deliberate plans and visibly mutate as events force adaptation.                                |
| Bottom-Up Consequence       | High-level outcomes derive from persistent lower-level entities wherever practical.                                |
| Imperfect Information       | The player commands from reports and estimates, not omniscient truth.                                              |
| Explainable Simulation      | Important changes leave reasons, records, and inspectable causal history.                                          |
| Natural Constraints         | Logistics, personnel, readiness, geography, compatibility, and time constrain the player before arbitrary caps do. |
| History That Never Happened | The simulation creates a searchable military history from actual events and persistent entities.                   |

## Anti-Pillars / Explicit Non-Goals

- Not a real-time strategy game.

- Not a tactical squad-control game.

- Not a grand-strategy head-of-state simulator.

- Not a full civilian economy simulator.

- Not a generative-AI general that plays the war for the player.

- Not a morality-meter game. Political, civilian, institutional, and diplomatic consequences should arise from state and events.

- Not a per-bullet or per-footstep simulation. Granularity is high only where it creates meaningful state or history.

# 2. Player Role and Authority

The player occupies the highest professional military leadership role: conceptually a Chief of Defense / General Staff equivalent. The exact fictional title is TBD. The player controls military organization, readiness, appointments, deployments, operational planning, resource allocation, and military advice.

The player is not the president, prime minister, monarch, or foreign minister. Civilian government determines strategic political intent and issues military Directives. The player determines the military means used to pursue those objectives, subject to resources, law/policy abstractions, and government confidence.

## Government vs. Player

| **Government**                              | **Player**                                               |
|---------------------------------------------|----------------------------------------------------------|
| Chooses strategic objective                 | Chooses military plan                                    |
| Sets urgency / political constraints        | Allocates forces and resources                           |
| Decides whether to accept peace             | Advises on military feasibility and ceasefire/peace      |
| May replace national leadership over time   | Develops and appoints military leadership                |
| Reacts to prolonged failure or disobedience | Can comply, delay, advise against, or potentially refuse |

Exact consequences for disobeying Directives and player dismissal remain TBD.

# 3. Time Model and Turn Structure

LOCKED: The game uses a daily command-turn structure. Time is stopped during the player's Command Phase. The player may inspect any available information and make decisions without time pressure. The player then selects Advance Day. The engine simulates the next 24 hours internally, potentially using smaller time slices for causality and combat resolution.

## Command Phase

- Read government, intelligence, logistics, personnel, and operation reports.

- Inspect the map and last-known/estimated positions.

- Review formations, equipment, stockpiles, readiness, casualties, and personnel.

- Promote personnel and appoint commanders.

- Create, modify, delay, cancel, or reorder operational Orders.

- Create or modify Projects.

- Allocate or reallocate formations, support, ammunition, fuel, replacements, and other resources.

- Adjust training, stationing, maintenance, and other institutional Orders.

- Review commander recommendations and emergency actions taken during the prior day.

## Simulation Phase

After Advance Day, the engine resolves movement, training, projects, logistics transfers, reconnaissance, detection, combat, support, casualties, equipment damage, civilian effects, enemy decisions, emergency command actions, territorial control, government/world reactions, and reporting.

The player does not intervene mid-day. This creates meaningful reliance on the officer corps without turning commanders into autonomous strategic players.

Internal simulation may use hourly, multi-hour, or event-driven ticks. This is an SDD/prototype decision and does not change the daily player cadence.

# 4. Core Campaign Loop

1.  Maintain — keep personnel, equipment, infrastructure, stockpiles, and formations functional.

2.  Prepare — train, recruit, procure, promote, deploy, exercise, fortify, and position resources.

3.  Receive Directive — civilian government defines a measurable strategic military objective.

4.  Plan Operation — create an operation and its initial sequence/dependencies of Orders and Projects.

5.  Execute — advance days; the persistent simulation attempts the plan.

6.  React — reports, enemy activity, shortages, casualties, and opportunities force plan changes.

7.  Recover — replace losses, repair equipment, reorganize formations, rebuild stocks and readiness.

8.  Prepare Again — the campaign continues through peace, crisis, future leaders, and future wars.

# 5. World Model

Strategic spatial hierarchy:

**WORLD → COUNTRIES → REGIONS → SECTORS / TARGETS**

## Countries

- Population and manpower base.

- Government and current national leader.

- Military forces and resources.

- Relations and threat perceptions toward other countries.

- War state and peace willingness.

- Relevant national military/economic capacity at an intentionally abstract level.

## Regions

Regions are the primary strategic geography unit. A region contains sectors, strategic targets, civilian population, terrain characteristics, infrastructure, forces, and defensive preparation.

- Political Owner — sovereign claimant/recognized owner.

- Military Control — friendly, enemy, contested, or rarely uncontrolled.

- Military Presence — actual formations and capabilities physically present.

- Preparedness — defensive works and other military preparation.

- Connections — neighboring regions/sectors and transport relationships.

## Sectors

Sectors provide the sub-regional spatial abstraction required for movement, contact, combat, local control, civilian exposure, and target defense. They may represent logical geographic areas such as a northern approach, forest line, city outskirts, port district, or valley rather than a visible hex grid.

## Strategic Targets

| **Target**      | **Primary Functional Contribution**                |
|-----------------|----------------------------------------------------|
| City            | Population and general infrastructure              |
| Military Base   | Staging, storage, maintenance, personnel support   |
| Port            | Maritime supply throughput                         |
| Airfield        | Aircraft basing and operational reach              |
| Transport Hub   | Land supply throughput and route connectivity      |
| Industrial Site | Equipment/ammunition production or repair capacity |

Targets are not victory points. They matter because they contribute capabilities to the war. Empty terrain can still become strategically important through geography, forces, FOBs, depots, fortifications, or supply routes.

# 6. Government, Leaders, and Directives

## National Leaders

National leaders periodically change and influence which reasonable strategic Directives the government selects and how long it tolerates costs. Leader behavior should derive from underlying tendencies such as aggression, caution, interventionism, frugality, pride, pragmatism, and persistence rather than arbitrary scripted personalities.

Initial implementation may use fixed terms/succession. Election/political survival simulation is not required for V1.

## Directives

A Directive is a government-to-player strategic military instruction. It contains an objective that the simulation can evaluate, a causal reason, and political context/urgency.

| **Field**           | **Example**                                                                                |
|---------------------|--------------------------------------------------------------------------------------------|
| Directive           | Restore Arden control over Damos                                                           |
| Reason              | Veyran forces crossed into Damos on May 3                                                  |
| Objective condition | Arden establishes military control; organized enemy presence falls below contest threshold |
| Urgency             | Critical                                                                                   |
| Deadline            | None unless the situation creates a genuine deadline                                       |
| Constraints         | TBD; may include politically meaningful boundaries or protected assets                     |

Time pressure should usually emerge from the world rather than an arbitrary countdown. Delay gives the enemy time to reinforce, fortify, exploit infrastructure, move into adjacent territory, damage assets, displace civilians, or create political consequences. Explicit deadlines are appropriate when the fiction itself contains one.

Directive completion, War State, and Peace Willingness are separate systems.

# 7. Personnel and Career Simulation

LOCKED: Every military member uses the same persistent Person/Soldier entity model. A commander is not a special NPC type; a commander is an officer assigned to a command position.

## Career Tracks

- Enlisted — generally develops stronger direct field/combat execution and technical specialties.

- Officer — begins at junior officer rank and develops leadership, planning, coordination, logistics, judgment, and command experience.

These are tendencies and role weightings, not hard statistical class walls.

## Potential Person Attributes

| **Category** | **Examples**                                                         |
|--------------|----------------------------------------------------------------------|
| Identity     | Name, age, origin, service date                                      |
| Career       | Track, rank, role, unit, qualifications                              |
| Physical     | Fitness, health                                                      |
| Combat       | Weapon skill, fieldcraft, composure                                  |
| Leadership   | Leadership, judgment, coordination                                   |
| Technical    | Logistics, engineering, intelligence, maintenance, specialty skills  |
| Tendencies   | Aggression, caution/risk tolerance, initiative, discipline, patience |
| Experience   | Combat, deployments, command experience                              |
| History      | Units, operations, wounds, promotions, awards, death/retirement      |

Exact V1 attribute list is TBD. Avoid attributes that do not materially affect simulation or player decisions.

## Derived Personality

Personality labels shown to the player are summaries derived from underlying tendencies. Example: Aggression 82 + Risk Tolerance 76 + Patience 31 may display as Aggressive / Impatient. The same system applies to a private and a general; impact differs because their authority differs.

# 8. Formation Hierarchy and Assignment

**Squad → Platoon → Company → Battalion → Brigade → Division**

Every formation is persistent, has a leader appropriate to its level, contains actual subordinate entities, and accumulates history. Squads are the principal low-level combat formation for resolution and aggregation.

## Formation Templates

Formation composition is governed by templates rather than generic headcount capacity. Templates define compatible roles/slots and parent-child organizational limits.

- New graduates are assigned based on qualification, location, priority, compatible vacancy, and organizational need.

- Personnel without a suitable vacancy enter a replacement pool at an appropriate base/location.

- New low-level formations can be created when enough compatible personnel exist and the parent organization has capacity.

- Understrength formations may receive replacements, continue understrength, or be consolidated.

- Consolidation preserves the historical fact that the original formation was depleted/deactivated rather than invisibly load-balancing people.

# 9. Recruitment, Training, and Promotion

## Training

- Basic enlisted training.

- Officer training.

- Special Forces selection/training.

- Additional job/specialty qualifications as needed by the eventual equipment/formation model.

Training facilities have finite capacity and consume time/resources. The player sets standards that define minimum acceptable outcomes. Higher standards produce fewer/slower graduates but improve quality; wartime desperation may justify lowering standards.

## Continuing Training

Units can receive a Training Order. Over time, relevant skills, cohesion, and readiness improve while equipment wears and ammunition/fuel may be consumed. The game does not require a detailed daily drill scheduler.

## Promotion

Promotions depend on rank requirements, experience, skills, vacancies, standards, and performance. Junior progression may be automated by policy. Senior promotions and command appointments are deliberate player decisions, and the daily stopped-time Command Phase explicitly supports careful comparison of candidates.

# 10. Equipment, Inventory, and Compatibility

The fundamental equipment abstraction is: item/model + compatibility + quantity + condition + support requirement/capability.

- Ammunition belongs to compatible weapon families rather than a generic ammo pool.

- Vehicles/equipment track operational, damaged/maintenance, unserviceable, and condition states at an appropriate aggregate or individual granularity.

- Training and combat consume actual compatible resources.

- Compatibility can matter more than nominal quality: an excellent weapon without ammunition, parts, or maintenance support is strategically weak.

## Unit Local Inventory

- Ammunition.

- Fuel.

- Food/general supplies.

- Medical supplies.

- Specialized consumables/equipment as required.

Deployable units carry local supply for their current activity. Resupply transfers resources from a base, depot, FOB, port, compatible unit, or usable captured stockpile and requires time.

# 11. Orders, Projects, and Operations

These are the core action abstractions. All three are resource-consuming containers, but they differ in purpose and resolution.

| **Type**  | **Definition**                                                   | **Example**                                   |
|-----------|------------------------------------------------------------------|-----------------------------------------------|
| Order     | Time + resources → continuing military behavior/action           | Advance 3rd Division into Western Sector      |
| Project   | Time + resources → completed physical/organizational asset       | Build FOB at Kessel                           |
| Operation | Organizes Orders/Projects/resources around a strategic objective | Operation Iron Gate: restore control of Damos |

## Order Model

An Order is a bucket built from an action, optional/required target, assigned tools/resources, and a small number of parameters. The player does not define tactical execution inside the bucket.

Conceptual form: ACTION + TARGET + ASSIGNED RESOURCES + PARAMETERS

### Initial Order Vocabulary

Advance, Attack, Hold, Defend, Recon, Withdraw, Relocate, Resupply, Rest/Reorganize, Support, Train.

This vocabulary is intentionally incomplete. New verbs should be added only when pseudo-play/prototyping demonstrates a real missing action.

## Projects

Initial project vocabulary includes Construct, Repair, and Fortify, with specific project types such as FOBs, depots, bridge repair, transport repair, and prepared defenses.

## Operations as Evolving Plans

LOCKED: An Operation is not an autonomous strategic AI. It is a persistent container and evolving checklist/timeline of planned, active, completed, failed, delayed, blocked, cancelled, inserted, and emergency Orders/Projects.

The player should be able to see the clean original plan gradually transform into the actual history of the operation. Completed, failed, and cancelled items remain visible rather than being deleted.

| **Plan State** | **Meaning**                                                              |
|----------------|--------------------------------------------------------------------------|
| Planned        | Future action intended but not yet executing                             |
| Blocked        | Cannot begin until a dependency/condition is satisfied                   |
| Active         | Currently executing                                                      |
| Stalled        | Executing but failing to make meaningful progress                        |
| Delayed        | Intentionally postponed; remains part of the plan                        |
| Completed      | Order achieved its defined completion condition                          |
| Failed         | Order ended without achieving its condition                              |
| Cancelled      | Removed from future execution because the plan changed                   |
| Emergency      | Inserted by commander under emergency authority during the simulated day |

## Dependencies

Future Orders may depend on prior Orders or conditions. Initial implementation can use simple explicit dependencies (e.g., Order 03 blocked by Order 02) rather than a complex workflow language.

## Planned vs. Committed Resources

A future Order may identify resources intended for later use without making them unavailable today. Resources become committed when the Order activates or the player explicitly reserves them. This allows plans to exist without freezing the entire military.

# 12. Operation Commanders and Authority

An Operation Commander is a real officer responsible for executing and reporting on the player's operational plan within the authority granted by existing Orders.

## Commander Responsibilities

- Coordinate execution beneath the player's abstraction.

- Handle tactical/local decisions required to carry out existing Orders.

- Report significant developments and summarize subordinate information.

- Request resources.

- Assess threats, shortages, progress, and opportunities.

- Recommend modifications to the plan.

- Ask for authorization when a meaningful operational change exceeds existing authority.

- Exercise limited emergency authority when waiting for the next Command Phase would be operationally absurd or catastrophic.

## What Commanders Do Not Normally Do

- Create new strategic objectives.

- Arbitrarily redesign the player's operation.

- Move major formations between unrelated operational purposes without authorization.

- Expand geographic/political scope without authorization.

- Consume major strategic resources not allocated or authorized.

- Abandon a major objective merely because their internal AI prefers another plan.

## Emergency Authority

During the simulated day, commanders and subordinate leaders may take immediate survival/tactical actions and may issue a limited Emergency Order when necessary to preserve the force, prevent imminent collapse, or respond to a sudden threat that cannot reasonably wait until the next Command Phase.

Emergency Orders are automatically inserted into the Operation Plan and reported to the player at the next command opportunity. The player inherits the changed situation and may continue, modify, or cancel the emergency action.

Example: a major counterattack threatens 3rd Division. Gen. Hale commits 7th Armored Brigade under emergency authority. The next day, the player sees the Emergency Order in the plan, the reason for it, and the resulting state.

## Commander Competence

Commander quality should affect decisions, coordination, reporting, estimates, timing of requests, logistics anticipation, and response to surprise rather than applying a generic combat-stat bonus.

- High logistics skill may request ammunition before a shortage becomes critical.

- High judgment may identify an untenable attack earlier.

- High planning/coordination may allocate subordinate effort more effectively inside an Order.

- Poor officers may misestimate enemy strength, report late, waste support, or react slowly.

Commander recommendations are not omniscient. They are derived from the information available to that commander and can be wrong.

# 13. Command and Information

The information chain is a first-class simulation concept:

**REALITY → OBSERVATION → UNIT REPORT → COMMAND ESTIMATE → PLAYER INBOX / MAP**

The Inbox is the player's primary first interaction with war. The map is a different representation of what has been observed/reported, not a magical source of truth.

- Reconnaissance improves observations.

- Communications problems may delay or degrade reports.

- Officer competence may affect reporting quality.

- Enemy positions can become stale and remain as timestamped estimates until updated.

- Reports should distinguish known facts, estimates, uncertainty, and recommendations where useful.

## Commander Report Pattern

A useful commander report answers four questions: What happened? What does it mean? What is needed? What is recommended? The player remains free to reject the recommendation and allocate less than requested.

# 14. Detection, Contact, and Combat

## Detection and Contact

Hostile forces sharing a sector may detect one another based on presence/density, activity/order, reconnaissance capability, terrain/cover, signatures, defensive preparation, and time. The conceptual progression is Unknown → Detected → Contact → Engagement.

Detection does not automatically cause combat. Existing Orders and engagement policy determine whether formations seek, accept, avoid, or disengage from contact.

## Engagement Policy

A small operational policy parameter may communicate broad intent, such as Avoid Contact, Defensive, Standard, or Aggressive. The exact naming and effects are TBD. This should not become a legal ROE simulator.

## Who Participates

Combat is resolved through actual low-level formations, primarily squads. When contact occurs, a subset of actual squads in the relevant sector becomes engaged based on location, activity, frontage/terrain, and availability. Additional squads may enter or leave an ongoing engagement over time.

## Derived Squad State

Squad-level combat behavior derives from the actual members, leader, equipment, supplies, and circumstances. Aggregation is semantically appropriate rather than always a simple arithmetic mean.

| **Derived State**  | **Primary Inputs**                                                       |
|--------------------|--------------------------------------------------------------------------|
| Combat proficiency | Participating soldiers, training, experience, weapons                    |
| Resolve            | Individual tendencies, experience, casualties, exhaustion, situation     |
| Cohesion           | Familiarity, training, leadership, casualties, suppression, replacements |
| Leadership         | Disproportionately influenced by current squad leader/NCO                |
| Suppression        | Incoming fire/effects, cover, duration, leadership, prior state          |

## Behavioral Outcomes

Resolve, cohesion, suppression, orders, and immediate circumstances determine whether a squad is effectively fighting, hunkered down/pinned, attempting to withdraw, broken, or potentially surrendering.

## Combat Outputs

9.  Personnel and equipment losses — persistent physical damage.

10. Cohesion/suppression change — temporary or recoverable reduction in effective fighting ability.

11. Position/progress — local territorial or positional change within the sector.

Exact casualty and equipment-loss equations are PROTOTYPE work. Resolution should calculate aggregate effects for participating entities, then attribute losses to actual personnel/equipment so history remains grounded.

## Support

Artillery, air, naval, engineering, and other support are actual resources, not abstract buffs. Requests depend on threat, priority, range, availability, communications, and ammunition/fuel. Support consumption must remove compatible resources and can create its own historical events.

## Engagement End

Engagements persist across internal combat ticks. Each side evaluates position viability using losses, remaining capability, ammunition, cohesion, enemy estimate, supply, retreat route, position importance, commander tendencies, and orders. If continuing is no longer viable, a force may withdraw; if no viable retreat exists and collapse conditions are met, surrender becomes possible.

# 15. Aggregation Up the Hierarchy

Lower-level state bubbles upward as summaries rather than being replaced by independently invented higher-level morale/combat numbers.

**Soldiers → Squads → Platoons → Companies → Battalions → Brigades → Divisions → Operation Assessment**

Aggregation must preserve important distributions. A company with nine healthy squads and one collapsed squad should not hide the collapsed squad behind a strong average. Higher-level summaries should include counts/states such as operational, suppressed, combat ineffective, understrength, and unavailable alongside averages where useful.

# 16. Territorial Control and Fronts

Control emerges from meaningful, sustainable military presence. Individual target capture alone does not automatically capture an entire region.

- If both sides maintain meaningful sustainable presence, the relevant sector/region is contested.

- If one side withdraws, is destroyed, surrenders, or becomes unable to meaningfully contest, the remaining side becomes uncontested presence.

- Small incursions do not instantly flip a region.

- Targets can change hands while the larger region remains contested.

- Fronts emerge from the boundaries between opposing controlled/contested areas; they are not bespoke scripted objects.

Exact thresholds for 'meaningful sustainable presence' are TBD/prototype.

# 17. Terrain and Defensive Preparation

Terrain modifies capabilities at the formation/sector level rather than simulating every tree, building, or trench.

| **Example Terrain Effect** | **Illustrative Effect Only**                                                                      |
|----------------------------|---------------------------------------------------------------------------------------------------|
| Dense Forest               | Reduced mobility, armor effectiveness, reconnaissance, and long-range fire; increased concealment |
| Urban                      | Restricted mobility/visibility; increased cover, civilian exposure, and close combat              |
| Open                       | Higher mobility/observation; greater exposure                                                     |

Defensive Preparation is a persistent sector/position property built through Projects and time. Higher preparation increases defensive advantage and may include basic positions through extensive fortified networks.

Stalemate is emergent: attacker capability approaches defender capability plus defensive advantage while progress remains negligible and resources/lives continue to be consumed.

# 18. Logistics

Strategic flow:

**Production / Acquisition → Stockpile → Transport Network → Base / Regional Stockpile → Unit / Operation Allocation → Consumption**

## Resupply

Resupply is an Order and takes time. Units may:

- Remain engaged and receive limited resupply.

- Pause/hold for more effective resupply.

- Withdraw to a secure point for major replenishment/reorganization.

The player should not manually route individual trucks. The system may automatically select an appropriate source based on availability, compatibility, route, travel time, throughput, and reserve policy, with player override where strategically meaningful.

## Isolation

Disconnected forces consume local cargo until shortages reduce readiness and combat effectiveness. A pocket must break out, be relieved, withdraw before closure, receive feasible air/sea supply, or eventually collapse/surrender.

Exact routing, throughput, delivery priority, interruption, captured-stock compatibility, and engaged-resupply rates remain TBD and are major SDD/prototype items.

# 19. Civilians

Civilians are represented as population groups/pools by sector rather than individual persistent entities. Combat in populated sectors creates civilian exposure based on population, intensity, weapon types, duration, bombardment, terrain/urban density, and evacuation/displacement.

- Civilian losses/displacement can affect domestic support, recruitment willingness, unrest, and confidence.

- Enemy civilian harm can increase grievance, resistance, recruitment, or war support.

- International actors may react through relations, support, sanctions, or aid systems later.

There is no universal morality meter; reactions come from affected people, institutions, and governments.

# 20. Enemy Military AI

Enemy countries use the same world rules and resources as the player. Their military controller maintains broad force-management goals based on country size, threat, resources, and leader preferences, then attempts to satisfy government Directives with actual available formations.

- Active personnel / reserve targets.

- Border and strategic-target coverage.

- Ammunition and readiness reserves.

- Training pipeline.

- Deployment and operational response to threats.

AI should not receive invisible replacement troops, ammunition, or equipment. Destroyed depots, isolated units, and committed formations constrain it just as they constrain the player.

Difficulty should primarily affect planning quality, prioritization, response speed, estimate accuracy, and wastefulness rather than hidden stat/resource bonuses.

Detailed AI planning algorithms are SDD/prototype work.

# 21. War State, Peace, and Termination

Directive completion does not automatically end a war. Governments independently evaluate whether continued fighting is worthwhile.

- Territory lost/held.

- Military casualties and strength remaining.

- Civilian casualties/displacement.

- Supply and economic strain.

- Government stability/confidence.

- Directive progress.

- Enemy threat.

- Leader tendencies.

The player can provide military advice on ceasefire/peace. The national leader/government makes the political decision. Peace terms may create new military Directives, such as withdrawing from occupied territory or redeploying forces.

Detailed negotiation UI and treaty system can remain small in V1.

# 22. Economy, Procurement, and Resource Origin

TBD — this is the largest remaining strategic-system gap. The game requires a bounded explanation for where money, equipment, ammunition, fuel, construction material, and replacement capacity originate so that long-term rebuilding has meaningful constraints.

Minimum required future model:

- Defense budget or equivalent national military resource constraint.

- Procurement orders and delivery time.

- Ammunition/equipment production or acquisition capacity.

- Fuel and construction-resource availability.

- Wartime expansion / emergency procurement.

- Country wealth/capacity differences.

The game does not need a full civilian macroeconomy. The economic layer should exist only to make military preparation, expansion, replacement, and recovery meaningfully constrained.

# 23. History, Events, and In Memoriam

Every meaningful persistent entity has an ID. Important occurrences create events that reference involved entities. Events exist to record meaningful state changes and historical relationships, not every atomic action.

## Examples of Events

- Training begins/completes.

- Promotion, appointment, retirement.

- Formation relocation.

- Operation/order/project begins, changes state, completes, fails, or is cancelled.

- Region/sector/target control changes.

- Major engagement/support strike.

- Soldier wounded/killed.

- Vehicle destroyed.

- Commander request/emergency order.

- FOB/defense/repair project completed.

- Peace proposal/treaty implementation.

Every bullet fired is not an event. Shots/ammunition are consumption counters inside combat resolution.

## In Memoriam

All deceased service members remain searchable and inspectable through an In Memoriam archive. The same personnel record used while alive remains available, including service history, units, training, deployments, wounds, promotions/awards, and death context.

This is not limited to notable personnel. The game may highlight exceptional records, but history is universal.

Adjacent archives may include Veterans and Military History. The long-term tonal goal is a 'Wikipedia for a history that never happened.'

# 24. Interface Philosophy

## Primary Surfaces

| **Surface**             | **Purpose**                                                                             |
|-------------------------|-----------------------------------------------------------------------------------------|
| Inbox / Command Reports | First contact with changing world; reports, requests, warnings, recommendations         |
| Strategic Map           | Known/estimated spatial state, operations, units, targets, routes, control, uncertainty |
| Operation Plan          | Evolving checklist/timeline of Orders and Projects                                      |
| Military Organization   | Formation hierarchy, readiness, assignments, commanders                                 |
| Personnel               | Search, compare, promote, inspect careers                                               |
| Logistics / Stockpiles  | Resource availability, allocations, transit, shortages                                  |
| Training / Recruitment  | Pipelines, standards, capacity, graduates                                               |
| History / In Memoriam   | Persistent records and causal history                                                   |

## Drill-Down Principle

The UI should allow the player to move from a strategic summary to the persistent entities underneath it. A division report can drill into battalions, companies, platoons, squads, and ultimately individual personnel where appropriate.

## Inspectable Numbers

Important numbers should be explainable. If readiness, relationship, control, or combat assessment changes, the UI should expose the major contributing causes rather than presenting unexplained opaque scores.

# 25. Worked Campaign Scenario — System Pressure Test

This scenario is intentionally not a scripted mission design. It demonstrates how the major systems are expected to connect and highlights where future TBD rules must eventually be supplied.

## Phase A — Peace

12. The player recruits 500 candidates. They enter basic training at facilities with finite capacity.

13. Training standards determine minimum fitness, discipline, and combat fundamentals. Graduates exceed, barely meet, or fail standards.

14. Graduates are assigned to compatible vacancies in existing formation templates. Overflow enters replacement pools; new squads may form when requirements are met.

15. A promising junior officer accumulates experience, is promoted over years, commands progressively larger formations, and becomes a candidate for senior command.

16. The player trains formations, maintains equipment, stockpiles compatible ammunition/fuel, constructs/maintains bases, and positions forces near Damos.

## Phase B — Directive

17. Veyran forces cross into Arden's Damos Region.

18. Government issues Directive: Restore Arden military control over Damos. Objective is measurable through military control and organized enemy-presence thresholds.

19. The player appoints Gen. Hale as Operation Commander and creates Operation Iron Gate.

## Phase C — Initial Plan

| **Seq.** | **Plan Item**                                          | **Initial State**  |
|----------|--------------------------------------------------------|--------------------|
| 01       | Recon Western Damos — Recon Battalion                  | Planned            |
| 02       | Advance into Western Sector — 3rd Division + artillery | Blocked by 01      |
| 03       | Advance toward Damos City                              | Blocked by 02      |
| 04       | Secure Damos City                                      | Blocked by 03      |
| 05       | Advance toward Port                                    | Blocked by 04      |
| 06       | Secure Port                                            | Blocked by 05      |
| P1       | Construct FOB at Kessel — Engineers                    | Planned / parallel |

## Phase D — Day Turns and Disruption

20. Player selects Advance Day. Recon executes. Enemy movement also occurs. Reports are generated from what was actually observed.

21. Recon succeeds sufficiently; Order 02 becomes available. Player activates the advance and commits the assigned formations/resources.

22. During the next simulated day, actual squads from 3rd Division encounter Veyran squads in Western Sector. Engagements consume ammunition, create suppression/cohesion effects, casualties, equipment damage, and positional changes.

23. Simultaneously, Veyran 9th Division advances toward Kessel. 7th Armored Brigade is threatened. This was not part of the player's original assumption.

24. Gen. Hale uses emergency authority to commit an available formation to prevent immediate collapse of the supply corridor. An Emergency Order is inserted into Iron Gate.

25. The next Command Phase opens with Hale's report: what happened, what it means, what she needs, and what she recommends.

26. The plan now visibly contains the stalled advance, the emergency reinforcement, and downstream Orders marked delayed/blocked.

27. The player chooses whether to reinforce Kessel, suspend the Damos advance, continue despite risk, reassign artillery, create a new Project, or abandon parts of the original plan.

## Phase E — Logistics and Replacement

28. Sustained fighting depletes local ammunition/fuel. Hale requests 22,000 artillery rounds; the player can allocate all, some, or none.

29. A Resupply Order transfers compatible stock from an appropriate depot through available routes. Transit takes time and route throughput matters.

30. Casualties leave actual squads understrength. Replacement priority sends compatible personnel from pools; severely depleted formations may operate understrength or consolidate.

31. Wounded/killed personnel and destroyed equipment remain part of permanent history. Dead personnel appear in In Memoriam.

## Phase F — Resolution

32. The player repeatedly revises the Operation Plan as enemy actions and reports change the situation.

33. When Arden maintains meaningful sustainable presence and Veyran organized presence falls below the contest threshold, Damos military control becomes Arden-controlled.

34. The government Directive is satisfied, but war may continue elsewhere.

35. If political leadership later accepts peace, the government may issue implementation Directives such as withdrawal/redeployment.

36. The player enters recovery: replacements, repair, reorganization, retraining, promotion, stockpile rebuilding, and institutional lessons persist into the next crisis.

## Scenario Validation Result

The scenario connects the major systems without requiring a tactical RTS layer or an autonomous general capable of inventing campaigns. The largest remaining 'somehow' transitions are economic/resource origin, detailed logistics resolution, combat mathematics, AI planning quality, and exact control thresholds. These are explicitly tracked below.

# 26. Open Design Questions / Backlog

| **Priority** | **Question**                                      | **Current Direction**                                                   |
|--------------|---------------------------------------------------|-------------------------------------------------------------------------|
| Critical     | Economy/procurement/resource origin               | Strategic military economy only; no full civilian economy               |
| Critical     | Exact logistics routing/throughput                | Distributed stockpiles + automatic source selection + meaningful routes |
| Prototype    | Combat casualty/equipment equations               | Aggregate resolution → attribution to actual entities                   |
| Prototype    | Cohesion/suppression tuning                       | Derived squad behavior with higher-level summaries                      |
| Prototype    | Meaningful-presence/control thresholds            | Sustainable presence; avoid instant control ping-pong                   |
| Critical     | Enemy operational planning algorithm              | Same rules/resources; finite actions; no cheating                       |
| TBD          | Exact Order fields and complete vocabulary        | Keep small; discover missing verbs through pseudo-play                  |
| TBD          | Government confidence / disobedience consequences | Potential dismissal, budget/autonomy effects                            |
| TBD          | Campaign-ending conditions                        | War loss usually not Game Over; national collapse may be                |
| TBD          | Peace negotiation detail                          | Small V1; government decides, player advises                            |
| TBD          | Leader succession/political survival              | Simple fixed succession initially                                       |
| TBD          | Awards/medals and notable-person highlighting     | History universal; highlighting optional                                |
| TBD          | Detailed air/naval force abstractions             | Must fit same resource/order/operation philosophy                       |

# 27. Prototype Priorities

The first prototype should prove the command loop with menus, numbers, reports, and a simple map before expanding content.

37. Daily Command Phase → Advance Day → report cycle.

38. Country / Region / Sector graph with military presence and simple control.

39. Persistent people, squads, and a minimal formation hierarchy.

40. A small equipment/ammunition inventory model.

41. Operation Plan with Order dependencies and state changes.

42. Movement, detection, squad participation, and simplified engagement resolution.

43. Commander report/request/recommendation and Emergency Order insertion.

44. Basic logistics transfer with travel time and consumption.

45. Event/history records and drill-down from operation → unit → squad → person.

46. Simple enemy controller capable of moving/holding/attacking with the same abstractions.

## Prototype Success Criteria

- A player can build a small force in peace and take the exact same force into war.

- A government Directive produces a measurable military problem.

- The player can create a multi-step Operation Plan and advance days.

- Enemy action can invalidate the plan and force a meaningful revision.

- A commander can report the disruption and insert a justified Emergency Order.

- Combat/logistics losses persist and materially change later choices.

- The player can trace at least one casualty from strategic operation down to an actual person record.

- The operation timeline reads like a plausible history of what was planned, what failed, and what replaced it.

# 28. Locked Foundation Summary

- Persistent military institution across peace and war.

- Player is senior military leadership, not national political leadership.

- Daily stopped-time Command Phase followed by Advance Day simulation.

- Government Directives have measurable strategic military objectives.

- World → Country → Region → Sector/Target spatial hierarchy.

- Political ownership, military control, and military presence are distinct.

- One persistent Person/Soldier model; commanders are officers in roles.

- Personality derives from shared tendencies/stats.

- Formations aggregate from actual subordinate entities.

- Orders are action/resource buckets; Projects are time/resource asset buckets.

- Operations are persistent evolving plans/checklists, not autonomous AI agents.

- Player creates/revises operational plans; commanders execute, report, request, recommend, and use narrow emergency authority.

- Emergency Orders are inserted into the plan/history automatically.

- Combat uses actual low-level formations, primarily squads.

- Combat outputs physical loss, suppression/cohesion change, and positional progress.

- Logistics uses actual compatible resources and local inventories.

- Inbox/reports are the primary war interface; map represents known/reported state.

- Important events and entities retain causal historical records.

- All service members remain inspectable; In Memoriam is universal.

- Enemy AI obeys the same physical/resource constraints.

- Losing battles/wars ordinarily does not end the campaign.

# 29. Handoff to Software Design Document

The SDD should treat this GDD as its source of player-facing truth. It must translate these systems into explicit entities, state machines, relationships, update order, simulation services, invariants, persistence strategy, deterministic/reproducible simulation choices, UI read models, and test/prototype plans.

The SDD must not silently solve TBD game-design questions by embedding arbitrary behavior in code architecture. Where implementation requires a placeholder, it should be isolated and labeled so the game rule can be replaced after prototyping.
