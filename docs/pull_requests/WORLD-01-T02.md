## Ticket

- WORLD-01-T02 — Implement create campaign command

## Summary

Creating a campaign now produces an independent SQLite save and returns committed metadata. Blank fields use `New Campaign` and a generated seed; custom names/seeds are supported. Filenames contain the real UTC creation time and a UUID, while game time still starts on January 1, 2005.

## What I changed

- Added the application creation command with injected ID/seed/clock providers, domain validation and a persistence boundary. Previously callers had to assemble and insert metadata themselves.
- Added a Tauri adapter and native command, preserving full unsigned seed precision through decimal-string JSON. Serde/serde_json are existing transitive dependencies now declared for the command DTO and its tests; no new resolved packages were added.
- Added exclusive new-file creation, migration and transactional metadata insertion. Duplicate filenames and failed writes cannot overwrite another save. Same-time saves remain distinct through UUIDs.
- Development saves use `saves/` beside the configured development database; packaged saves use application-local-data `saves/`.
- Recorded name/seed/filename decisions in the GDD and the command/storage boundary in the SDD. Loading/version compatibility and the start/load UI remain their own tickets.

## How to use / API examples

In desktop application code under `apps/desktop/src/`, with Tauri running:

```ts
import { createNewCampaign } from '@/app/campaign-service';

const saved = await createNewCampaign({ name: 'My campaign', seed: '42' });
// saved.campaign.name === 'My campaign'; saved.campaign.seed === 42n
// saved.fileName === 'campaign-<UTC timestamp>-<UUID>.sqlite'
```

`createNewCampaign()` uses defaults. A seed of `'-1'` rejects before writing. This is an application API, not a shell command or an existing UI button. The call is covered with mocked IPC; native JSON and file-backed persistence are checked separately.

See [the usage guide](https://github.com/Velosoda/military-management/blob/WORLD-01-T02/docs/persistence/campaign_creation.md) for setup, expected results, error handling and the executable Rust documentation example. Creation does not select a global active campaign or build the initial world.

## How to test / QA

1. From the repository root, run `corepack pnpm exec vitest run packages/application/src/create-campaign.test.ts apps/desktop/src/app/campaign-service.test.ts --coverage.enabled=false`. Expect ten passing tests for defaults, explicit seeds, filename uniqueness and failures.
2. Run `corepack pnpm test:native`. Expect temporary SQLite saves to reopen with identical metadata; duplicate/concurrent attempts must leave exactly one winner; invalid creation must leave no save. The Rust usage example also runs here.
3. Run `corepack pnpm check` for the full quality gate. Tests use isolated temporary data and do not reset development/player saves.

No frontend screen changed, so there is no manual New Campaign workflow yet. WORLD-01-T04 owns that screen and its create/reopen E2E test.

## Validation performed

- Focused application/adapter and native creation/transport checks passed.
- `corepack pnpm check` passed: formatting, lint, strict TypeScript, 131 Vitest tests, 44 native tests and one runnable Rust documentation example. The new application command and desktop adapter have 100% statement/branch coverage in this run.
- Rust formatting and `git diff --check` passed. The desktop test target compiled successfully.
- Manual Tauri interaction and browser E2E were not run for this backend-only change. An interrupted process can leave an incomplete file; future load validation must reject it.

## Artifacts

- `docs/persistence/campaign_creation.md` — developer usage and test guide.
- Temporary database fixtures are cleaned up; generated test reports remain ignored.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated, including pertinent GDD/SDD decisions
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment — hosted CI supplies clean-checkout validation

## Related Tickets

- Depends on WORLD-01-T01 (merged).
- WORLD-01-T03 owns loading/version compatibility; WORLD-01-T04 owns the start/load UI; WORLD-03 owns time advancement.
