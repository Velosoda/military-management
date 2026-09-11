# Aggregate validation (ENV-04-T09)

Run `corepack pnpm check` from the repository root before opening a PR. `pnpm check` is equivalent when the pnpm shim is enabled. Install the documented Node/pnpm and native Rust/Tauri prerequisites first.

The command runs these stages sequentially and stops at the first failure:

| Stage          | Coverage                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------- |
| `format:check` | Prettier checks supported source/config/docs without rewriting them                                |
| `lint`         | ESLint checks authored JS/MJS/TS/TSX, including tests, with zero warnings allowed                  |
| `typecheck`    | Strict TypeScript for packages/root tests and config, desktop source and Vite config               |
| `test`         | Vitest unit/integration/component tests with coverage, including invariant, RNG and property tests |
| `test:native`  | Real SQLite/migration/transaction/CLI tests and the desktop test build                             |

A failed stage returns nonzero and later stages do not run. Fix the reported problem, optionally rerun that stage, then rerun the aggregate before review. Formatting fixes are explicit through `corepack pnpm format`; `check` does not auto-fix source. It does create ignored test reports and native build artifacts, so it is not the read-only environment doctor.

## Boundaries

Browser E2E remains a separate `corepack pnpm test:e2e` command with an explicitly installed Playwright browser. Run it for browser workflow changes and as the dedicated CI E2E gate. The aggregate does not silently add browser/bootstrap prerequisites or claim release packaging validation.

Invariant checks currently run as ordinary Vitest tests, including intentionally invalid fixtures and assertion failures. Future implemented game rules must add their invariant tests to the discovered suites. This command does not run unimplemented domain rules or inspect a player's campaign database. Native tests own disposable SQLite databases.

No Git hooks are installed by this ticket; this is the stable local command for pre-commit/pre-PR use. The CI workflow is documented under ENV-05-T01.

## ENV-04-T08 completion review

The existing ESLint, Prettier and strict TypeScript configuration covers current workspace sources and tests. Root TypeScript includes package source/tests and root TS tests/config; the desktop command checks both app and Vite projects. ESLint checks all current JS/MJS/TS/TSX sources, including test files and architecture/randomness restrictions. Rust tests/builds use Cargo; ESLint and TypeScript do not validate Rust.

Formatting deliberately excludes generated/dependency/build/test-output files, local database data, the scratch `docs/commands.md`, lockfiles and the authoritative design documents whose table layout is preserved. These exclusions are documented scope, not evidence that every file extension is checked by Prettier. No configuration repair was required for ENV-04-T08, and its completed status is retained.

## Failure-path evidence

`tests/integration/check-command.test.mjs` runs the actual root aggregate script in disposable packages through the pinned pnpm version, with network disabled and leaf commands replaced by recording fixtures. It verifies success order plus failure/early-stop behavior for each of the five stages. This checks command orchestration without recursively invoking the real test suite; the full repository run separately validates the real tools and tests.

The [CI workflow](../workflow/continuous_integration.md) runs these same gates in parallel frontend/native jobs, alongside database and browser smoke checks (ENV-05-T01).
