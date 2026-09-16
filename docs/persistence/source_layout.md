# Persistence source layout

`packages/persistence/src` is grouped by responsibility:

```text
src/
  lib.rs                 Public exports and shared result type
  database/              Connections, migrations, transactions and test support
  repositories/          Campaign, country, geography and person storage/search
  saves/                 Save creation/loading and save-scoped personnel reads
  development/           Developer commands and explicit sample personnel fixture
  bin/                   mm-db command-line entry point
```

Start with [lib.rs](../../packages/persistence/src/lib.rs) for the public API.
[database/mod.rs](../../packages/persistence/src/database/mod.rs) opens connections;
[database/transactions.rs](../../packages/persistence/src/database/transactions.rs)
provides atomic repository work. SQL migration files remain in
`packages/persistence/migrations/`; their embedded catalog is in
[database/migrations.rs](../../packages/persistence/src/database/migrations.rs).

Add entity SQL and validated search beside the relevant repository. Operations
that open a selected campaign file belong in `saves/`, where compatibility and
save identity are checked. Development fixtures belong in `development/`, outside
normal gameplay creation. Keep tests beside the behavior they verify.

Existing imports such as `military_management_persistence::person::PersonRecord`,
`campaign_save::create`, `personnel::read`, `Database` and `TransactionContext`
remain available through root re-exports. This organization changes source paths,
not database schemas, save locations or runtime behavior.

Run `corepack pnpm test:native` from the repository root to validate repository,
save-file, command-line and desktop transport behavior after native changes.
