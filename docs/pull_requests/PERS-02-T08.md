## Ticket

- PERS-02-T08: Define formation types, organization templates and billets.

## Summary

Define reusable organization content before personnel assignment depends on it.
Teams become combat elements while squads remain the smallest player-commandable
formation. Templates create persistent structure and vacancies, not soldiers or equipment.

## What I changed

- Added an English authoring worksheet, initial catalog, counts, qualification and
  equipment requirements, compatibility examples and US Army source references in
  [formation template authoring](../build/formation_template_authoring.md).
- Reconciled GDD/SDD with team combat, consolidated engagements, natural combined
  strength without a squad bonus, leadership duties/exposure/succession, fixed-slot
  loadouts and global MVP consumables. Cohesion/morale meters and dedicated weapons
  squads are deferred. Catalog storage format remains an implementation decision.
- Updated future implementation scopes and dependencies, adding a separate acting
  succession ticket. Preserved all pre-existing ticket statuses; only this new design
  ticket is marked Completed after its design review.

## How to use / API examples

Use the authoring worksheet to describe a new composition. The catalog table is the
input for PERS-02-T09, not executable data or a currently callable API. A rifle company
expands into three platoons, nine squads and eighteen teams with 85 vacant billets,
including command positions. No personnel or equipment is created by that definition.

No new API, generator, runtime schema, save migration or frontend is implemented.
Current code still stops the hierarchy at squad; persistent teams are upcoming work.

## How to test / QA

1. Read the initial catalog and compatibility examples; verify child counts plus
   direct billets rather than counting leaders again in subordinate teams.
2. Compare the GDD leadership/loadout rules with future COMBAT, CONTACT, INV and
   PERS ticket scopes. Successful shared-target contacts must consolidate before
   combat resolution; no duplicate participants or global ammunition expenditure.
3. Review deferred work: instructor staffing/classes, exact rank mapping, item models,
   isolated-leader fallback and engagement lifecycle details are owned by their
   implementation tickets. No manual Tauri procedure applies to a docs-only change.

## Validation performed

- Scripted review: existing ticket statuses preserved before completing T08, unique
  ticket IDs, ten-column backlog rows, local design links and catalog arithmetic passed.
- Reviewed relevant Army sources and documented game simplifications.
- Prettier check on the authoring guide and this handoff; git diff whitespace check.
- No runtime tests/build/manual gameplay run; production code is unchanged.
  Authoritative Military_Management documents intentionally retain their existing
  table layout under the repository Prettier ignore rule.

## Artifacts

- [Template worksheet/catalog](../build/formation_template_authoring.md).
- Updated GDD, SDD and MVP backlog under docs/build.

## Checklist

- [x] Design acceptance examples and compatibility cases documented
- [x] GDD / SDD / backlog updated
- [x] Examples explicitly distinguished from unavailable APIs
- [ ] Build verified on clean environment (not applicable to documentation)

## Related Tickets

- PERS-02-T09: implement the catalog, teams and billets.
- PERS-02-T03: personnel assignment after template and training prerequisites.
- PERS-03-T05: acting succession.
- TRAIN-01, INV-02, COMBAT-03/04 and CONTACT-02: dependent gameplay implementation.
