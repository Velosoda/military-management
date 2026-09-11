# Pull-request CI (ENV-05-T01)

`.github/workflows/ci.yml` runs on pull requests targeting `main`, pushes to `main`, and manual dispatch once the workflow exists on the default branch. The check name is **Windows quality checks**.

## Environment and gates

The workflow uses GitHub's `windows-2022` hosted image, Node 24.13.0, Rust 1.98.1 and the repository's pnpm 9.15.0 package-manager pin. GitHub actions are pinned to full commit hashes. Workspace installation uses `--frozen-lockfile`; native commands use Cargo's `--locked`; Playwright installs the Chromium revision selected by its locked dependency.

The hosted Windows image supplies the Visual C++/Windows SDK prerequisites. The workflow builds frontend assets before the native test build, runs the existing `pnpm check`, bootstraps a fresh disposable runner database, repeats migrations, inspects schema status, then installs Chromium and runs browser smoke tests. Bootstrap itself performs schema/health verification; native tests also verify migration repeatability, rollback and data preservation.

Every stage is required for job success. The aggregate has regression tests that exercise a failing leaf at every stage and prove nonzero/early-stop behavior. There is no `continue-on-error` or success-returning fallback. Updated commits cancel superseded runs for the same PR; the job has a 45-minute limit.

The workflow needs only repository read permission and does not retain checkout credentials. It does not deploy, sign releases, mutate repository settings or access player data. It intentionally uses no dependency/build cache yet, so its first validation exercises fresh dependency installation and compilation. Hosted runner images and registries remain external inputs; pinned tool versions do not make the entire operating-system image immutable.

## Review and boundaries

Open the PR's Checks tab and inspect **Windows quality checks**. Fix failed gates on the same ticket branch and push again. Local equivalents are `corepack pnpm check`, database bootstrap/migration commands, and `corepack pnpm test:e2e`; see [aggregate validation](../testing/aggregate_checks.md) and [Playwright](../testing/playwright_e2e.md).

Adding a workflow makes checks available; requiring them before merge is a separate GitHub branch-protection setting. This ticket does not change that setting. Browser E2E covers the production React frontend, not native window interaction. Release packaging/signing remains REL-01-T01, and downloadable failure artifact retention remains ENV-05-T03. Standard GitHub step logs are available for this workflow.

## Validation

The [successful hosted run](https://github.com/Velosoda/military-management/actions/runs/34559338584) on PR #25 passed every required stage on a fresh Windows runner: locked installation, frontend build, aggregate checks, database bootstrap/repeated migration/status and browser smoke tests. The aggregate includes its six stage-failure regression cases. ENV-05-T01 is complete.
