# PERS-01-T02 - Flexible personnel search

## Ticket

- PERS-01-T02

## Summary

Adds a native, read-only personnel search API that combines filters across existing
person fields. Retired, discharged and killed personnel remain searchable. Results
are campaign-scoped and returned in bounded, stable ID order.

## What I changed

- Added `person/search.rs` and colocated search tests; reused the Person row decoder
  for existing ID lookup and filtered search. No new schema or dependencies.
- Filters combine with AND. Category choices within one filter combine with OR.
  Numeric/date ranges are inclusive, and either endpoint can be omitted.
- Categories: ID, serving country, citizenship country, rank, career track,
  training stage, status and wound severity. Numbers: all six attributes,
  experience, birth day, joined/created/updated times and derived age.
- Name search is a literal substring; `%`, `_` and quotes are not SQL syntax.
  SQLite ASCII case-insensitivity applies; non-ASCII text matches exactly without
  accent folding. `NoActiveWound` selects absent current wounds, not absence of history.
- Age uses saved campaign time and Gregorian birthdays, including March 1 aging
  for Feb 29 births in non-leap years. No host-clock dependency.
- Whitelist validation and bound SQL parameters reject unsupported fields and
  operations. Assignment filtering is explicitly deferred to PERS-02-T03.

## How to use / API examples

Inside native application/repository code with an existing `Database`:

```rust
use military_management_persistence::person::{PersonFilter, PersonSearch};

let query = PersonSearch {
    filters: vec![
        PersonFilter::In {
            field: "status".into(), values: vec!["available".into()],
        },
        PersonFilter::In {
            field: "career_track".into(), values: vec!["officer".into()],
        },
        PersonFilter::Range {
            field: "leadership".into(), min: Some(60), max: None,
        },
    ],
    limit: 50,
    after_id: None,
};
let first = db.search_people("campaign-id", &query)?;
if let Some(cursor) = first.next_after_id {
    let next = db.search_people("campaign-id", &PersonSearch {
        after_id: Some(cursor), ..query
    })?;
    // next.people contains the following matching records in binary ID order.
}
```

This snippet is reviewed against the API; equivalent filtering/paging is executed
in `packages/persistence/src/repositories/person/search/tests.rs`. Setup with temporary saves
is demonstrated by the existing person repository tests. Database calls take a
read snapshot; inside a write transaction use `tx.search_people(...)` instead.
Search never edits records. `db.person(campaign_id, id)` remains available for
exact ID lookup. This is not a frontend or terminal command yet.

Default page size is 50, allowed range 1-200. At most 32 filters and 32 choices per
category filter; text must be nonblank, no NUL, at most 1024 bytes. Unsupported
fields, categorical values, empty/reversed/out-of-domain ranges and invalid limits
return errors. Numeric equality uses identical bounds. Dates use the same whole
calendar-day/minute units as Person. Keep filters unchanged while following the
cursor. Each page is consistent; later pages may reflect later committed changes.
The caller is responsible for player visibility before exposing results to UI;
campaign scoping is not an authorization policy for enemy records.

## How to test / QA

No UI is introduced. PERS-01-T03 will expose personnel search/detail screens.
Run `corepack pnpm test:native` for repository, CLI and desktop-native checks.
The new tests exercise combinations, every persisted field, page boundaries,
former personnel, read-only reopen, injection-like literal names, invalid requests,
calendar boundaries and transaction-local searches. All use disposable test data.

## Validation performed

- `corepack pnpm test:native`: 65 persistence tests, five CLI tests, three desktop-native tests and one doctest passed. Desktop recompilation took approximately nine minutes; it completed successfully.
- After the final age guard, focused `cargo test --locked --manifest-path packages/persistence/Cargo.toml --target-dir apps/desktop/src-tauri/target person::search::tests`: all seven search tests passed, including future-birthday exclusion. It waited for the shared build directory lock.
- `cargo fmt --manifest-path packages/persistence/Cargo.toml -- --check` and `git diff --check` passed. Backlog: 283 unique, well-formed rows and valid dependency references; only this ticket's status changed.
- Existing duplicate Cargo build-target warning remains outside scope. No TypeScript code changed; the TypeScript suite was not rerun.
- No browser E2E needed for this native-only API; no clean-machine build performed.

## Artifacts

- No new production artifacts; temporary test databases are removed.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-01-T01: person persistence.
- PERS-01-T03: roster/read models/UI.
- PERS-02-T03: assignment service and assignment filters.

## Accepted design follow-up

Recorded shared Person/optional MilitaryService composition, MVP Career section,
per-course training and earned certificates, certificate-based deployment eligibility,
and named civilian casualties in GDD/SDD and their future backlog tickets. Updated
MVP exit dependencies and kept existing statuses. Current search implementation
still targets the existing person schema; these are planned changes, not new APIs
in this PR. Assignment storage depends on course/certificate storage, not training
progression, avoiding a training-enrollment dependency cycle.

Player-facing health/wound presentation is named **Health Report** in the design
and history tickets; underlying wound events remain unchanged.
