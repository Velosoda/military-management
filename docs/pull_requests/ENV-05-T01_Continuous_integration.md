## Ticket

- ENV-05-T01: Create CI pipeline.

## Summary

Adds Windows pull-request CI with cached dependency/native builds and parallel frontend/browser and native/database checks. Documentation-only PRs run formatting; a stable final gate reports success only when every applicable check passes.

## What I changed

- Pinned action revisions, Node and Rust; retained frozen pnpm and locked Cargo installation.
- Added conservative full-PR change detection with tests; unknown changes/history require full checks.
- Cached pnpm downloads and compatible Cargo build outputs without skipping test execution.
- Split frontend/browser and native/database validation into independent jobs, retaining the Windows quality checks result.
- Documented cache lifetime, cold runs, branch visibility and validation boundaries.

## How to test / QA

Inspect **Windows quality checks** and both job logs. Local commands remain `corepack pnpm check` and `corepack pnpm test:e2e`.

The [original cold run](https://github.com/Velosoda/military-management/actions/runs/34559338584) passed 72 Vitest, 29 native and three browser tests, plus database bootstrap/repeated migration. Scope-classifier tests pass locally. Hosted validation of the optimized workflow is pending.

## Artifacts

GitHub step logs. Downloadable diagnostic artifacts remain ENV-05-T03. Build/download caches exclude databases, credentials and test reports.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Optimized CI verified on hosted environment

## Related Tickets

Depends on completed ENV-04-T09 and ENV-03-T02. Artifact retention is ENV-05-T03; release packaging is REL-01-T01. Branch protection settings are unchanged.
