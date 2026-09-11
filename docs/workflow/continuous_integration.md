# Pull-request CI (ENV-05-T01)

`.github/workflows/ci.yml` runs on main PRs/pushes and manual dispatch. **Windows quality checks** is the final combined result, suitable for branch protection; this ticket does not change repository protection settings.

## Required checks

A scope job compares the complete PR against its base (or a push against its previous commit). Only changes confined to `README.md` and Markdown under `docs/` qualify for formatting-only validation. Code, configuration, scripts, assets, deletions of code and unknown/empty history run all checks. Rename detection is disabled so moving code into documentation cannot hide its original path. Manual dispatch runs every gate.

A documentation-only commit on a PR that still contains code changes does not bypass its code gates. This is intentional: a green PR must validate all its changes, not just its most recent commit.

For code changes two Windows jobs run concurrently:

- **Frontend and browser checks**: locked installation, formatting, lint, strict TypeScript, Vitest unit/integration/invariant tests and Playwright Chromium smoke tests.
- **Native and database checks**: frontend assets needed by Tauri, native SQLite/migration/transaction/CLI tests, desktop test compilation, fresh database bootstrap, repeat migration and status.

The final **Windows quality checks** job fails if scope detection or any required job fails, is cancelled, or is unexpectedly skipped. For documentation-only changes it requires successful formatting and an intentionally skipped native job. The workflow itself is not skipped by path filters, so a final check is always reported. Local `pnpm check` retains its existing sequential behavior and failure-path regression tests.

## Environment and caching

Tools remain pinned to Node 24.13.0, Rust 1.98.1, pnpm 9.15.0 and full GitHub action commit hashes on `windows-2022`. Workspace and Cargo installations honor their lockfiles. Hosted Windows images supply native prerequisites; the OS image itself is not immutable.

pnpm's content-addressed download store is cached by platform, pnpm version and lockfile. Native CI caches Cargo registry/git downloads and the shared target directory by platform, Rust version, lockfiles and commit, with fallback to compatible prior builds. Cargo still decides what needs rebuilding; a cache hit never skips a test command. Cache misses are normal and must build successfully. No campaign database, credentials or test report is cached. GitHub controls cache visibility between branches and PR merge refs; a new PR may be cold until main has a reusable cache.

The first optimized run fills the caches and can still be slow. Later runs should avoid most dependency compilation; cache restore/save also takes time, so measured runs are the evidence for improvement. Frontend/browser work no longer waits for native compilation. Updated commits cancel superseded PR runs.

## Boundaries and validation

Permissions remain read-only, checkout credentials are not retained, and the workflow neither deploys nor changes player data. Downloadable [failure artifacts](../testing/failure_artifacts.md) are retained by ENV-05-T03; release packaging/signing remains REL-01-T01. Browser smoke tests exercise the production frontend, not native window interaction.

The [original uncached run](https://github.com/Velosoda/military-management/actions/runs/34559338584) passed all gates. Its Vitest suite took about 20 seconds, while native compilation took approximately 54 seconds plus 3 minutes 50 seconds. The revised scope classifier has regression tests. The [optimized hosted run, attempt 2](https://github.com/Velosoda/military-management/actions/runs/34560423539/attempts/2) passed after the first attempt populated both caches. The native job decreased from 7m18s cold to 2m09s cached; its two compilation steps took 3.59s and 3.40s. Frontend/browser checks ran in parallel and passed. From the first job start through the final gate, the cached workflow took 2m44s. These are observed timings, not a guaranteed runtime. Real-history CLI probes also verified documentation-only push, full-PR and manual-run classification. ENV-05-T01 is complete.
