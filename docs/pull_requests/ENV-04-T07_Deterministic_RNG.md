## Ticket

- ENV-04-T07: Create deterministic RNG service.

## Summary

Adds an explicit seeded RNG and context-derived streams so unrelated simulation draws cannot perturb each other's sequences. Domain/simulation randomness lint enforcement now covers TS, TSX, JS and MJS and has regression tests.

## What I changed

- Added a versioned PCG32 service using exact 64-bit BigInt arithmetic, with uint32, half-open float and rejection-sampled integer outputs.
- Added derivation from an unsigned 64-bit seed and stable context tuple, independent of parent consumption and sibling execution order.
- Added published and independently calculated sequence vectors, seeded property checks, boundary/error tests and an actual-ESLint guard test.
- Documented stream lifetime, versioning, context encoding, JSON boundaries and limitations; retained upstream PCG attribution and license.

## How to test / QA

Run `corepack pnpm check`. Focused checks: `corepack pnpm run test packages/shared/src/rng.test.ts tests/integration/rng-lint.test.mjs`.

Validation: `corepack pnpm check` passed formatting, ESLint, strict TypeScript, 66 Vitest tests, 29 native tests and the desktop test build. The RNG module has 100% line/branch/function coverage. E2E was not rerun because application screens and the browser harness are unchanged.

## Artifacts

Existing ignored Vitest coverage reports are under `coverage/`. API guidance is in `docs/testing/deterministic_rng.md`.

## Checklist

- [x] Tests added / updated
- [x] README / docs updated
- [ ] Build verified on clean environment (validated in the existing Windows workspace).

## Related Tickets

Depends on completed ENV-01-T03. Campaign persistence, simulation-version storage and save/resume integration remain in their owning tickets. This ticket introduces no gameplay rules, distributions, tuning or new runtime dependency.
