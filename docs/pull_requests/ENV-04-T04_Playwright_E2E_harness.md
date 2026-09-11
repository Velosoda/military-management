## Ticket

ENV-04-T04: Configure Playwright E2E harness.

## Summary

Adds a root Playwright command that builds and launches the real production frontend, exercises representative navigation workflows in Chromium, and retains screenshots/traces on failure.

## What I changed

- Added the pinned test-only Playwright dependency and root install/test/report commands.
- Configured an isolated preview server, fresh browser contexts, fixed locale/timezone, zero retries, and failure artifacts.
- Added core navigation/inbox/reload/history, keyboard recovery, and release-only exclusion smoke tests. Browser runtime errors fail tests.
- Added typechecking and artifact ignore rules, with documentation under the new testing directory.

## How to test / QA

Run `corepack pnpm test:e2e:install`, `corepack pnpm check`, and `corepack pnpm test:e2e`. Open results with `corepack pnpm test:e2e:report`.

## Validation

- `corepack pnpm check` passed: formatting, ESLint, TypeScript, 50 Vitest tests, 29 native tests, and the desktop test build.
- `corepack pnpm test:e2e` passed all three Chromium smoke tests against a freshly built production frontend.
- A temporary, ignored intentional-failure probe returned exit code 1 and produced a readable trace archive and PNG screenshot.
- Verified the HTML report exists and the preview server releases port 4176 after testing.

## Artifacts and boundaries

Ignored `playwright-report/` and `test-results/` hold local diagnostics. This is frontend browser E2E, not native Tauri/IPC or gameplay persistence coverage. The existing native tests remain separate, and CI artifact upload is ENV-05-T03. Production application code is unchanged.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Build verified on clean environment (validated on the existing Windows workspace with newly installed Playwright browsers).

## Related Tickets

ENV-02-T08 provides the navigation workflow. The separately requested documentation reorganization is PR #19; this ticket branches from main and does not include those changes.
