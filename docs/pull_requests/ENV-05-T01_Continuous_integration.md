## Ticket

- ENV-05-T01: Create CI pipeline.

## Summary

Adds Windows pull-request CI for locked dependency installation, frontend build, aggregate quality checks, real database bootstrap/migrations and Chromium E2E smoke tests.

## What I changed

- Added a read-only GitHub Actions workflow triggered by main PRs/pushes and manual dispatch.
- Pinned action revisions, Node and Rust versions; reused the repository's pnpm and lockfiles.
- Used the existing root commands as required gates, with cancellation of superseded PR runs and a job timeout.
- Documented environment, failure handling and the distinction between checks and branch protection.

## How to test / QA

Inspect the PR's **Windows quality checks** run. Local gates: `corepack pnpm check` and `corepack pnpm test:e2e`, plus `corepack pnpm db:bootstrap` and `corepack pnpm db:migrate` on a disposable development database.

The [successful hosted run](https://github.com/Velosoda/military-management/actions/runs/34559338584) passed on a fresh Windows runner, including all required quality, database and browser gates. The aggregate includes six regression cases proving each stage failure returns nonzero and stops later stages.

## Artifacts

GitHub step logs are available. Downloadable diagnostic artifacts remain ENV-05-T03.

## Checklist

- [x] Tests / quality gates pass in CI
- [x] README / docs updated
- [x] Build verified on clean environment

## Related Tickets

Depends on completed ENV-04-T09 and ENV-03-T02. Artifact retention is ENV-05-T03; release packaging is REL-01-T01.
