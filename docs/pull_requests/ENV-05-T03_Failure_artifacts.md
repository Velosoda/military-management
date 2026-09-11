## Ticket

- ENV-05-T03: Add test artifact retention.

## Summary

Retains failed CI command logs, reproduction metadata, browser screenshots/traces/reports and the disposable CI database so failures can be investigated after the runner is discarded.

## What I changed

- Captured command output while preserving nonzero exit codes.
- Added narrowly scoped, failure-only artifact uploads with 14-day retention and unique run/attempt names.
- Gave native bootstrap a dedicated disposable CI database path, including sidecars when present.
- Documented inspection, retention and the boundary with future Scenario Library fixtures.

## How to test / QA

Hosted forced-failure verification is pending. This PR is draft while a temporary browser assertion failure and invalid DB CLI argument verify uploads and failure propagation. Both will be removed before completion and followed by a normal passing run.

## Artifacts

`frontend-failure-<run>-<attempt>` and `native-failure-<run>-<attempt>` on failed Actions runs. See `docs/testing/failure_artifacts.md`.

## Checklist

- [ ] Forced-failure artifact contents verified
- [x] Docs updated
- [ ] Temporary failures removed and normal CI passes

## Related Tickets

Depends on completed ENV-05-T01. Uses ENV-04-T04 browser diagnostics and existing real SQLite tooling. Scenario fixture exports will be integrated with their actual ENV-06 runners.
