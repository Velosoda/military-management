# Deterministic RNG (ENV-04-T07)

The shared source entry point exports `createRng`, `SeededRng` and `RNG_VERSION`. There are no runtime dependencies or global generator instances.

```typescript
const root = createRng(42n);
const detection = root.derive('campaign:1', 'tick:16', 'detection', 'entity:7');
const roll = detection.nextFloat(); // [0, 1), 32-bit precision
const index = detection.integer(6); // 0 through 5, using rejection sampling
```

The required seed is an unsigned 64-bit bigint, including zero. Convert an exact decimal string with `BigInt(text)` at an application boundary; do not pass a potentially rounded JavaScript number. This ticket does not define campaign storage or save/resume behavior. BigInts require explicit string conversion for JSON.

## Reproducibility contract

PCG32 XSH-RR uses exact 64-bit BigInt arithmetic and produces unsigned 32-bit outputs. The root stream uses sequence selector 54. Derived streams use FNV-1a-64 over the JSON-encoded context string array, with each UTF-16 code unit encoded low byte first. PCG uses the selector's low 63 bits. Context hashing is deterministic, not a collision-free identity scheme.

`derive` appends keys to the full context, always starting a fresh stream from the original root seed. It does not consume the parent. Parent draws, sibling execution order and caller changes to the original context array do not affect derived streams. Recreating the same derived stream restarts its sequence: retain a stream while consuming an operation's draws, and include stable tick/system/entity identifiers to separate operations. Within one stream, draw order still matters.

The version `pcg32-fnv1a64-utf16le-v1` covers algorithm, initialization and context encoding. Changing any of these requires an explicit reproducibility/version decision. Persisted simulation versioning and mid-operation RNG state recovery belong to their owning campaign/simulation tickets. This generator is for simulation, not cryptographic secrets. BigInt performance should be measured with actual simulation workloads before optimizing.

## Validation and enforcement

Run `corepack pnpm check`. Tests cover the upstream PCG reference vector, an independently calculated derived vector, 100 generated seed/context cases, context boundaries, stream isolation, zero/max seeds, bounds, rejection sampling and invalid inputs. No timing-based or statistical pass/fail thresholds are used.

The ESLint rule rejects direct, computed and destructured `Math.random` access in domain/simulation TS, TSX, JS and MJS. Its test invokes the actual repository ESLint configuration. This is a practical guard, not complete data-flow analysis: reviews must also reject ambient clocks/entropy and aliases or wrappers that bypass it. Checks receiving randomness should accept an explicit `SeededRng` or a narrower required interface.

Algorithm/reference vector: [PCG minimal implementation](https://www.pcg-random.org/using-pcg-c-basic.html). The adapted algorithm retains attribution and the [Apache-2.0 license](../../packages/shared/LICENSE-PCG.txt).
