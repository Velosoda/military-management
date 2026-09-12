# Loading and saving campaigns (WORLD-01-T03)

The application can now list local saves, load valid campaign metadata and save the selected current file. WORLD-01-T04 consumes this backend through the title screen and Settings Save button; see [the UI guide](../pull_requests/WORLD-01-T04.md) for the current workflow.

## What Save means

Save uses the **current campaign file**. It does not create a checkpoint/copy or upload data. Game commands already commit authoritative state to SQLite. Save checks the selected campaign's identity and versions, flushes any committed WAL data into the main database, syncs the file, and returns its current metadata after success. With no intervening changes, there is no new metadata to write.

The application sends only the selected filename, campaign ID and supported simulation version. It never sends a frontend copy of game state to overwrite SQLite. Future game commands must keep persisting their mutations transactionally; this button is not a replacement for that rule.

The native operation uses SQLite's [FULL WAL checkpoint](https://www.sqlite.org/pragma.html#pragma_wal_checkpoint), checks its busy result, and syncs the current file. A blocked checkpoint or file I/O error reports failure so the caller can retry.

## Use the desktop API

Create one session for the desktop shell and reuse it across navigation. This code belongs in desktop application code under `apps/desktop/src/`, running in Tauri, not in PowerShell:

```ts
import { createDesktopCampaignSession } from '@/app/campaign-files-service';

const session = createDesktopCampaignSession();
const entries = await session.list();
const entry = entries.find((item) => item.status === 'available');

if (entry?.status === 'available') {
  const loaded = await session.load(entry.fileName);
  console.log(loaded.campaign.name, loaded.campaign.seed); // seed is bigint

  const saved = await session.save();
  console.log(saved.fileName === loaded.fileName); // true: same save file
}
```

The application/adapter tests execute this list/load/save sequence with controlled repository/IPC responses. Native tests separately exercise real files, version errors, JSON serialization and durability. The snippet itself was reviewed against those APIs; no manual Tauri UI interaction is claimed.

After `createNewCampaign(...)`, call `session.load(created.fileName)` to select it. Creation does not implicitly change another session's selection. `session.selection()` returns a copy of its filename/ID handle; campaign state stays in persistence.

Entries use a discriminated union:

```ts
// Healthy entry:
// { status: 'available', fileName, campaign }
// Damaged/incompatible entry:
// { status: 'unavailable', fileName, error }
```

Show unavailable entries with their error instead of pretending they are empty campaigns. Several saves can share a root seed; select by filename/campaign identity, not seed. Listing does not automatically select or resume a campaign. An absent saves directory produces an empty list without creating the directory.

## Errors and compatibility

- `save()` before a successful load rejects with “Load a campaign before saving.”
- A failed load leaves the previous selection intact. Failed saves also retain selection so the player can retry.
- Overlapping load/save calls on the same session reject with a busy message; a late load cannot change the save target underneath another operation.
- A missing file is never recreated by load/save. A file replaced with a different campaign is rejected when saving until explicitly loaded again.
- Accept only the installed migration version (currently 2), matching validated migration history/campaign schema metadata, and the application's `simulation-v1` label. Earlier/later/edited histories, empty saves, invalid metadata and unsupported simulation labels are rejected with guidance to use a compatible application or restore a backup. Listing/loading do not migrate or repair anything.
- Automatic migration of older campaign formats is not enabled by this ticket. The existing explicit migration runner remains available to future compatibility work; the current prior schema predates the campaign table.

Native file access stays under the configured saves directory. The catalog considers `campaign-*.sqlite` entries and orders filenames descending (newest generated timestamps first). Unsafe names, directories and symbolic links are rejected. Arbitrary import/export and cloud catalogs are outside this ticket. SQLite may manage WAL shared-memory sidecars while reading an existing WAL database; campaign data is opened read-only for listing/loading.

## Run the checks yourself

From the repository root:

```powershell
corepack pnpm exec vitest run packages/application/src/campaign-session.test.ts apps/desktop/src/app/campaign-files-service.test.ts --coverage.enabled=false
corepack pnpm test:native
```

Expect six application/adapter tests to pass. Native tests create isolated temporary saves and verify list/load, committed progress surviving save/reopen, full-range seeds, WAL checkpointing, invalid versions/data, missing/replaced files and retry after another writer releases its lock. The corrupt-file fixture deliberately bypasses database safeguards in tests only.

For the complete quality gate, run `corepack pnpm check`. These tests do not reset development data or player saves. Manual create/save/quit/reopen/load steps belong to the title-screen ticket when the controls exist.
