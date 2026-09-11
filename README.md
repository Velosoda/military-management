# Military Management

An offline desktop military management simulation: build a persistent institution, issue operational orders, advance time, and inspect the consequences through reports and individual service histories.

## Current state

The repository contains a React/TypeScript/Vite preview and a verified Tauri desktop shell. It is **not yet a playable game**. Navigation and shared UI components are available. Development builds open and migrate a local SQLite database; campaigns, simulation, and functional Simulation Lab controls remain unimplemented. See the [project audit](docs/audits/project_audit.md) for verified progress and remaining acceptance work. Earlier ENV-01 completion claims have been reopened.

## Windows setup

The eventual bootstrap goal is a fresh PC: download this repository, run bootstrap, have all required dependencies installed and the project configured, then start development. The existing scripts implement only part of that goal. In particular, they detect missing native prerequisites rather than installing them, and gameplay scenario initialization is unfinished. Completing that broader bootstrap is deferred to its owning tickets.

Required project versions: Node `>=20.11.0 <25`, Corepack, and pnpm 9.x (pinned to 9.15.0). Corepack must be installed and available on PATH. The wrappers use `corepack pnpm`, so a global pnpm shim is optional.

Native development requires Visual Studio's **Desktop development with C++** workload, a Windows 10/11 SDK, WebView2, and Rust/Cargo using the **MSVC** toolchain. Follow the [official Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). Do not add hard-coded compiler or MSYS directories to the user PATH to repair native builds.

If Rust currently selects GNU, these are the workstation setup commands to run from the repository root:

```powershell
rustup toolchain install stable-msvc
rustup override set stable-msvc
```

The override applies to this repository; it does not change the user's default toolchain. Installation requires network access. Then run the shell bootstrap:

```powershell
./scripts/bootstrap.ps1
```

If PowerShell rejects unsigned local scripts, invoke this reviewed project script with a process-only policy override: `powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/bootstrap.ps1`. This does not change the machine's execution policy.

It preserves existing config/data, installs locked frontend packages, runs read-only diagnostics, and validates the code. Missing prerequisites produce a failure with remediation. It creates/migrates the development SQLite database and checks its health. Gameplay scenarios remain ENV-06 work. A macOS/Linux companion exists at `scripts/bootstrap.sh`, but native verification on those platforms remains unfinished and doctor reports that explicitly.

For frontend validation without a working native compiler (bootstrap and full checks require Rust):

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build:ui
```

See [SQLite foundation](docs/persistence/sqlite_foundation.md) for connection ownership, development paths, and native tests. See [DB developer commands](docs/persistence/database_commands.md) for migrate/status/seed/reset.

## Root commands

See [desktop development and hot-reload verification](docs/development/desktop_development.md) for the normal edit/save workflow and port-conflict recovery.

See [offline production startup](docs/development/offline_startup.md) for testing the built desktop shell without a development server or internet connection.

Use `corepack pnpm <command>` below, or `pnpm <command>` when its shim is enabled.

| Command                   | Behavior                                                                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bootstrap`               | Provision repository directories and copy `.env.example` only when `.env.local` is absent; initialize/check SQLite without resetting existing data; requires Rust         |
| `run doctor`              | Read-only Node/pnpm, Rust/Cargo, Windows build tools, WebView2, config and directory checks; checks database/migration health without building tooling or changing the DB |
| `check`                   | Format, lint, strict TypeScript, Vitest (including invariants) and native SQLite tests                                                                                    |
| `test` / `test:watch`     | Foundation regression suite / watch mode                                                                                                                                  |
| `format` / `format:check` | Apply / check source formatting; versioned design-document table layout is preserved                                                                                      |
| `dev`                     | Canonical Tauri development window with Vite HMR on `127.0.0.1:5173`; needs native prerequisites                                                                          |
| `build`                   | Native production bundle; needs native prerequisites                                                                                                                      |
| `dev:ui` / `build:ui`     | Browser preview / frontend-only build of the same React source                                                                                                            |
| `db:status`               | Read-only database path, existence, and validated schema version                                                                                                          |
| `db:migrate`              | Create/open the configured database and apply pending migrations                                                                                                          |
| `db:seed`                 | Migrate and report seed results; currently zero gameplay seed sets are defined                                                                                            |
| `db:reset`                | Destructively recreate the selected schema, restricted to `.db` files under this checkout?s `dev-data`                                                                    |
| `db:bootstrap`            | Build database tooling, apply pending migrations, run defined seeds and verify health                                                                                     |

Simulation and scenario commands will be introduced with their actual implementations, not success-returning placeholders.

`corepack pnpm test:native` runs the native SQLite and development-path tests. The full `check` command includes it and requires the Rust/native development prerequisites above.

For browser workflow checks, see the [Playwright E2E guide](docs/testing/playwright_e2e.md). Install the test browser with `corepack pnpm test:e2e:install`, then run `corepack pnpm test:e2e`.

## Structure and ownership

```text
apps/desktop/           React presentation, Vite configuration and Tauri shell
packages/application/  Commands, queries and orchestration (reserved)
packages/domain/       Entities and invariants (reserved)
packages/simulation/   Deterministic tick simulation (reserved)
packages/persistence/  Native SQLite connection, migrations, and development CLI
packages/shared/       Shared types and utilities (reserved)
packages/scenarios/    Reusable deterministic fixtures (reserved)
tests/integration/     Foundation tests; future cross-package/SQLite tests
tests/simulation/      Reserved tick simulation tests
tests/regression/      Reserved scenario regressions
tests/e2e/             Reserved workflow tests
scripts/               Project setup and diagnostics
dev-data/              Ignored development campaigns; tracked .gitkeep only
docs/                  Design, backlog and audit
```

Dependency direction: Desktop → Application → Domain/Simulation. Persistence implements repository boundaries. Domain/simulation must not import React or Tauri; UI must not directly mutate SQLite. Empty packages deliberately contain no fake build commands or invented domain models.

The native development app consumes `MILITARY_MANAGEMENT_DB_PATH` from the process environment or `.env.local`; browser preview does not open a database. Other `.env.example` settings remain reserved. Bootstrap never overwrites `.env.local`. Build outputs, Tauri-generated schemas and local logs are ignored. Tauri icons are committed assets generated from `apps/desktop/src-tauri/icons/source.svg`; Cargo builds never rewrite source assets.

## Troubleshooting

- `pnpm` not found: use `corepack pnpm`; no global PATH edit is needed.
- Native build selects GNU or cannot find `dlltool`: select the repository MSVC toolchain as above and run doctor.
- Port 5173 occupied: stop the existing server or change both Vite's port and Tauri's `devUrl`; strict port checking prevents silently loading the wrong server.
- Doctor cannot verify tools/runtime: its result is a failed readiness check, not proof that a tool is absent outside the current process permissions. Follow the diagnostic and rerun in a normal terminal when necessary.
- Doctor reports missing/stale DB tooling or pending migrations: run `corepack pnpm db:bootstrap`. For corrupt/incompatible data, inspect the error; bootstrap never resets it.

## Authority

- [Engineering contract](AGENTS.md), applied at the repository root.
- [Game design](docs/build/Military_Management_Game_Design_Document.md).
- [Software design](docs/build/Military_Management_Software_Design_Document.md).
- [MVP1 backlog](docs/build/Military_Management_MVP1_Development_Backlog.md).
- [Audit and outstanding decisions](docs/audits/project_audit.md).

See [database bootstrap and doctor](docs/persistence/database_bootstrap.md) for readiness checks, limitations, and an isolated testing procedure.

See [testing standards and coverage](docs/testing/testing_standards.md) for the behavior-focused testing policy, coverage reports, and boundaries between Vitest, native tests, and future E2E coverage. `pnpm test` produces coverage; `pnpm test:watch` uses the faster non-coverage loop.

Browse the [documentation index](docs/README.md) for guides organized by topic.

See [aggregate validation](docs/testing/aggregate_checks.md) for the full `check` scope and failure behavior.
