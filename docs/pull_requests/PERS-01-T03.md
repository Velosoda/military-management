# PERS-01-T03 - Personnel roster and person detail

## Ticket

- PERS-01-T03

## Summary

Personnel now has a dedicated roster with backend filtering/sorting and separate
person pages. Opening a name or row and returning preserves applied filters, sort
and page. Reads use real campaign saves and show only the player country's people.

## What I changed

- Added feature-local roster, filters, detail, service and tests under
  `apps/desktop/src/pages/personnel/`. Detail shows identity/birthday/age, attributes,
  Career and Health Report with honest placeholders for later systems.
- Added typed `search_personnel` IPC and a read-only save boundary that validates
  filename, compatibility, campaign identity and mandatory player-country scope.
- Extended repository sorting before pagination, with stable ID tie-breaking.
  The UI uses 25-row offset pages; the existing generic ID-keyset API remains intact.
- The initial visit shows loading; sorting/filtering/paging retain the previous rows
  until the latest request completes. Refresh failures retain rows with an error and Retry.
  Campaign/detail navigation resets the view to prevent showing unrelated people.
- Hash route state retains filters/sorting/page across detail and Back navigation.
  Stale async responses are ignored; errors, retry, empty and missing records exist.
- Column headings alternate ascending/descending backend sorting and reset pagination.
  The shared table retains local sorting for other consumers and keyboard name links.
- Filters use categorical checkboxes, named country choices, date inputs and whole-number
  bounds (attributes 0-100); switching fields clears incompatible old values.
- Added nullable death dates through domain, SQLite migration 0006 and IPC to the bio.
  Existing unknown deaths remain unknown; neither last update nor current time is substituted.
- Added explicit `dev:personnel-fixture` tooling for a fresh disposable populated save.
  It is curated development data, not automatic population or recruitment gameplay.
- Carried the user's stack walkthrough into this ticket and updated it with the
  implemented file-to-file data flow and retained illustrative table example.

## How to use / API examples

See [full-stack walkthrough](../development/full_stack_walkthrough.md) for a working
service call, code links and the database-to-table explanation. `searchPersonnel`
accepts a selected SavedCampaign and filters/sort/direction/zero-based page, returning
validated people, hasMore, campaign time and country labels. It requires Tauri;
browser E2E uses isolated IPC doubles, never an alternate production save path.

Use `corepack pnpm dev:personnel-fixture` then load **Personnel development fixture**
for real data. Repeating the command creates a new file; it does not edit the active
save. Native repository tests exercise the same fixture/read boundary and check
that search leaves file bytes unchanged. Schema 6 adds `person.death_at`; create a fresh
fixture for this revision. Loading schema-5 saves still reports incompatibility until
the separate save-upgrade workflow ships; do not reset an existing save.

`Person.deathAt` is a campaign-minute timestamp or `null`. For example,
`createPerson({ ...person, status: 'killed', woundSeverity: null,
deathAt: person.updatedAt })` records a known death at that timestamp. Domain and
SQLite reject dates outside service entry through last update, or a date on a living
person. This is record validation, not the later casualty simulation command.

## How to test / QA

1. Create the fixture using the root command above, then run `corepack pnpm dev`.
2. Load the fixture and open Personnel: 25 rows appear on the first page. Search
   Name contains `Alex`; click the Leadership heading twice (ascending, then descending) and go to page 2.
   The table stays visible while each result refreshes; sorting keeps focus on the column.
3. Open `Alex Morgan 34` via its name (keyboard Enter also works) or another cell
   in the row. A separate page shows current data, Career and Health Report.
4. Click Back to personnel: name filter, Leadership descending and page 2 remain.
   Repeat with browser Back. Sorting affects all 60 matching people, not one page.
5. Add a Leadership range: -1, 101 and fractional values cannot be applied; 0-100
   works. Switch to Status: old numbers clear, and only valid checkbox choices appear.
   Choose killed and apply; open Alex Morgan 05 to see 31 December 2004 as the death
   date. Alex Morgan 11 displays Not recorded. Citizenship offers named countries.
   Clear filters restores the roster; a nonsense name shows the empty state.
6. `Hidden foreign person` is never visible, even when requested by ID. New empty
   campaigns show no invented records. Reloading the app returns to title as before;
   load the fixture again and verify stored person data persists.

These are reviewer steps; executed checks are recorded below.

## Validation performed

- Formatting, lint and TypeScript checks passed.
- `corepack pnpm test`: all 222 tests across 42 files passed, including header
  toggling, validated filters, Back state and known/unknown death biographies.
- `corepack pnpm test:native`: 69 persistence tests, five CLI tests, three desktop
  native tests and one doctest passed. The additional migration-preservation test
  passed separately after it was added (70 persistence tests total).
- Browser E2E: six journeys passed initially, including Personnel; two timed out
  during browser page setup before app interaction. Both passed on a targeted
  rerun using one worker and a 90-second timeout. No project timeout was changed.
- The expanded Personnel browser journey passed after correcting its dropdown locator
  to the accessible combobox role; it also verifies checkbox filters survive Back.
- Production UI/native build passed. The final real Tauri journey passed in 53 seconds,
  including save/reopen, header sorting, category filtering and known/unknown death dates.
  Earlier desktop attempts exposed the same locator issue and a temporary-save cleanup
  collision when browser tests ran concurrently. Run browser and desktop suites sequentially:
  browser cleanup owns the parent `test-results` directory. No user saves were involved.
- Inspected the final roster screenshot. Rust formatting, `git diff --check`, local
  documentation links and all 283 backlog rows validated; only this ticket status changed.
- No clean-machine build performed.

## Artifacts

- Native roster/detail screenshots will be under ignored `test-results/desktop/`.

## Limits

No recruitment gameplay, unit assignment, completed certificate system, career
events or historical wounds are implemented. Name matching retains SQLite's ASCII
case-insensitivity without accent folding. Rank/country IDs and numeric filters are
validated by the backend. Fixture ranks are placeholders: rank/track compatibility
(such as preventing officers from holding Private) remains PERS-03-T01 work. Offset pages are consistent individually, but may shift
if the underlying roster changes between reads.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-01-T02: flexible repository search.
- PERS-01-T05/T06: shared Person/service separation and full Career section.
- PERS-02, TRAIN-01, HIST-02: assignments, certificates and health/career history.

### Roster refresh follow-up

Sorting/filtering no longer remounts the roster or clears its data. Deferred-response
component tests cover retained rows, superseded responses, failed refresh/retry and
campaign isolation. Follow-up validation: all 17 Personnel tests passed, as did TypeScript, targeted
lint/format checks and the Personnel browser journey (including sort-button focus).
The first browser attempt timed out at the title screen before Personnel; the retry
passed. Native tests were not repeated for this UI-only lifecycle change; the native
results above precede this follow-up.

### Persistence organization follow-up

Grouped native sources into database infrastructure, entity repositories, save-file
operations and development tooling. `lib.rs` now contains exports and the shared
result type; connection tests sit beside connection implementation. Root module
re-exports preserve existing Rust callers. Migration SQL and save formats are
unchanged. Updated embedded-file paths and documentation links after the moves.
See [source layout](../persistence/source_layout.md) for where to add future work.
Validation: `corepack pnpm test:native` passed all 70 persistence tests, five CLI
tests, three desktop transport tests and one doctest. Rust formatting and updated
documentation links passed; 14 moved modules were compared with the prior commit
and retain identical implementations. No schema migration or UI behavior changed.
