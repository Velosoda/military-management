# Failed CI diagnostics (ENV-05-T03)

Failed frontend and native jobs attach downloadable archives to the GitHub Actions run. The final quality gate still fails: retaining evidence never converts a failed check into a pass.

## Retained files

| Artifact                           | Contents                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `frontend-failure-<run>-<attempt>` | Command logs and reproduction metadata, Playwright HTML report, failed-test screenshots/traces, and any Vitest coverage output |
| `native-failure-<run>-<attempt>`   | Command logs and reproduction metadata plus the disposable `dev-data/ci.db` and SQLite sidecars, if created                    |

Archives expire after 14 days. They upload only on job failure, use unique names per run attempt, and do not add uploads to successful runs. Ordinary GitHub step logs remain available for failures before checkout/diagnostic setup or unavailable artifact service. Cancellation may interrupt collection; it is not a guaranteed crash dump.

Command output is streamed to the console and an ignored `.cache/ci-logs/` file using PowerShell `Tee-Object`; each step explicitly exits with the command's exit code. `context.json` records commit, ref, run/attempt, job, platform and tool-version references. It uses an allowlist rather than dumping environment variables. Only named diagnostic paths are uploaded, including the hidden `.cache/ci-logs` directory; no environment/config files or build/download caches are included.

## Inspecting a failure

Open the failed Actions run, download its artifact, and extract it. Use `context.json` to identify the exact commit and run attempt, then inspect command logs. For browser failures, open the extracted Playwright report using `corepack pnpm exec playwright show-report <report-directory>`, or inspect a trace with `corepack pnpm exec playwright show-trace <trace.zip>` from a checkout with the matching locked dependencies. The extracted archive preserves relative directory structure.

The native job explicitly uses `dev-data/ci.db` on its disposable runner. Retaining that file and any WAL/SHM sidecars preserves the bootstrap/migration fixture when available; it never selects a developer's personal database. Inspect copies read-only and keep any sidecars with the database. Native unit-test temporary databases still clean up under the ENV-04-T03 contract, so an individual unit-test fixture may not be in the artifact. Its assertion output is retained in the native log.

Actual Scenario Library runners are not implemented yet. When introduced, their owning tickets should emit named fixture data, seed, commands, versions and invariant reports to an explicit diagnostic path and extend this upload allowlist. This ticket does not claim to capture nonexistent scenario/gameplay state.

## Verification

The [forced-failure run](https://github.com/Velosoda/military-management/actions/runs/34650074305) deliberately failed a browser assertion and a DB status command after successful bootstrap. Both jobs and the combined gate failed while both uploads succeeded. Downloaded archives passed ZIP integrity checks; the browser bundle contained logs, allowlisted metadata, HTML report, a PNG screenshot and a readable trace archive. The database bundle contained logs/metadata and a database passing SQLite quick_check with migration version 1. Both artifacts expire after 14 days. Temporary failures have been removed. The [normal hosted run](https://github.com/Velosoda/military-management/actions/runs/34650446245) passed every gate and produced zero failure artifacts.
