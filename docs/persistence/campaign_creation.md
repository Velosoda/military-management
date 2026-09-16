# Creating a campaign (WORLD-01-T02)

The creation command now produces a real, independent SQLite save and returns its committed Campaign metadata. Previously, callers could only build a domain record or insert one through the low-level repository themselves.

## Player defaults and save naming

- An omitted, empty or whitespace-only name becomes `New Campaign`. Custom names are trimmed and stored as display text; they do not become paths.
- An omitted or blank seed is generated once from Web Crypto. An explicit seed is unsigned decimal text from `0` through `18446744073709551615`. Surrounding whitespace and leading zeroes are normalized; decimals, signs, exponents and overflow are rejected. Input is limited to 20 digits.
- Game time begins at **2005-01-01 00:00**, independently of the machine's clock. Status is `active`; the initial simulation label is `simulation-v1`.
- A filename looks like `campaign-2026-09-11T18-30-00-000Z-c7b0bc80-b5f2-4fc0-a447-f4c107803510.sqlite`. It contains the real creation timestamp in UTC and a generated UUID. Equal names or timestamps are allowed because the IDs distinguish saves.

Development saves live in `saves/` beside the database selected by `MILITARY_MANAGEMENT_DB_PATH`. Packaged saves use the Tauri application-local-data `saves/` directory. The command returns the filename, not an arbitrary path supplied by the frontend. It does not replace or select the shared development database.

## Use it from desktop application code

This example belongs in a desktop event handler or application integration under `apps/desktop/src/`. It is not a PowerShell command and requires the Tauri runtime. The adapter test exercises this call with a mocked transport; native tests separately verify the JSON contract and actual SQLite writes.

```ts
import { createNewCampaign } from '@/app/campaign-service';

const saved = await createNewCampaign({
  name: 'My first campaign',
  seed: '42'
});

console.log(saved.fileName); // campaign-<real UTC timestamp>-<UUID>.sqlite
console.log(saved.campaign.name); // My first campaign
console.log(saved.campaign.seed); // 42n (bigint, not a JSON number)
console.log(new Date(saved.campaign.gameTimeMinutes * 60_000).toISOString());
// 2005-01-01T00:00:00.000Z
```

`await createNewCampaign()` uses both defaults. `await createNewCampaign({ seed: '-1' })` rejects before any save is written. Catch the rejected promise in the future UI to display an error; do not show success until it resolves. Repeating a successful call deliberately creates another independent campaign; names are not duplicate keys. A filename collision is rejected rather than overwriting or silently loading an existing save.

The New/Load Campaign screen is **not implemented by this ticket**, so there is no new button to click yet. Browser-only development does not substitute an in-memory save. Do not wire this command into the existing in-memory Simulation Lab just to test it.

## Application boundary for tests and future callers

`packages/application/src/create-campaign.ts` exports `createCampaignCommand(repository, providers)`. The repository supplies `schemaVersion()` and `create(fileName, campaign)`; the providers supply `id()`, `seed()` and `now()`. Tests inject a fixed UUID, seed and date rather than relying on randomness or the wall clock.

The [command tests](../../packages/application/src/create-campaign.test.ts) contain an executable fixture and examples covering defaults, custom names, full-range seeds, same-time saves and failures. The application owns defaults/domain validation. The [desktop adapter](../../apps/desktop/src/app/campaign-service.ts) owns Web Crypto and Tauri calls. SQL and file ownership stay in native persistence.

The adapter reads the installed native schema version, sends the validated record with its seed converted to decimal text, then reconstructs an immutable domain record from the committed response. Native Serde DTOs use camelCase and reject numeric seeds, fractional timestamps and unexpected fields. The bridge follows [Tauri's command serialization conventions](https://v2.tauri.app/develop/calling-rust/).

## Native repository example and failure behavior

`campaign_save::create(directory, file_name, &record)` in [campaign_save.rs](../../packages/persistence/src/saves/campaign_save.rs) includes a runnable Rust documentation example using a temporary directory. It creates a save, reopens it, checks its metadata, and proves that duplicate creation fails. It runs with the native test suite and cleans up the temporary directory.

Creation exclusively reserves the filename before opening SQLite. It applies migrations, inserts metadata inside the existing transaction boundary, reads back that metadata, and returns only after commit. Existing files, including non-database files, are never opened for replacement. Unsafe filenames and existing SQLite sidecars are rejected.

Ordinary failures close SQLite and remove the newly reserved incomplete file; cleanup errors are reported explicitly. A process crash may leave an incomplete file. Loading and compatibility validation belong to WORLD-01-T03 and must not treat an incomplete file as a usable campaign. This ticket adds no world entities, clock advancement, event-history schema or global active-campaign state.

## Run the checks yourself

From the repository root:

```powershell
corepack pnpm exec vitest run packages/application/src/create-campaign.test.ts apps/desktop/src/app/campaign-service.test.ts --coverage.enabled=false
corepack pnpm test:native
```

The first command checks application behavior and adapter calls. The second checks real SQLite creation, reopening, failed-write cleanup, simultaneous duplicate creation, JSON transport and the Rust usage example, alongside existing native infrastructure tests. Fixtures use temporary directories; these checks do not reset your development database or player saves.

For the full quality gate, run `corepack pnpm check`. No manual UI creation check is claimed for this backend ticket. The future frontend ticket should add the actual screen and a create/reopen workflow test.
