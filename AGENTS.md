# AGENTS.md — Military Management Engineering Contract

This repository is implemented from the authoritative design and architecture documents. Read the relevant sections before changing architecture or gameplay behavior.

## Authority

1. `docs/build/Military_Management_Game_Design_Document.md` is authoritative for player-facing game design and intended behavior.
2. `docs/build/Military_Management_Software_Design_Document.md` is authoritative for system architecture, ownership, persistence, testing, and approved technology.
3. `docs/build/Military_Management_MVP1_Development_Backlog.md` defines implementation scope, dependencies, acceptance criteria, and ticket order.
4. If documents conflict, do not silently choose. Identify the conflict and request/design an explicit update.

## Work Discipline

- Work Epic → Story → Task/Ticket.
- Follow [the kickoff workflow](docs/workflow/ticket_kickoff.md). Routine foundation tickets proceed after a brief scope update without mandatory questions. Ask before implementation when a material technical decision or unresolved requirement needs user input. From Epic 01 onward, clarify gameplay rules, player workflows, and acceptance examples wherever needed; reuse decisions already supplied.
- A Task/Ticket is the normal unit of implementation and review.
- Use exactly one ticket per branch and PR. Identify that ticket from the branch and set only its backlog Status to `In progress` before working on it. Defer unrelated repairs and ticket-status changes to their own branches and PRs.
- Mark a ticket `Completed` only after checking its own acceptance criteria against the actual code and validation evidence. Keep unfinished work `In progress`; do not infer completion from an existing scaffold or from another ticket's success.
- Do not begin downstream tickets before blocking dependencies are complete.
- Do not silently implement unresolved TBD design decisions.
- Keep authoritative documents current as decisions emerge during discussion and implementation. Record meaningful player-facing rules and workflows in the GDD; record meaningful architecture, state ownership, persistence, determinism and system-contract decisions in the SDD. Update both when a decision affects both. Put minor implementation details in supporting docs or ticket/PR notes instead. Capture accepted decisions in the relevant sections before dependent implementation and verify consistency before completing the ticket; do not leave critical decisions only in chat. See the kickoff workflow for the significance check.
- Keep changes scoped. If a task becomes too large for one focused change, split it before continuing.
- Reference ticket IDs in commits, PRs, backlog entries, and implementation notes where practical.
- Name test suites, test cases, and scenario fixtures for the feature or behavior they protect, without ticket or PR IDs. Before adding coverage, inspect existing tests and extend the relevant behavior tests where appropriate rather than duplicating them for a new ticket. Apply this convention to new or modified tests; avoid unrelated bulk renaming.
- Store ticket-specific PR writeups under `docs/pull_requests/`; use `.github/PULL_REQUEST_TEMPLATE.md` as the canonical template.
- Follow [the PR handoff procedure](docs/workflow/pr_handoff.md): explain the resulting behavior and why it changed, provide verified usage examples for new or changed developer APIs, and give reproducible manual steps with expected results for frontend changes. Distinguish checks actually run from instructions for the reviewer; explain when an API or UI is not available yet.

## Architecture

- Follow [React engineering standards](docs/frontend/react_standards.md) for frontend work: colocate state, derive values, use composition, avoid premature abstractions, and test observable behavior.

- Canonical dependency direction: Desktop/UI → Application → Domain/Simulation; Persistence sits behind repository/data-access boundaries.
- Domain and simulation code must not depend on React or Tauri.
- React components must not query or mutate SQLite directly.
- Authoritative campaign state belongs in domain/persistence, not Zustand or other frontend state stores.
- Human and AI controllers should issue the same domain/application commands wherever practical.
- SQLite is persistent state, not the combat inner loop; simulate relevant working state in memory and commit changes transactionally.
- Preserve Truth → Knowledge → Presentation separation even when MVP1 uses perfect knowledge.

## Code readability

- Treat long `if`/`else if` ladders, nested ternaries and deeply nested branching as review blockers in new or changed code. Refactor before handoff, or explain the concrete reason an exception is clearer.
- For finite categories, prefer an explicit mapping or an exhaustive `switch`/Rust `match`. For business workflows, separate named decisions and steps. Split validation by responsibility instead of accumulating a long sequence of unrelated checks in one function.
- Short guard clauses remain appropriate. Do not mechanically replace every `if` with a helper, a rule engine or an opaque predicate table; the goal is readable rules and control flow, not a lower keyword count.

- Prefer guard clauses and early returns over deeply nested conditionals. Simple `if` statements and short, single-level ternaries are fine when they read clearly; avoid nested ternaries.
- Give complex business predicates and distinct validation steps descriptive helper names. Keep helpers near their feature and extract meaningful responsibilities, not one-line wrappers solely to hide every conditional.
- In React, separate loading, empty, error and populated views with focused components or clear early returns rather than nested JSX ternaries. Preserve existing state ownership and behavior when refactoring.
- Apply these conventions to new and touched code, including tests; avoid unrelated repository-wide rewrites.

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
