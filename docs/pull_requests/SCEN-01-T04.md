## Ticket

SCEN-01-T04: Record scenario-to-save developer workflow.

## Summary

Capture the agreed scenario-owned setup and root command that will generate an
ordinary campaign save using shared builders and production creation APIs.

## What I changed

- GDD describes generated scenarios loading and continuing as normal campaigns.
- SDD defines scenario location, builder ownership, validation, independent saves,
  reproducible content and rejection of partial saves/test-only qualification mocks.
- Testing guide distinguishes the proposed command from existing in-memory factories.
- PeacefulSmallArmy now owns initial command/save integration; its dependencies include
  the Military screen and real certificate foundation. SCEN-01 reuses this machinery
  later for complete playable-loop scenarios rather than adding another generator.

## How to use / API examples

Documentation only. `corepack pnpm scenario:generate peaceful-small-army --seed 12345`
is a proposed interface, not an implemented command. No new runtime API or UI exists.

## How to test / QA

Review SDD section 25.1, the GDD playable-scenario section, the scenario-factories
guide and the PERS-02-T06/SCEN-01 backlog rows for matching scope and dependencies.

## Validation performed

Documentation consistency and diff whitespace checks; supporting Markdown formatting.
Existing ticket statuses are preserved. No runtime code or tests changed.

## Checklist

- [x] GDD / SDD / backlog / testing guide updated
- [x] Proposed command clearly identified as unavailable
- [x] Documentation consistency reviewed
- [ ] Clean-environment build (not applicable)

## Related Tickets

ENV-06-T01/T02, PERS-02-T06, TRAIN-01-T01, SCEN-01-T01/T03.
