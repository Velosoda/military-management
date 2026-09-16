# WORLD-02-T01 - Country identity and persistence

## Ticket

- WORLD-02-T01

## Summary

Countries now have validated, campaign-scoped storage with their own side identity and exact signed procurement balances. The agreed country/team, shared currency and leader rules are recorded in the GDD and SDD.

## What I changed

- Added the immutable domain Country model; a country's side ID is its country ID.
- Added schema migration 3 and transaction-owned country insertion plus deterministic, campaign-filtered reads. SQLite rejects orphan campaign references, duplicate IDs, identity reassignment, invalid balances and multiple player countries in one campaign.
- Store money as bigint in TypeScript and i64/INTEGER in Rust/SQLite, with 100 minor units per world currency unit. Debt is valid; there are no invented interest or borrowing rules.
- Reserve an empty government relationship until GOV-01-T01 introduces real Government/Leader entities and campaign-scoped references. The later Government page is distinct from that database relationship.
- Added property-based domain validation, native round-trip/rollback/isolation/constraint coverage and a version-2 migration regression.

## How to use / API examples

In a domain test or application module, supply explicit values; this does not write a save:

```ts
import { createCountry, countrySideId } from './packages/domain/src/country/country';

const country = createCountry({
  id: 'country-a',
  campaignId: 'campaign-a',
  name: 'Country A',
  controller: 'player',
  governmentId: null,
  procurementBalanceMinor: -12500n
});
// Balance is -125.00 world currency units; side ID is 'country-a'.
const side = countrySideId(country);
```

The import shown is relative to the repository root. For native repository callers with an already-migrated isolated database containing `campaign-a`:

```rust
use military_management_persistence::country::CountryRecord;

let country = CountryRecord {
    id: "country-a".into(),
    campaign_id: "campaign-a".into(),
    name: "Country A".into(),
    controller: "player".into(),
    government_id: None,
    procurement_balance_minor: -12500,
};
db.transaction(|tx| tx.insert_country(&country))?;
let countries = db.countries("campaign-a")?;
assert_eq!(countries, vec![country]);
```

These examples were reviewed against the APIs; equivalent paths run in country tests. The Rust snippet belongs in a fallible native caller/test, with `db` already set up. Tests create a temporary database, migrate, insert the parent campaign and remove the temporary directory after closing connections. A missing campaign, second player country or duplicate ID fails; a failed caller transaction rolls back all its inserts. Non-null government references are deliberately rejected until the government schema exists. There is no new Tauri command or country UI in this backend ticket.

## How to test / QA

1. Run `corepack pnpm check` from the repository root for the required domain and native tests.
2. To inspect the existing app, run `corepack pnpm dev`, create a new campaign and check Settings. This ticket adds no visible country screen and does not populate countries automatically.
3. Existing version-2 saves remain untouched and are rejected by the existing load compatibility check until explicitly upgraded. Do not reset saves to test this change; the migration regression upgrades an isolated version-2 fixture and verifies campaign identity, seed and game date preservation. EmptyWorld's in-memory fixture schema label is not a save-file migration.

## Validation performed

- `corepack pnpm check`: formatting, lint, TypeScript and all 147 Vitest tests passed. The initial native run exposed two old schema-version assumptions in test fixtures; these were updated for migration 3.
- `corepack pnpm test:native`: passed after fixture corrections: 55 native tests plus one doctest.
- `cargo fmt --manifest-path packages/persistence/Cargo.toml -- --check` and `git diff --check`: passed.
- No frontend behavior was changed; browser/desktop E2E and a clean-machine build were not run for this backend ticket.

## Artifacts

- Generated coverage report: `coverage/index.html` (ignored).
- Country domain tests: `packages/domain/src/country/country.test.ts`.
- Native country tests: `packages/persistence/src/repositories/country.rs`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-01-T01: parent campaign persistence
- WORLD-02-T02: later regions/sectors
- GOV-01-T01: later Government/Leader entities
