## Ticket

- ENV-05-T02: Create structured development logger.

## Summary

Adds structured JSON-line development logging with campaign, day/game time, entity, system/phase, seed and version context so errors can retain references needed for reproduction.

## What I changed

- Added a shared logger with an injected synchronous output sink and scoped child context.
- Serialized bigint seeds as exact decimal strings and retained complete RNG stream keys.
- Normalized error name/message/stack without reading wall clocks or consuming randomness.
- Added seven tests and documented sink ownership, context lifetime and the distinction from authoritative events/saves.

## How to test / QA

Run `corepack pnpm check`. Focused validation: `corepack pnpm run test packages/shared/src/development-logger.test.ts`.

Validation: `corepack pnpm check` passed formatting, ESLint, strict TypeScript, all 82 Vitest tests (including seven logger tests), 29 native tests and the desktop test build. Browser workflows are unchanged; hosted CI will run the browser smoke suite.

## Artifacts

Existing ignored Vitest coverage reports. Logging API and integration guidance: `docs/development/structured_logging.md`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Build verified on clean environment (local checks use the existing Windows workspace; hosted CI runs on this PR).

## Related Tickets

Depends on completed ENV-01-T03. Reproduction test uses the ENV-04-T07 RNG. Sink integration into actual gameplay belongs to its feature tickets; retained/exported diagnostics remain ENV-05-T03. No automatic telemetry, file writes or campaign persistence was added.
