## Ticket

- PERS-02-T06 — Generate configurable PeacefulSmallArmy saves

## Summary

A root command now exports a repeatable, configurable starting army into an ordinary
campaign save. Both countries have persisted personnel, formations, certificates
and assignment history; the default has 649 people per country instead of the
small player-only starter roster.

## What I changed

- Added a registered scenario definition using shared seeded RNG and person factories,
  distinct names, supported person fields and explicit graduate certificates.
- Added validated per-country setup for names, ownership, battalions, population and
  funds, plus fixed region/sector geography. Formations use the existing catalog;
  actual assignments use the shared policy and commands. Officers and overflow remain
  unassigned. No generated military is independently simulated by the scenario.
- Added a TypeScript-to-native export command and atomic new-save publication. The
  native importer validates counts, references and capabilities before accepting data.
- Added schema-12 immutable scenario provenance. Existing saves are not silently
  rewritten or given invented origin; the normal load compatibility policy remains.
- Recorded separate follow-up tickets for checkbox transfers/formation creation,
  richer real personnel records and a Map country overview. Their UI is not included.

## How to use / API examples

```powershell
corepack pnpm scenario:generate peaceful-small-army --seed 42
```

See [scenario save generation](../testing/scenario_saves.md) for country configuration,
TypeScript registry and native APIs, failure behavior, persistence and current limits.

## How to test / QA

No frontend components change in this ticket. To inspect the generated save:

1. Run the command above, note its filename, then restart `corepack pnpm dev`.
2. Choose **Load Campaign** and load the newest **PeacefulSmallArmy** entry.
3. Open **Military Organization**. Expect three battalions with 486 enlisted soldiers
   assigned across them, a nine-person recruit squad, and 154 awaiting assignment
   (114 enlisted plus 40 officers). Command positions remain vacant.
4. Open a soldier to inspect the currently available identity, attributes and service
   fields. Certificates and assignment history are stored but their richer UI is
   deferred to PERS-01-T07. The AI country's 649 people are stored; Map inspection
   is deferred to MAP-01-T05.
5. Use Add on a waiting enlisted person: with all regular team positions full, no
   destination is offered. New battalion creation/checkbox transfers are PERS-02-T11.
6. Save, quit to title and reload. People and assignments remain unchanged. Generate
   again with the same seed: another independent save appears with the same setup.

Use fresh schema-12 saves. Existing schema-11 saves need the future player-facing
upgrade flow, not a destructive reset. Full world generation remains GEN-01.

## Validation performed

- All 50 scenario-package tests passed. After tightening definition isolation and empty-roster seed validation, the four PeacefulSmallArmy tests passed again, including deterministic seed property checks.
- All 129 persistence tests, five existing CLI tests and one doctest passed. The new scenario CLI integration test also passed, covering stdin transport, configured save location, maximum uint64 seed, loadability and overwrite refusal.
- Root TypeScript checks, ESLint, Prettier, Rust formatting and diff checks passed. Persistence Clippy passed for all targets with the existing `-A clippy::too_many_arguments` exemption; other warnings remain errors.
- Executed the root scenario command with seed 42. Read-only SQLite verification confirmed 649 people/495 assigned/154 unassigned per country, 1,280 certificates, 990 assignment-history entries, valid foreign keys and database integrity. The new save is `campaign-2026-09-22T02-24-31-735Z-e7f03b01-71f6-4146-9c3a-5f9a544f2749.sqlite`.
- Verified prior backlog statuses were preserved and new ticket rows remain in their owning epic tables. Reviewed API examples against the executed registry/native tests and root command.
- No manual Tauri walkthrough or clean-environment build claimed.

## Artifacts

- Definition: `packages/scenarios/src/peaceful-small-army/`.
- Native export: `packages/persistence/src/saves/scenario/`.
- Root command: `scripts/scenario-generate.ts`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T10, TRAIN-01-T07; PERS-02-T11, PERS-01-T07, MAP-01-T05; SCEN-01 and GEN-01.
