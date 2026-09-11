## Ticket

- DOCS-01-T01 — Reconcile the revised build documents

## Summary

Adopts the user's updated design and architecture documents and detailed backlog. Restores readable Markdown tables and the actual merged foundation history before gameplay implementation.

## What I changed

- Converted 53 fixed-width tables and repaired the escaped EPIC-00 block.
- Preserved all 232 existing statuses and 18 new refinement tickets; restored the omitted startup repair and recently completed Lab/EmptyWorld tickets.
- Corrected shifted HIST-04-T02 columns and documented the design addenda's precedence.
- Added the revision audit and a separate documentation-maintenance ticket.
- Recorded the player's save-file decision: multiple files, exactly one campaign per file, with corresponding WORLD-01-T01 acceptance criteria.
- Recorded calendar dates with a fixed 2005-01-01 00:00 development default and room for future starting-year/warfare-era selection.
- Added a standing engineering/kickoff rule to capture meaningful decisions in the GDD/SDD and keep minor implementation detail in supporting notes.

## How to test / QA

- Verified ten columns per ticket, unique IDs, valid statuses/priorities and existing dependency IDs.
- Compared every original status and protected ticket row with merged main `cc2fccb`.
- Review the rendered backlog and `docs/audits/build_docs_2026-09-11.md`.
- No runtime code changes; gameplay work remains in its own ticket/PR.

## Artifacts

- Updated GDD, SDD and backlog under `docs/build/`.

## Checklist

- [x] Document structure and status checks passed
- [x] README / docs updated
- [ ] Build verified on clean environment — not applicable to this documentation-only change

## Related Tickets

- WORLD-01-T01: next implementation ticket.
