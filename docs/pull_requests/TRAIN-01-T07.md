## Ticket

- TRAIN-01-T07 — Persist earned training certificates

## Summary

Operational assignment previously had only a qualification interface and test mocks. It can now consume real saved Basic Training certificates, enabling the upcoming Add-to-battalion workflow without bypassing eligibility rules.

## What I changed

- Schema 11 stores immutable earned certificates: stable ID, campaign, person, course, earned campaign time and provenance. A person has at most one earned certificate for a given course. Future attempts/progress remain separate course records.
- The repository rejects duplicate IDs/courses, missing people, cross-campaign references, empty metadata, dates before birth and dates after the campaign clock. Failed transactions roll back awards.
- The assignment evidence provider reads the same transaction as the assignment command. Legacy `training_stage=qualified` does not qualify a soldier. Command rank eligibility remains denied until PERS-03 implements its policy.
- The Military organization development fixture explicitly awards Basic Training to ten healthy unassigned enlisted samples. Its recruits receive no certificates. The fixture uses the real provider for its training assignments.
- Updated GDD/SDD and dependencies so the future training pipeline reuses this storage. PERS-02-T10 owns the Add dialog and the selection/revalidation of a vacant team position.

## How to use / API examples

In a trusted native scenario builder or training service, after creating a person and campaign:

```rust
use military_management_persistence::{Database, PersistenceResult, training::EarnedCertificate};

fn award_basic_training(
    db: &Database,
    campaign_id: &str,
    person_id: &str,
    certificate_id: &str,
    earned_at: i64,
) -> PersistenceResult<()> {
    db.transaction(|tx| tx.award_certificate(&EarnedCertificate {
        id: certificate_id.into(),
        campaign_id: campaign_id.into(),
        person_id: person_id.into(),
        course_id: "basic_training".into(),
        earned_at,
        provenance: "Authored scenario graduate".into(),
    }))
}
```

IDs must be nonblank and unique; `earned_at` is campaign minutes, not wall-clock time. Repeating the award fails rather than rewriting its history. This example was reviewed against the API; repository tests execute the same award/read operations on isolated saves.

For an existing validated `AssignPerson` request, the integration is:

```rust
db.transaction(|tx| {
    let evidence = tx.certificate_qualifications();
    tx.assign_person(&request, &evidence)
})?;
```

Keep all related operations in this transaction, including any legitimate graduation award. Do not call `Database` methods inside the transaction; use its context. `db.earned_certificates(campaign_id, person_id)` reads retained awards in earned-time/ID order. The integration test `operational_assignment_consumes_real_evidence_in_the_same_transaction` executes the real provider: assignment rejects without evidence, succeeds after an award, and still rejects unavailable personnel. No frontend command accepts award claims.

## How to test / QA

1. Stop an existing `pnpm dev` process. Run `corepack pnpm dev:military-fixture` from the repository root to create a new schema-11 save, then `corepack pnpm dev` to rebuild the native app.
2. Load the newest **Military organization fixture**. Military Organization still shows the hierarchy, nine assigned recruits and unassigned people with distinct names. The certificates currently have no frontend viewer or Add button; those UI capabilities remain their owning tickets.
3. The native fixture test reads the saved Basic Training evidence and confirms that the recruit has none. Run `cargo test --locked --manifest-path packages/persistence/Cargo.toml --target-dir apps/desktop/src-tauri/target repositories::training` to exercise the repository and real assignment integration.

Schema-10 saves still need the future player-facing SAVE-01-T05 upgrade workflow. This migration is tested through the explicit native migration API; normal Load does not rewrite old saves or fabricate certificates. Generate a fresh development fixture for this branch.

## Validation performed

- Persistence Clippy passed with `--all-targets -- -D warnings -A clippy::too_many_arguments`; the exemption remains for the existing personnel reader.
- Final `corepack pnpm test:native` passed: 118 persistence unit tests, 5 CLI tests, 1 doctest and 3 desktop transport tests. The initial assignment test used an invalid standalone team; corrected its setup to create a squad with child teams before the successful full rerun.
- Rust formatting, Markdown formatting and `git diff --check` passed. Created a fresh schema-11 development fixture with the root command.
- Manual Tauri walkthrough and a clean-environment build were not performed.

## Artifacts

- Migration: `packages/persistence/migrations/0011_training_certificate.sql`.
- Repository/provider: `packages/persistence/src/repositories/training/`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [x] Applicable API examples and manual testing steps verified against the final implementation
- [ ] Build verified on clean environment

## Related Tickets

- PERS-02-T03 assignment rules; PERS-02-T05 organization browsing; PERS-02-T10 Add dialog.
- TRAIN-01-T01 course records; TRAIN-01-T03 graduation; PERS-03 rank policy; SAVE-01-T05 save upgrade workflow.
