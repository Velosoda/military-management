# Database readiness (ENV-03-T05)

`corepack pnpm bootstrap` provisions missing directories/config, then runs the existing Rust database CLI. `corepack pnpm db:bootstrap` performs only database setup. Both create the configured SQLite file if absent, apply pending migrations once, report seed results, and verify schema/integrity/foreign-key health. Existing configuration and records are preserved; neither path calls reset. There are currently zero defined gameplay seed sets; scenario fixtures remain ENV-06 work.

The Windows bootstrap wrapper also installs locked frontend dependencies and runs doctor/check. Rust and native prerequisites must already be installed. Full fresh-PC prerequisite installation remains ENV-01-T05; non-Windows native validation remains ENV-01-T06.

`corepack pnpm run doctor` invokes the compiled database CLI directly with a read-only connection. It does not invoke Cargo, create a database, migrate, seed, or repair data. Missing or older-than-source tooling fails with instructions to run `db:bootstrap`; missing databases, pending migrations, incompatible/edited history, corruption, and foreign-key violations fail readiness. The CLI uses the same environment/.env.local/default path resolution as the desktop app. `db:status` remains an informational command and can successfully report a missing database.

The approved dependency correction replaces ENV-01-T05 with completed ENV-01-T03 for this ticket, alongside ENV-03-T02/T03. Completing this integration does not complete the broader bootstrap ticket.

## Manual verification

In PowerShell, use a disposable path while preserving your usual environment setting:

```powershell
$previousDatabasePath = $env:MILITARY_MANAGEMENT_DB_PATH
try {
    $env:MILITARY_MANAGEMENT_DB_PATH = "./dev-data/readiness-$([guid]::NewGuid()).db"
    corepack pnpm run doctor # Database readiness fails; no database is created.
    corepack pnpm bootstrap # Creates and migrates the selected DB; zero gameplay seed sets.
    corepack pnpm run doctor # Database readiness passes on a configured Windows workstation.
    corepack pnpm bootstrap # Existing data and config preserved.
    corepack pnpm run doctor
} finally {
    $env:MILITARY_MANAGEMENT_DB_PATH = $previousDatabasePath
}
```

The ignored disposable DB remains for inspection. Real-SQLite CLI regression tests additionally insert a record before repeat bootstrap, compare database bytes after health checks, and cover pending schema, edited history, foreign-key violations and corrupt files. General provisioning tests cover existing config preservation. No gameplay or UI changes are part of this ticket.

Verified on Windows on 2026-09-08: the full check passed (63 tests plus desktop test compilation), and the root-command sequence above passed using an isolated database with an inserted record. Repeat bootstrap and doctor preserved database bytes and `.env.local`.
