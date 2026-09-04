# Military Management

This repository is the implementation foundation for Military Management, a persistent offline desktop military management simulation.

## Current implementation status

This branch is intentionally limited to the bootstrap foundation for EPIC-00 / ENV-01. Gameplay systems, desktop shell implementation, and simulation logic are intentionally deferred until the repository has a verified baseline.

## Environment requirements

- Node.js 20 LTS, 22 LTS, or 24 current runtime
- pnpm 9.x
- Windows 10+ or Windows 11 for the supported bootstrap flow

## Quick start

```powershell
corepack enable
pnpm install
pnpm bootstrap
pnpm doctor
pnpm check
```

## Root command interface

The root package is the stable developer interface for bootstrap and validation work.

```powershell
pnpm bootstrap   # idempotent repository bootstrap and workspace boundary creation
pnpm doctor      # read-only environment verification
pnpm check       # lint, typecheck, and test validation
pnpm dev         # reserved for future app packages
pnpm build       # reserved for future app packages
pnpm db:status   # database bootstrap status
pnpm db:migrate  # reserved until SQLite foundation is implemented
pnpm db:reset    # explicit destructive reset command; intentionally deferred
```

## Repository structure

```text
apps/
  desktop/      # reserved for ENV-02 desktop shell
  ui/           # reserved for ENV-02 UI shell
packages/
  application/  # command/query and orchestration layer boundary
  domain/       # simulation-domain logic boundary
  persistence/  # SQLite repository boundary
  scenarios/    # scenario definition and fixture boundary
  testing/      # test harness and assertions boundary
  shared/       # common IDs, time, RNG, result types, and helpers
scripts/
  bootstrap.mjs # idempotent bootstrap for Windows-friendly setup
  doctor.mjs    # environment verification
  db.mjs        # database interface placeholder for ENV-03+
```

## Windows bootstrap notes

The bootstrap script is intentionally idempotent and non-destructive. It creates missing workspace directories, validates required files, and leaves the repo in a known-good foundation state without building gameplay systems.

## Configuration templates

- `.env.example` contains the base local settings template.
- Copy it to `.env.local` for local overrides when required by downstream milestones.

## References

- Game Design Document: `docs/Military_Management_Game_Design_Document_v0.2.md`
- Software Design Document: `docs/Military_Management_Software_Design_Document_v0.3.md`
- Development Backlog: `docs/Military_Management_MVP1_Development_Backlog_v0.3.md`
- Engineering Contract: `docs/AGENTS.md`

## Safety / scope

This repository intentionally does not implement gameplay logic or the Tauri React application shell before the infrastructure bootstrap is verified. That work belongs to ENV-02 and later epics.
