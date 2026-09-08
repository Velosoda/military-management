# AGENTS.md — Military Management Engineering Contract

This repository is implemented from the authoritative design and architecture documents. Read the relevant sections before changing architecture or gameplay behavior.

## Authority

1. `docs/build/Military_Management_Game_Design_Document_v0.2.md` is authoritative for player-facing game design and intended behavior.
2. `docs/build/Military_Management_Software_Design_Document_v0.3.md` is authoritative for system architecture, ownership, persistence, testing, and approved technology.
3. `docs/build/Military_Management_MVP1_Development_Backlog_v0.4.md` defines implementation scope, dependencies, acceptance criteria, and ticket order.
4. If documents conflict, do not silently choose. Identify the conflict and request/design an explicit update.

## Work Discipline

- Work Epic → Story → Task/Ticket.
- Before implementing a new ticket, follow [the kickoff workflow](docs/ticket_kickoff.md): summarize the intended outcome, ask an open-ended question about unresolved expectations, and wait for the response before dependent implementation. For game features, clarify the player workflow and a concrete acceptance example. Reuse decisions already supplied; do not restart kickoff when resuming agreed work.
- A Task/Ticket is the normal unit of implementation and review.
- Use exactly one ticket per branch and PR. Identify that ticket from the branch and set only its backlog Status to `In progress` before working on it. Defer unrelated repairs and ticket-status changes to their own branches and PRs.
- Mark a ticket `Completed` only after checking its own acceptance criteria against the actual code and validation evidence. Keep unfinished work `In progress`; do not infer completion from an existing scaffold or from another ticket's success.
- Do not begin downstream tickets before blocking dependencies are complete.
- Do not silently implement unresolved TBD design decisions.
- Keep changes scoped. If a task becomes too large for one focused change, split it before continuing.
- Reference ticket IDs in commits, PRs, tests, scenarios, and implementation notes where practical.
- Store ticket-specific PR writeups under `docs/pull_requests/`; use `.github/PULL_REQUEST_TEMPLATE.md` as the canonical template.

## Architecture

- Follow [React engineering standards](docs/react_standards.md) for frontend work: colocate state, derive values, use composition, avoid premature abstractions, and test observable behavior.

- Canonical dependency direction: Desktop/UI → Application → Domain/Simulation; Persistence sits behind repository/data-access boundaries.
- Domain and simulation code must not depend on React or Tauri.
- React components must not query or mutate SQLite directly.
- Authoritative campaign state belongs in domain/persistence, not Zustand or other frontend state stores.
- Human and AI controllers should issue the same domain/application commands wherever practical.
- SQLite is persistent state, not the combat inner loop; simulate relevant working state in memory and commit changes transactionally.
- Preserve Truth → Knowledge → Presentation separation even when MVP1 uses perfect knowledge.

## Approved Stack

- Tauri
- React + TypeScript + Vite
- Tailwind CSS v4
- shadcn/ui with Base UI primitives
- Lucide React
- Zustand only for justified shared UI state
- React Hook Form + Zod
- TanStack Table v9
- React + SVG strategic map
- Recharts
- SQLite behind repository/application boundaries
- Vitest
- React Testing Library
- Playwright
- fast-check
- pnpm workspaces
- ESLint + Prettier + TypeScript strict mode

Do not introduce an overlapping framework/library without an explicit architecture decision. Redux is not approved for application state or direct imports/dependencies. Recharts' internal Redux dependencies are permitted (ENV-02-T06 decision); application code must not use them directly.

## Simulation Rules

- All simulation randomness must be explicit and seeded. Do not use uncontrolled `Math.random()` in simulation/domain logic.
- Meaningful state changes should leave causal history/events.
- Preserve stable persistent IDs.
- Enforce domain invariants and transaction boundaries on mutations.
- A simulation-visible bug should become a regression test or named Scenario Library fixture where practical.

## Development Workflow

- Tauri is the canonical manual development environment.
- `pnpm dev` should open the Tauri development window with frontend HMR and the real development SQLite path.
- Browser-only mode may be a frontend convenience but must not become an alternate gameplay implementation.
- Root package scripts are the stable developer interface; avoid requiring routine `cd` into package directories or direct Vite/Cargo commands.
- Bootstrap is idempotent and non-destructive. `pnpm run doctor` is read-only. Destructive DB reset must be an explicit separate development command.

## Definition of Done

A ticket is not complete until its acceptance criteria pass, required tests exist and pass, relevant docs/config are updated, no known invariant is violated, and no unrelated architecture or dependency drift has been introduced.
