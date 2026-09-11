# Playwright frontend E2E harness (ENV-04-T04)

## Run from the repository root

```powershell
corepack pnpm test:e2e:install
corepack pnpm test:e2e
corepack pnpm test:e2e:report
```

The install command downloads the Chromium version pinned by the locked Playwright dependency. Run it on a new workstation and after Playwright upgrades. Normal tests run headlessly. Use `corepack pnpm run test:e2e --headed` for visible browser execution. Linux hosts may also need system browser dependencies; this ticket is verified on Windows.

Playwright builds the existing production frontend and starts Vite preview on `127.0.0.1:4176`. A second Vite development server on `127.0.0.1:4177` serves the [Simulation Lab workflow](simulation_lab.md) in the `chromium-development` project (ENV-06-T03). It owns both servers and shuts them down after the suite. An occupied port fails setup rather than silently testing another server. Each test gets a fresh browser context with a fixed locale/timezone; tests use roles/names and retrying assertions rather than fixed sleeps. Console errors and uncaught page errors fail tests.

## What the smoke suite proves

- The real frontend boots to Home, keeps advance time disabled without a campaign, and navigates all core screens and the global inbox.
- Active navigation, heading focus, reload and browser back/forward work together.
- An unknown route can recover through keyboard navigation; Help is keyboard-accessible.
- The production build excludes Simulation Lab and development preview data.

This is browser-level E2E of the same React frontend used by Tauri. It does not launch the native window or validate Tauri IPC, WebView2-specific behavior, save persistence or gameplay. Tauri remains the canonical manual development environment. Native SQLite tests and desktop checks remain in `pnpm check`; real campaign journeys will extend the harness when their application boundaries exist.

## Failure artifacts

Failures retain `test-results/**/trace.zip` and screenshots. `playwright-report/index.html` links to the results; open it with `test:e2e:report`. Artifacts are ignored by Git and excluded from lint/format scans. There are no automatic retries to hide failures. Tests marked `.only` fail the run.

Run `corepack pnpm check` and `corepack pnpm test:e2e` before reviewing E2E changes. They are separate commands: the existing aggregate check does not download browsers or silently add browser prerequisites to bootstrap. Failed CI runs upload these diagnostics through [failure artifact retention](failure_artifacts.md) (ENV-05-T03).

The configuration and tests are typechecked and linted. Vitest explicitly discovers unit/integration directories, so Playwright tests are not accidentally executed by Vitest.

References: [Playwright web server](https://playwright.dev/docs/test-webserver), [test configuration](https://playwright.dev/docs/test-configuration), and [trace viewer](https://playwright.dev/docs/trace-viewer).
