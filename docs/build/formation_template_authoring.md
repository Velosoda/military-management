# Formation template authoring

Design work for PERS-02-T08. The [GDD](Military_Management_Game_Design_Document.md)
and [SDD](Military_Management_Software_Design_Document.md) remain authoritative.
PERS-02-T09 implements catalog validation and domain/native creation APIs. There is
no worksheet converter or player-facing formation creation UI. See its
[usage handoff](../pull_requests/PERS-02-T09.md).

## Scope

MVP implements what team combat and its prerequisite personnel assignments need.
Real-world reference organizations are a guide, not a requirement to implement every
support element. The initial catalog and compatibility contract below are the
implementation input; course staffing and larger training establishments remain
with the training tickets.

Templates describe organization. Simulation systems supply behavior. A transport
squad definition alone cannot transport troops or supplies.

## Current catalog direction

The reusable content definition versus persistent campaign instance distinction is
agreed. The updated combat design requires actual teams beneath squads, not labels.
The initial rifle squad has a direct squad leader plus two four-person teams. Each
team has a team leader, automatic rifleman, grenadier and rifleman. The player issues
orders to squads and larger formations; the simulation handles teams.

The MVP rifle core has three rifle squads per platoon, three platoons per company,
and three companies per battalion, with one direct officer leader at each of these
higher levels. Dedicated weapons squads are post-MVP. Reconcile the existing
four-squad platoon target during implementation without rewriting saved formations
silently. Training squads retain nine trainee slots and optional student duties;
regular NCO instructors are separate. Start with the agreed recruit squad template;
do not invent fixed company/class sizes ahead of the training-capacity design.

Templates must allow many compositions without a new class per template. Completed
Basic Training is the initial rifle-role course gate; no specialist weapon certificate
is required for MVP. Regular leader eligibility remains separate, with emergency
acting duties following the agreed succession policy. This is a game simplification,
not a claim that real Basic Combat Training completes all infantry training.

The GDD's team leadership and shared-engagement rules govern leader attachment,
exposure, firing and succession. More participating soldiers/equipment provide a
natural advantage, not a whole-squad modifier. Cohesion/morale meters are deferred.

## Initial template catalog and compatibility

The identifiers below are the initial catalog keys. Use one
initial military type, `infantry`; operational/training is the separate purpose.
Rifle and recruit describe templates rather than adding a type for each composition.
Officer-course organization and additional military types belong to later catalog
work, not implicit variants of the enlisted recruit template.

| Template key             | Echelon / purpose       | Child templates   | Direct billets                                       | Total positions when fully instantiated  |
| ------------------------ | ----------------------- | ----------------- | ---------------------------------------------------- | ---------------------------------------- |
| infantry-rifle-team      | Team / operational      | None              | Team leader, automatic rifleman, grenadier, rifleman | 4                                        |
| infantry-rifle-squad     | Squad / operational     | 2 rifle teams     | Squad leader                                         | 9                                        |
| infantry-rifle-platoon   | Platoon / operational   | 3 rifle squads    | Platoon leader                                       | 28                                       |
| infantry-rifle-company   | Company / operational   | 3 rifle platoons  | Company commander                                    | 85                                       |
| infantry-rifle-battalion | Battalion / operational | 3 rifle companies | Battalion commander                                  | 256                                      |
| infantry-recruit-squad   | Squad / training        | None              | 9 enlisted recruit/trainee positions                 | 9 trainees; instructor staffing separate |

These are authorized positions, not automatically generated people or a complete
real Army establishment. Training squads are a deliberate leaf-template exception:
they do not need combat teams to enroll trainees. Operational teams need a squad
parent and cannot receive player orders independently. Squads and larger supported
levels can remain standalone. Parent and child share campaign, country and purpose.

Compatibility is data-defined within validated echelon rules. In the implemented
catalog, `children` defines what gets created; `compatibleChildren` lists all accepted
child IDs/revisions, including alternatives that should not be created by default. Initially allow only
the catalog child relationships above; adding a new compatible composition is a
reviewed content change, not an automatic permission for arbitrary nesting.
Template counts describe creation targets, not minimum strength or hard membership
limits. Vacancies and missing children remain valid; departures do not recreate them.

Examples for implementation tests:

- Create a rifle company: 1 company, 3 platoons, 9 squads, 18 teams, 85 vacant billets;
  no people, inventory assignments or automatic appointments are created.
- Transfer a rifle squad between operational infantry platoons in one country:
  preserve its ID, teams, billets and history, using the existing stale-parent guard.
- Substitute a reviewed revision of the rifle-team composition: allow it only when
  the parent compatibility declaration accepts it. Changing the catalog alone does
  not alter any existing team's positions. Reorganization commands remain deferred.
- Reject a recruit squad under an operational platoon, a platoon under a squad,
  a foreign-country child, unknown template/type, and recursive template references.
- Keep an understrength formation valid; readiness and operational eligibility are
  separate from structural creation. Never invent equipment or soldiers to fill gaps.

All operational rifle positions require completed Basic Training; normal leaders
also require the categories below. Recruit positions admit unqualified enlisted
recruits and must not require the certificate they are training to earn. No new
specialist certificate is required for rifle roles. Instructor assignment is a
regular-NCO training-system responsibility, not an extra automatically filled slot.

The common intended equipment profile is one helmet, body armor and clothing item
per operational person, plus the role weapon requirements below. Empty slots remain
valid under shortages. No exact armor/item model or damage value is chosen here.
Recruit slots do not impose an operational loadout requirement; training equipment,
consumption and instructor ratios belong to TRAIN/INV. This does not mean recruits
receive no clothing, food or equipment: provisioning is a separate operation.

## Agreed leadership categories

| Position                   | Required category    | US Army rank reference, not yet a hard eligibility rule |
| -------------------------- | -------------------- | ------------------------------------------------------- |
| Team leader                | Enlisted NCO         | Sergeant                                                |
| Rifle/weapons squad leader | Enlisted NCO         | Staff sergeant                                          |
| Platoon leader             | Commissioned officer | Lieutenant                                              |
| Company commander          | Commissioned officer | Captain                                                 |
| Battalion commander        | Commissioned officer | Lieutenant colonel                                      |

Reference: [US Army ranks and responsibilities](https://www.army.mil/ranks/index.html).
The one-leader headquarters is an agreed game simplification, not a complete Army
staff. Team leaders occupy leadership billets within their persistent teams.

NCO is a rank category within the enlisted career track, not a third career track.
Templates express an officer or enlisted-NCO requirement; PERS-03-T01 defines rank
categories and exact billet/rank compatibility. A private does not qualify for an
NCO billet solely because they are enlisted. Officer recruits do not qualify solely
because their career track is officer. Permanent promotions are separate. Acting succession follows the GDD policy and
PERS-03-T05; template creation itself never promotes or appoints someone.

## English worksheet

Copy this section for each proposed template. Write `None` or `Undecided` explicitly
instead of letting an omitted field silently become a game rule.

| Question                                                | Answer to supply                                                                      |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| What is its stable template identifier and revision?    | A unique identifier; changes produce a reviewed revision.                             |
| What is its display title?                              | A template title, separate from an instantiated unit's official name.                 |
| What service, era and reference is it based on?         | Source link/date and deliberate game simplifications.                                 |
| What echelon is it?                                     | Team, squad, platoon, company or battalion in the planned model.                      |
| What military type is it?                               | An approved enum value; propose new values explicitly.                                |
| Is it operational or training?                          | Purpose, separate from military specialization.                                       |
| Which parent templates accept it?                       | Explicit compatibility; note whether standalone creation is allowed.                  |
| What child formations does it create?                   | Child template identifiers, revisions and counts.                                     |
| What positions belong directly to it?                   | Role, count, qualification requirements and any command responsibility.               |
| Are positions grouped for display?                      | Persistent teams for operational squads; optional student-duty labels for recruits.   |
| What equipment does each position or formation require? | Approved equipment categories and quantities; requirements do not allocate inventory. |
| Which subordinate substitutions are allowed?            | Approved alternatives without silently weakening compatibility.                       |
| What existing simulation capabilities does it need?     | Identify any missing system before claiming the template is playable.                 |
| What remains out of scope?                              | Unsupported roles, equipment, behavior and unresolved decisions.                      |

Creating instances makes vacancies. Recruitment, qualification, assignment and
inventory supply fill them through their own commands. Changing catalog data does
not change existing instances; reorganization is separate future work.

## Rifle squad - agreed roles

The Army reference describes a squad leader and two four-person teams, each with a
team leader, automatic rifleman, grenadier and rifleman. See the
[Army infantry organization discussion](https://www.armyupress.army.mil/Journals/Military-Review/English-Edition-Archives/May-June-2018/Basic-Infantry-Building-Block/).
The nine-person role composition is agreed. The platoon's separate weapons squad
is a different composition; approval of the rifle squad does not approve that roster.

| Position           | Count | Group |
| ------------------ | ----- | ----- |
| Squad leader       | 1     | None  |
| Team leader        | 1     | A     |
| Automatic rifleman | 1     | A     |
| Grenadier          | 1     | A     |
| Rifleman           | 1     | A     |
| Team leader        | 1     | B     |
| Automatic rifleman | 1     | B     |
| Grenadier          | 1     | B     |
| Rifleman           | 1     | B     |

Teams remain in one squad for player commands but resolve combat as elements. Count each
person once; vacancies do not contribute imaginary firepower. Basic Training is the MVP course gate; rank/leadership eligibility remains a
separate policy. Equipment requirements describe authorized loadouts, not supplied items.

## Rifle-squad equipment baseline and training clarification

The user's equipment outline describes each four-person team. Following the Army
rifle/grenade-launcher arrangement, the reference loadout is:

| Position                       | Required weapon categories          |
| ------------------------------ | ----------------------------------- |
| Squad leader                   | Rifle/carbine                       |
| Team leader (each team)        | Rifle/carbine                       |
| Automatic rifleman (each team) | Squad automatic weapon              |
| Grenadier (each team)          | Rifle/carbine plus grenade launcher |
| Rifleman (each team)           | Rifle/carbine                       |

Thus each team has three rifles/carbines, one launcher and one automatic weapon;
the full squad has seven rifles/carbines, two launchers and two automatic weapons.
The grenadier's launcher supplements the rifle. These are equipment categories,
not chosen item models, damage values, ammunition quantities or a decision on how
attachments are stored in inventory. Those remain equipment-system work.
[Army grenadier reference](https://www.benning.army.mil/Infantry/DoctrineSupplement/ATP3-21.8/chapter_03/RoleoftheMech/Responsibilities/sample.html).

Training slots must admit recruits who have not yet earned Basic Training.
Completing a course produces a persistent certificate; enrollment or partial
progress does not. Additional courses can later be required by other templates
without replacing the basic certificate model. Officer training remains separate
future work under the existing training decisions.

A recruit acting as a student team leader is still a recruit. Such a training duty
must not grant NCO rank, operational leader eligibility or a completed certificate.
Actual Army training includes professional drill sergeants and officer leadership;
do not mistake student roles for that cadre. See the
[Army basic-training leadership description](https://www.army.mil/article/220289/lieutenants_to_become_bct_leaders).

Agreed MVP training simplification: nine trainee slots per training squad, with
optional student-leader duties rather than qualified operational weapon billets.
Student duties do not add a tenth trainee position. Instructors are regular enlisted
NCOs, such as sergeants, assigned to training separately from trainee slots. MVP does
not require a drill-sergeant specialization, qualification or separate career track.
Keep class capacity configurable; instructor counts, staffing effects and exact
instructor rank eligibility belong to the training/rank policy tickets. Do not infer
one instructor per squad or create staff automatically. Training formations remain
ineligible for operational missions.

## Content definition example - English worksheet

This is an English description of authored content, not a runtime API or a chosen
serialization format:

```text
Template: Infantry rifle company
Revision: 1
Echelon: Company
Military type: Infantry
Purpose: Operational
Children: 3 infantry rifle platoons
Direct positions: Company commander x 1 (commissioned officer)
```

The developer supplies a definition once; the generic creation system reads it and
creates the specified structure. The implementation uses one shared JSON catalog at
`packages/domain/src/formation/catalog.json`, embedded by native Rust and imported by
TypeScript. This English example is illustrative, not executable JSON. Incomplete
definitions reject before creation.

The same distinction applies to an illustrative weapon definition:

```text
Name: M4A1
Capacity: 30
Damage: 3
```

These are the user's conceptual example values, not approved weapon balance or a
damage-system decision. Authoring a definition makes that weapon type available to
the relevant game systems. Procurement or scenario creation would separately put
actual instances into campaign inventory. Content describes properties; existing
code interprets them. A genuinely new behavior still needs implementation.

No type, role or equipment name becomes valid merely by entering arbitrary text.
Definitions must be validated against the supported schema and referenced content.

## Army reference outline - not the implemented catalog

Organization varies by era and light/mechanized/Stryker configuration. Select a
specific baseline before assigning exact support headcounts. Do not mix tables
from different eras and present the result as a complete real-world establishment.

| Level                 | Reference outline                                                                    | MVP treatment                                                                            |
| --------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Rifle squad           | Squad leader and two fire teams                                                      | Agreed roles; teams are combat elements, squads are player-commandable.                  |
| Rifle platoon         | Rifle squads, weapons squad and headquarters                                         | MVP uses three rifle squads; the legacy fourth weapons squad is deferred.                |
| Rifle company         | Headquarters and rifle platoons with supporting elements                             | Keep combat-essential structure; do not instantiate every support element automatically. |
| Infantry battalion    | Rifle companies, headquarters and supporting elements                                | Three rifle companies plus one officer battalion commander; full staff deferred.         |
| Support organizations | Examples include transport, medical, reconnaissance, mortar and sustainment elements | Reference/future expansion only unless a combat dependency requires them.                |

Sources beyond the squad reference:

- [Army infantry doctrine supplement](https://www.benning.army.mil/infantry/DoctrineSupplement/ATP3-21.8/): distinguish rifle, mechanized and Stryker organizations.
- [Army Infantry magazine, March-April 2006](https://www.benning.army.mil/infantry/magazine/issues/2006/mar-apr/pdfs/mar-apr%202006.pdf): historical IBCT example with three rifle companies, a weapons company, headquarters company and forward support company. Reference context, not adopted MVP scope.
- [Army sustainment reorganization discussion](https://www.army.mil/article/284098/the_general_support_company_rewriting_the_playbook_on_sustainment_for_infantry_battalions): illustrates why a source era matters rather than treating one organization as timeless.

## Future transport example

An author supplies the proposed echelon/type, drivers and leadership positions,
vehicle requirements, allowed parents and supported transport capability. Counts
and qualifications are deliberately undecided now. After design review:

1. Reuse existing role, equipment and capability identifiers where appropriate.
2. Explicitly extend enums/registries if a genuinely new concept is required.
3. Add the content definition and validate references, compatibility and cycles.
4. Instantiate and verify vacancies, persistence and hierarchy behavior.
5. Enable operational use only once transport behavior exists and is tested.

Another composition using existing capabilities should not need a custom formation
class, SQL table per template or new combat branch. New behavior still requires
code; a new echelon still requires hierarchy/schema policy changes.
