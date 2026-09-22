## Ticket

- PERS-02-T07

## Summary

Define persistent official formation naming and transfer-time renaming. An incoming A Company becomes the next available company letter if its new battalion already has A Company, while keeping its ID, personnel and history.

## What I changed

- GDD records country/branch top-level numbering, parent-scoped child labels, no retired-number reuse, optional nicknames and the agreed collision rule.
- SDD specifies persistent transactional allocation, atomic rename history and unchanged physical locations.
- Added [naming examples and implementation contract](../design/formation_naming.md).
- Recorded undeployed-only player reorganization. Disbandment, absorption, reactivation and earned names/patches remain deferred.
- Added PERS-02-T13 for allocation/storage and PERS-02-T14 for transfer-time naming/history. Their implementation kickoffs must resolve branch/migration and authoritative deployment integration respectively.

## How to use / API examples

Design only: no new API, generator, save migration or UI. The specification includes a worked A Company to C Company transfer and acceptance examples for future tests.

## How to test / QA

1. Review the specification's initial templates and transfer example.
2. Confirm existing destination companies retain their names; the incoming company's ID and children stay intact.
3. Confirm reorganization does not teleport units or bypass deployment eligibility.

## Validation performed

- Reviewed GDD/SDD/specification/backlog consistency and the accepted decisions.
- Markdown formatting and diff checks; no runtime tests needed for documentation-only changes.

## Artifacts

- `docs/design/formation_naming.md`

## Checklist

- [x] Tests added / updated: design acceptance examples; runtime tests not applicable
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against final implementation: no new API/UI
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T13, PERS-02-T14; PERS-02-T11 for personnel transfer UI.
