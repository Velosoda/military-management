# Property testing (ENV-04-T05)

fast-check is a pinned root development dependency. Import `fc` from `fast-check` and use `fc.assert(fc.property(...), { seed, numRuns })` inside an ordinary Vitest test. No additional runner or global configuration is required.

Run all unit/integration tests with `corepack pnpm test`, or this example alone with:

```powershell
corepack pnpm run test apps/desktop/src/app/property-testing.test.ts
```

The example runs 200 generated cases per navigation property with explicit seed `40405`. It checks that unavailable destinations cannot resolve and arbitrary unknown destinations are rejected. A separate harness self-test confirms a deliberately false property shrinks to a counterexample, replays, and throws through `fc.assert`. The intentional failure is caught by the self-test; real properties must let assertion failures reach Vitest.

## Reproducing a failure

fast-check failures report the seed, path and counterexample. Pass the reported `seed` and `path` in the failing assertion's options, then run that test by file and name (`-t`). Keep the same generators, property and locked dependency version while replaying. After fixing the bug, retain a named regression example, remove the replay path and rerun the full property. Use another explicit seed for exploratory runs and record any failure seed.

## Future game rules

Generate valid bounded domain inputs and check observable invariants, rather than copying implementation calculations into expectations. Use `fc.asyncProperty` for asynchronous behavior and await `fc.assert`. Create fresh state for each generated case and clean up resources even when assertions fail. Stateful command/model testing can be introduced when real commands exist; the model should describe expected behavior independently of implementation.

These generators are test infrastructure. They do not implement the simulation RNG (ENV-04-T07), invariant registry (ENV-04-T06), or game rules. Property tests complement concrete acceptance and regression examples.

References: [fast-check parameters and replay](https://fast-check.dev/docs/api/interfaces/Parameters/) and [runners](https://fast-check.dev/docs/core-blocks/runners/).
