# Build document revision review

DOCS-01-T01 adopts the user's revised GDD, SDD and backlog before gameplay implementation. The baseline for preserved ticket history is merged main `cc2fccb`.

## Design changes

GDD §25 and SDD §31 explicitly take precedence over earlier conflicting wording:

- Time retains 15-minute ticks, with a configurable 16-hour operational window and 8-hour rest window. MOVE/OBSERVE/SECURE pause during rest; HOLD maintains presence.
- Advance Time distinguishes Pause, Resume and Stop. Routine events do not force stops; unresolved Decision Points and simulation errors do. Horizon completion includes a review/countdown.
- Timeline shows changes; Overview shows current state. Events group into Incidents by explicit causal identity, never timestamp proximity alone.
- Repeat sightings update stable enemy identities. Observed activity may be shared faction-wide without revealing hidden mission parameters or undiscovered formation strength.
- AVOID does not protect a detected force from damage. Supporting squads establish their own contact, sharing the same persistent target resources.
- Control requires sufficient dominance and takes nonzero time to capture. Loss of dominance can remove established control.

Exact tuning values remain configurable. No gameplay behavior was implemented by this documentation ticket.

## Formatting and history reconciliation

- Rebuilt 53 multiline fixed-width tables as GitHub Markdown tables.
- Restored EPIC-00 from merged main because the new document escaped it into a single malformed block. This preserves the foundation's protected ticket wording as well as statuses.
- Restored the omitted ENV-03-T06 and Completed statuses for ENV-06-T03/ENV-06-T04.
- Preserved all 232 existing ticket statuses and all 18 new refinement tickets. DOCS-01-T01 is an additional maintenance ticket.
- Repaired HIST-04-T02: an unescaped ACTIVE/COMPLETED separator had shifted description, acceptance, dependency, test and priority fields. Its references now point to the matching incident definitions in GDD §25.2 and SDD §31.5.
- Kept the user's EPIC-16 refinement grouping and all ticket IDs/dependencies.

Validation checks every ticket row has ten columns, IDs are unique, status/priority values are valid, dependency IDs exist, and all previously Completed/In progress ticket content matches main. The original revised documents were retained locally while converting tables.

## Next ticket

WORLD-01-T01 is the next eligible implementation ticket: campaign identity, seed, game timestamp, schema/simulation versions and status must survive a SQLite round trip. ENV-03-T02 and ENV-04-T03 are complete.

The player clarified that multiple save files must be supported, with exactly one campaign per file. This decision is recorded in GDD §21, SDD §21 and WORLD-01-T01. Campaigns use calendar dates, with a fixed development default of 1 January 2005 at 00:00. Keep starting dates configurable for future historical eras, without implementing era selection or era-specific gameplay now (GDD §4.1, SDD §7.1). Time advancement, work/rest policy, creation commands and campaign UI remain in their own tickets.
