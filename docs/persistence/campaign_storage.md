# Campaign storage (WORLD-01-T01)

Each save database can hold exactly one campaign. The application can open different file paths for different campaigns; no shared multi-campaign database or global active-campaign singleton is introduced. A migrated database starts empty until a creation command inserts a campaign.

## Domain and native boundary

`packages/domain/src/campaign/campaign.ts` defines an immutable validated Campaign with ID, display name, seed, calendar time, save-schema version, simulation-version label and status. `createCampaign` validates explicit input; it does not generate IDs, draw randomness, read the host clock or write a file. Time defaults to 2005-01-01 00:00 and status to `active`. Other lifecycle states await defined behavior.

The native `CampaignRecord` is a storage DTO in `packages/persistence/src/repositories/campaign.rs`. `Database::campaign()` reads without changing the file; inside a transaction use `TransactionContext::campaign()`. `TransactionContext::insert_campaign()` requires the existing transaction boundary and refuses to replace an existing campaign. The supplied schema version must match the validated migration ledger. Commit publishes the row; callback or SQL failure rolls it back.

The domain uses camelCase field names and a bigint seed; the storage DTO uses snake_case and u64. WORLD-01-T02 adds the [creation command and Tauri adapter](campaign_creation.md), carrying seeds as exact decimal strings instead of JSON numbers. WORLD-01-T03 adds [listing, loading, compatibility checks and current-file saving](campaign_loading.md). The start/load UI remains a later ticket.

## Representation and constraints

Migration `0002_campaign.sql` is additive. A STRICT table and singleton slot enforce one campaign per file. A trigger rejects in-place changes to campaign ID or root seed. There is no public update/delete API in this ticket; later mutation commands must preserve identity and history requirements.

Calendar time is signed whole minutes from 1970-01-01 00:00, independent of the host timezone. Negative timestamps support historical dates. The supported range is ±144,000,000,000 minutes, matching JavaScript Date's calendar range; this is a representation limit, not a modern-era restriction. Tick advancement and era-specific calendars are not implemented.

Root seeds cover 0 through 18,446,744,073,709,551,615 and use canonical decimal TEXT in SQLite to avoid signed-integer overflow. Constraints and reads reject malformed, padded, fractional, negative and overflowing seed strings. Save-schema versions are positive uint32 values; simulation versions are nonblank labels. WORLD-01-T03 currently accepts only the installed schema version and the application's supported simulation label, with matching campaign/ledger versions.

When later migrations advance a populated campaign database, the runner updates the campaign's recorded schema version inside the same transaction as schema/history changes. A failed migration preserves the old version and all campaign metadata. It does not change the simulation-version label.

## Scenarios and validation

Scenario factories now build the real Campaign entity; the other entity families remain placeholders. Fixture defaults use schema version 2 and simulation label `fixture-v1`, with explicit overrides available. EmptyWorld therefore exercises the same campaign metadata validation, but the Lab still runs in memory and does not create save files.

Run `corepack pnpm check` for domain/property tests and native repository/migration tests. Coverage includes the agreed default date, historic dates, full seed precision, invalid metadata, independent save files, duplicate campaign rejection, close/reopen persistence, SQL constraints, transaction rollback and migration rollback/version changes. `corepack pnpm test:e2e` verifies the existing Lab and production navigation workflows.

`corepack pnpm db:bootstrap` or normal Tauri development startup applies migration 2 to the configured development database. It creates the campaign table but no campaign row. Do not reset a database to apply this migration; existing data is preserved.
