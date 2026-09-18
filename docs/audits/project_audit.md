# Project audit — 2026-09-05

## Product understanding

The player leads a fictional nation's military institution across peace and war. The same people, formations, equipment, logistics and history persist. Civilian government issues directives; the player issues simple orders and adapts operations after daily simulation produces reports and consequences. Companies maneuver on small operational grids while actual subordinate squads and personnel resolve combat. Knowledge mediates presentation and controller decisions even when MVP1 initially uses perfect information.

The MVP is a constrained two-country vertical slice. Persistent history, seeded simulation, transactional SQLite, resource conservation, a Scenario Library and Simulation Lab are foundational requirements. Full diplomacy, detailed air/naval combat, dynamic company economics, and global scope remain deferred.

## Assessment of inherited work

The monorepo and React/Tauri choice fit the design and are worth preserving. There was no gameplay implementation to scrap. Most package directories contained only manifests; the UI was a static mockup. The primary problems were inaccurate completion claims and incomplete engineering infrastructure.

| Finding                                                                          | Evidence and repair                                                                                                             |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Engineering rules applied only beneath docs and referenced nonexistent filenames | Put the contract at root and point to the actual versioned design sources; docs now links to it                                 |
| Duplicate empty UI app and missing simulation boundary                           | Remove unused `apps/ui` manifest; add `packages/simulation`; replace empty testing package with the SDD's root test directories |
| Root TypeScript check failed on every JSX element                                | Separate framework-neutral checking from frontend configs; frontend inherits shared strict settings                             |
| ESLint had no effective correctness rules and traversed native output            | Enable useful rules, exclude generated directories, and prohibit React/Tauri imports and global randomness in domain/simulation |
| No tests; empty suite could return success                                       | Add bootstrap preservation, version-boundary and unimplemented-command regression tests; remove pass-with-no-tests              |
| Bootstrap generated placeholder manifests and omitted local config               | Validate tracked manifests; provision missing directories/config without overwriting existing files or campaigns                |
| PowerShell wrappers lost exit codes and doctor was invoked without pnpm metadata | Use pinned Corepack invocation, propagate failures, restore caller working directory                                            |
| Runtime checks accepted pnpm 10+ and Node 20 below the manifest minimum          | Check both bounds and add regression coverage                                                                                   |
| Doctor ignored native prerequisites                                              | Add read-only Rust host, Visual C++, Windows SDK and WebView2 checks; report unverified platform/database readiness             |
| Tauri development URL missing and Vite could drift ports                         | Set matching loopback URL and strict Vite port; exclude Rust tree from Vite watcher                                             |
| Rust build rewrote source icons and hid write failures                           | Use static icons generated with the existing Tauri CLI from a small SVG source; build script only invokes tauri-build           |
| Unused Rust shell plugin and serialization/build dependencies                    | Remove unused direct dependencies and shell registration                                                                        |
| Scripts permanently changed user PATH or embedded Dave's checkout path           | Remove ad hoc repair scripts; document supported prerequisites and use project-relative wrappers                                |
| Database mutation commands returned successful no-ops                            | Fail nonzero until the persistence implementation exists; retain read-only status                                               |
| Preview implied a live campaign with working controls                            | Label it as a preview and disable unimplemented actions                                                                         |
| README/backlog/PR draft contradicted actual implementation                       | Rewrite setup/status, reopen premature completion claims, retain native verification as outstanding                             |
| Stray command output and generated artifacts polluted change review              | Remove `MISSING`; ignore native schemas, build logs and TypeScript build metadata                                               |

## Validation

- `corepack pnpm check`: passed formatting, lint, framework-neutral/frontend TypeScript and all 22 regression tests.
- `corepack pnpm build:ui`: passed; built 31 modules into the desktop frontend distribution.
- `corepack pnpm dev`: passed the current ticket's development launch smoke. Vite served HTTP 200 at `127.0.0.1:5173` with the expected React entry point, and the debug executable opened a responsive native `Military Management` window with a nonzero window handle. The smoke-test development session was stopped afterward.
- `corepack pnpm build`: passed; produced the release executable, MSI and NSIS installers under `apps/desktop/src-tauri/target/release/`.
- Native executable launch smoke: passed. The process remained responsive with window title `Military Management` and a nonzero window handle, then the test closed it. This does not verify installer execution, visual rendering, HMR or startup with networking disabled.
- `corepack pnpm run doctor`: passed Windows shell prerequisites. Visual C++, Windows SDK and WebView2 were already installed. Installed the missing Rust `stable-msvc` toolchain and selected it with a repository-scoped rustup override; the global GNU default remains unchanged.
- Locked dependency installation completed. Cargo metadata and offline lockfile generation succeeded after removing unused direct Rust dependencies.
- Clean staged-source checkout installation: `corepack pnpm install --frozen-lockfile --offline` passed with all 247 packages and postinstall steps, using the existing package cache. All eight workspace projects resolve. This validates clean-checkout package installation on this prepared PC, not fresh-PC bootstrap.
- Backlog reference review found 217 unique task cards across 55 stories and 16 epics. Corrected the stale summary; every explicit task-ID reference now resolves.
- `git diff --check`: passed.

The sandbox blocked esbuild and diagnostic subprocesses with `spawn EPERM`; the successful build, test, doctor and native launch runs used approved execution outside that sandbox. Native runtime acceptance remains separate from frontend compilation.

## Remaining implementation work

The active branch `env-02-t02-tauri-shell` implements **ENV-02-T02**, now **Completed** against its own criteria: the root development command opens a dedicated native window, and the root build produces launchable desktop artifacts. HMR edit/reload verification and networking-disabled startup belong to ENV-02-T09/T10 and remain unfinished.

| Previously completed ticket | Reviewed status | Evidence or remaining acceptance work                                                                                                                            |
| --------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ENV-01-T01                  | Completed       | Clean staged-source installation, pinned package manager/lockfile, eight resolving workspaces                                                                    |
| ENV-01-T02                  | In progress     | Local version-boundary tests pass; required CI verification is absent                                                                                            |
| ENV-01-T03                  | Completed       | SDD package/test/data boundaries restored; framework-independent packages and strict typechecks verified                                                         |
| ENV-01-T04                  | In progress     | Windows native diagnostic smoke passes, including the prior failing GNU case; full project/database readiness and companion-platform verification remain partial |
| ENV-01-T05                  | In progress     | Existing setup preserves configuration/data; full fresh-PC dependency installation and DB/migration/seed integration are unfinished                              |
| ENV-01-T06                  | In progress     | Companion script exists; supported macOS/Linux setup has not been validated                                                                                      |
| ENV-01-T07                  | Completed       | Configuration template exists and repeat-run tests prove existing `.env.local` is preserved; full bootstrap remains separate unfinished work                     |
| ENV-01-T08                  | In progress     | Root shell commands work; functional database/scenario commands are not implemented                                                                              |
| ENV-01-T09                  | In progress     | README accurately documents current setup; complete fresh-PC development readiness is not yet delivered                                                          |
| ENV-02-T01                  | Completed       | Strict frontend typecheck, production frontend build and root development orchestration pass                                                                     |

The audit also completed ENV-04-T08's formatting/lint/strict-TypeScript configuration and validated its root commands. ENV-04-T01/T09 remain In progress because the full coverage/integration/invariant/CI foundation is not finished.

The user clarified that bootstrap means fresh-PC dependency installation plus a working development checkout. Existing prerequisite checks and package installation do not satisfy that complete outcome. Further bootstrap development is deferred; this audit repaired the pre-existing setup and made its partial status explicit.

- ENV-01 remains partial: full bootstrap acceptance depends on SQLite migrations/seeds (ENV-03) and scenarios (ENV-06); non-Windows native verification is untested. The companion shell script does not imply platform support has passed.
- ENV-02-T01/T02 have verified frontend and native shells. HMR and offline packaged startup still need their own checks under ENV-02-T09/T10. Tailwind v4, Base UI/shadcn, approved utilities and real navigation have not been implemented.
- ENV-04 has a small working foundation suite, not the full testing milestone. SQLite, React Testing Library, Playwright, fast-check, invariant infrastructure and coverage integration remain incomplete.
- There is no CI, persistent campaign model, command layer, simulation, or Scenario Lab implementation yet.
- Reopened ticket statuses mean acceptance is incomplete; they do not erase useful existing code or git history. This audit is a local repair/review, not completion of all affected tickets.

## Design/backlog discrepancies requiring explicit follow-up

The following documentation corrections were applied explicitly: SDD's companion header now names GDD v0.2; SDD §25 and the root contract use `pnpm run doctor` because pnpm 9's built-in command bypasses the project script; backlog counts and First Coding Sequence ranges now match the actual cards. Invariant tickets reference ENV-04-T06, obsolete operation dependencies reference the current Order/Operation workspace cards, and the disruption scenario depends on combat outcomes rather than armored support. OPS-01-T02 now matches SDD §8's distinction between execution state and the Emergency origin flag. Every explicit task-ID reference resolves to an existing card; story-level and prose dependencies still need expansion as each story is scheduled.

These are recorded rather than resolved through invented gameplay behavior:

1. GDD §22 still calls procurement/resource origin a critical TBD; SDD §9 and procurement tickets specify persistent suppliers, fixed prices, FIFO work orders and partial shipping. Consolidate the approved MVP procurement rules into the GDD before implementing accounting. Payment timing, cancellation/refund behavior and production timing still need explicit rules.
2. The old worked operation example emphasizes long sequential dependencies; revised GDD §11 and SDD §12 favor simple current orders and decision points. Preserve optional dependencies without making the old scripted sequence mandatory UI.
3. ENV-01-T05's full bootstrap acceptance includes DB/seeds that are delivered by ENV-03/ENV-06. Current provisioning is partial; finish integration after those dependencies as the corrected First Coding Sequence now explains.
4. TanStack Table v9 is explicitly required by the design. Verify the intended release/API when ENV-02-T06 is implemented; do not silently substitute another major or pre-release.

## Next sequence

Continue the remaining ENV-02 frontend foundation tickets, starting with ENV-02-T03. Keep HMR and offline startup validation on their owning tickets. Implement SQLite, migrations, transactions, the missing test infrastructure and CI according to dependencies. Integrate complete bootstrap readiness and scenarios before gameplay tickets; further bootstrap implementation is deferred from the current ticket.

## External implementation references

ENV-03-T03 dependency correction (2026-09-07): the user approved replacing its circular ENV-01-T08 prerequisite with completed ENV-01-T03 workspace scaffolding. ENV-01-T08 itself needs the DB/scenario command work to finish and remains In progress. The acceptance criteria are unchanged: root DB commands operate, diagnostics are available, and reset is restricted to development data. See `../persistence/database_commands.md` for the seed-catalog boundary and reset behavior.

ENV-03-T01 decision (2026-09-07): the agreed SQLite bridge scope uses bundled rusqlite in a framework-independent native crate under `packages/persistence`. The desktop development lifecycle opens the configured file; React has no SQL bindings or generic SQL IPC. This supersedes the earlier audit's statement that no SQLite connection exists, without claiming campaign schemas, migration/seed commands, transaction helpers, or bootstrap readiness. SDD §18 and `../persistence/sqlite_foundation.md` record the adapter choice; domain/simulation language remains undecided by this ticket.

Backlog consolidation (2026-09-06): at the user's request, v0.4 replaces the stale v0.3 backlog, which remains available in Git history. All 217 original ticket statuses are preserved, including completed ENV-02-T08; 14 additions remain not started within their gameplay epics and are deferred behind foundation work and prerequisites. Corrected swapped COMBAT-06/07 story headings and corresponding internal dependencies while preserving ticket IDs. AGENTS.md and README now reference v0.4. Report reading layout feedback is recorded in `../frontend/application_navigation.md` for a later ticket.

ENV-02-T08 layout decision (2026-09-06): the user approved Home as the summary landing page with the inbox queue, while retaining Inbox as an omnipresent top-bar destination outside core navigation. The player card sits top left; global controls are Help, Settings, Inbox, and Advance Day. SDD §20 and `../frontend/application_navigation.md` record this refinement. Navigation, including development-only Simulation Lab exclusion from production, passed browser E2E; campaign behavior and later infrastructure tickets remain separate.

ENV-02-T06 follow-up (2026-09-06): TanStack Table 9.2.4 is a published stable release and the ticket uses its v9 APIs. Recharts 3 has internal Redux dependencies, while Recharts 2 is deprecated. The user explicitly approved the internal dependency only; SDD §2.2, the ticket, and AGENTS.md now clarify that direct Redux dependencies/imports and application state remain prohibited. See `../frontend/frontend_utilities.md` for the decision and integration evidence.

- [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/).
- [Tauri Vite integration](https://v2.tauri.app/start/frontend/vite/).
- [Microsoft WebView2 detection](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution).

## 2026-09-08 ? Revised design baseline and backlog reconciliation

The revised GDD, SDD and backlog in `docs/build/` supersede the previous versioned files. Stable filenames and the root authority/README references now identify the current baseline; previous versions remain in Git history.

All 231 ticket IDs remain present. Comparing against merged main `837d9c7` found two status regressions: ENV-03-T03 was In progress and ENV-03-T04 was Not yet started. Both are restored to Completed based on merged PRs #13 and #14. All other statuses are preserved: 18 Completed, 8 In progress, 205 Not yet started. Revised gameplay scope is retained.

The new baseline specifies 15-minute ticks and AdvanceTime interrupts, Operation/Mission/sequential Command queues, shared detection and knowledge, squad Contact/Engagement resolution, persistent casualties and recovery, cell-level control, and military-wide inventory. Detailed local logistics, operation phase machinery, and a separate emergency-order hierarchy are deferred. The existing persistence transaction boundary supports atomic ticks without needing a gameplay implementation now.

Outstanding documentation decisions before dependent work:

- ENV-03-T05 depends on completing ENV-01-T05, while ENV-01-T05 requires the database integration delivered by ENV-03-T05. Proposed correction: depend on the completed workspace scaffold ENV-01-T03 alongside ENV-03-T02/T03, and integrate with the existing partial bootstrap. Full fresh-PC prerequisite installation and scenario readiness remain obligations of their existing tickets. The user approved this dependency correction at ENV-03-T05 kickoff; the backlog now records it.
- Preserved foundation ticket Design Ref values refer to the previous SDD numbering. For example, ENV-03-T05 cites SDD sections 25.2/25.3, while the new section 25 covers testing and has no 25.3. Use the explicit ticket acceptance criteria and current persistence section 21; reconcile references without rewriting completed acceptance criteria.
- The rewritten backlog's immutable-status language must be read as preservation during this document rewrite; normal ticket progression still follows the root engineering contract. It does not freeze unfinished work permanently.

## ENV-04-T01 ? Coverage runner and testing policy

The user approved strong behavior coverage for game/business rules, frontend interactions and core end-to-end workflows, with critical infrastructure paths covered from the foundation stage. Coverage reporting includes unimported source files and uses no arbitrary global percentage gate. See [testing standards](../testing/testing_standards.md).

This ticket completes the Vitest runner/coverage acceptance criteria only. Earlier audit notes grouped coverage, React Testing Library, invariants and CI together; those other layers remain in their own unfinished tickets. Native persistence tests remain part of the aggregate check but are not measured by V8.

## Cell metadata follow-up coherence review

During WORLD-02-T03 planning, the user confirmed explicit multi-cell facilities,
per-cell partial control, and terrain-aware placement/movement as later work.
GDD section 5 and SDD section 6 now distinguish these intended systems from the
currently implemented metadata catalog. GRID-02, CTRL-01-T04 and MAP-01-T04
capture the follow-ups without expanding current implementation scope.

The backlog's PROC-02-T01 still required nonnegative balances, contradicting the
accepted signed-balance rule recorded with WORLD-02-T01. Its acceptance criterion
was aligned with that existing decision; its status was not changed. Water/shore
details, placement orientations, traversal capabilities and partial-control
facility functionality remain explicit kickoff questions for the future tickets.

## Advance Time interaction reconciliation (WORLD-03-T03 discussion)

GDD section 4.2 and SDD section 24 emphasized a player-selected horizon, while
GDD section 25 and the TIME-01 backlog already specified a live timeline/overview
with Pause/Resume/Stop. The user confirmed one-click entry to that live screen,
not a required duration choice followed by an invisible jump. Updated the earlier
sections and planned UI scope to match. Routine events populate the feed;
Decision Points/errors force interruption as section 25 specifies. Backend
horizons remain internal boundaries. No UI or runtime behavior was changed here.

## Formation location dependency reconciliation (PERS-02-T01)

The formation ticket mentioned location, but persistent Cell identity is explicitly
owned by GRID-01-T01 and authoritative formation locations by GRID-01-T03, which
depends on this ticket. The foundation therefore reserves a null-only cell field;
it does not invent cells, substitute sectors or accept dangling location IDs.
The SDD and this ticket's backlog scope now state that boundary explicitly. The
later map tickets retain cell validation, primary-base placement and movement
progress. Optional generic formation containers also remain deferred; the agreed
four-level hierarchy needs none.
