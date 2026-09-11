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

The [forced-failure run](https://github.com/Velosoda/military-management/actions/runs/34650074305) verified failed frontend/native/final statuses and successful uploads. Downloaded archives contained the expected logs/metadata, HTML report, valid PNG/readable trace and an intact SQLite fixture with migration version 1. Artifact expiry confirmed 14-day retention. Temporary failures are removed. The [normal hosted run](https://github.com/Velosoda/military-management/actions/runs/34650446245) passed every gate and produced zero failure artifacts.

## Artifacts

`frontend-failure-<run>-<attempt>` and `native-failure-<run>-<attempt>` on failed Actions runs. See `docs/testing/failure_artifacts.md`.

## Checklist

- [x] Forced-failure artifact contents verified
- [x] Docs updated
- [x] Temporary failures removed and normal CI passes

## Related Tickets

Depends on completed ENV-05-T01. Uses ENV-04-T04 browser diagnostics and existing real SQLite tooling. Scenario fixture exports will be integrated with their actual ENV-06 runners.
