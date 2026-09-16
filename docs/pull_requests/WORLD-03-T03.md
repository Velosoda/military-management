# WORLD-03-T03 - Failed-tick rollback regression

## Ticket

- WORLD-03-T03

## Summary

The real clock persistence path now has regression coverage proving that a failed
third tick cannot leave partial data behind or undo the first two committed ticks.
Both statement failure and transaction-commit failure are tested, including retry.

## What I changed

- Added two tests in [campaign_files.rs](../../packages/persistence/src/saves/campaign_files.rs)
  using disposable save databases and the production `commit_clock_tick` function.
- A test-only SQLite trigger updates a counter and writes a history row with each
  clock transition. The third tick either raises a statement failure after those
  writes or introduces a deferred foreign-key violation that fails at commit.
- Reopen verifies unchanged campaign metadata, exactly two retained history rows,
  counter value two and no invalid child row. Removing the injected fault permits
  exactly one successful retry of the third tick, with counter/history totals three.
- Updated the handoff guide with the requested short learning summary convention.

- Reconciled the accepted live Advance Time workflow across GDD/SDD and future
  UI tickets: direct entry, incremental committed progress, timeline/overview and
  Pause/Resume/Stop. Recorded the older horizon wording discrepancy in the audit;
  no new UI or progress-stream implementation is included.

No production API or gameplay behavior changed. The injected tables/trigger are
test scaffolding, not campaign schema, game resources or the future event system.
The existing transaction implementation required no repair.

## How to use / API examples

The unchanged native entry point is
`campaign_files::commit_clock_tick(directory, file_name, campaign_id, simulation_version, expected_time, next_time)`.
See [the advancement API guide](WORLD-03-T02.md) for the application/desktop usage.

The tests demonstrate the important guarantee:

```text
Tick 1 commits -> saved time +15, test effects 1
Tick 2 commits -> saved time +30, test effects 2
Tick 3 fails   -> saved time +30, test effects still 2
Remove fault and retry
Tick 3 commits -> saved time +45, test effects 3
```

Each test owns a temporary directory; no player save is used or modified. The
directory is automatically cleaned up after test connections close. Never install
the fault-injection triggers into a development or player save.

## How to test / QA

1. Run `corepack pnpm test:native` from repository root. Look for
   `failed_tick_statement_rolls_back_all_effects_and_preserves_prior_ticks` and
   `failed_tick_commit_rolls_back_all_effects_and_allows_retry`.
2. Run `corepack pnpm check` for the full gate.
3. No new UI or manual gameplay action is available. WORLD-03-T04 owns time controls.

## Validation performed

- `corepack pnpm check`: passed formatting, lint, TypeScript, 196 Vitest tests, 63 native tests and one doctest. Both injected failure modes and successful retries passed against real SQLite saves.
- Rust formatting and `git diff --check` passed. All 276 backlog rows remain well formed; only WORLD-03-T03 status changed; future UI descriptions were reconciled without changing their statuses.
- No browser/desktop E2E or clean-machine build was run; no frontend changes.

## Artifacts

- No release/UI artifact; temporary test saves are automatically removed.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- WORLD-03-T02: production clock transaction and application failure handling
- WORLD-03-T04: frontend advancement controls
- ENV-03-T04: transaction boundary
