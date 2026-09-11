// PCG32 XSH-RR adapted to TypeScript BigInt from Melissa O'Neill's PCG reference.
// Copyright 2014 Melissa O'Neill. Apache-2.0; see ../LICENSE-PCG.txt.
// Context derivation and the public API are project-specific additions (ENV-04-T07).
const MASK_64 = (1n << 64n) - 1n;
const UINT32_RANGE = 2 ** 32;
export const RNG_VERSION = 'pcg32-fnv1a64-utf16le-v1';

export interface SeededRng {
  nextUint32(): number;
  /** A value in [0, 1), with 32 bits of precision. */
  nextFloat(): number;
  /** Uniform integer in [0, exclusiveMax). */
  integer(exclusiveMax: number): number;
  /** Fresh stream from root seed and full context; does not consume this stream. */
  derive(...keys: string[]): SeededRng;
}

function contextSequence(context: readonly string[]): bigint {
  if (context.length === 0) return 54n;
  // JSON preserves tuple boundaries; hash each UTF-16 code unit low byte first.
  const text = JSON.stringify(context);
  let hash = 14695981039346656037n;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    for (const byte of [code & 255, code >>> 8]) {
      hash = ((hash ^ BigInt(byte)) * 1099511628211n) & MASK_64;
    }
  }
  return hash;
}

/** Seed is an explicit unsigned 64-bit integer; no clock or ambient entropy. */
export function createRng(seed: bigint, context: readonly string[] = []): SeededRng {
  if (typeof seed !== 'bigint' || seed < 0n || seed > MASK_64) {
    throw new RangeError('RNG seed must be an unsigned 64-bit bigint');
  }
  if (context.some((key) => typeof key !== 'string')) {
    throw new TypeError('RNG context keys must be strings');
  }
  const keys = [...context];
  const increment = ((contextSequence(keys) << 1n) | 1n) & MASK_64;
  let state = 0n;
  const nextUint32 = () => {
    const previous = state;
    state = (previous * 6364136223846793005n + increment) & MASK_64;
    const bits = Number((((previous >> 18n) ^ previous) >> 27n) & 0xffffffffn);
    const rotation = Number(previous >> 59n);
    return ((bits >>> rotation) | (bits << ((32 - rotation) & 31))) >>> 0;
  };
  nextUint32();
  state = (state + seed) & MASK_64;
  nextUint32();

  return {
    nextUint32,
    nextFloat: () => nextUint32() / UINT32_RANGE,
    integer(exclusiveMax) {
      if (!Number.isInteger(exclusiveMax) || exclusiveMax < 1 || exclusiveMax > UINT32_RANGE) {
        throw new RangeError('RNG bound must be an integer from 1 through 2^32');
      }
      // Reject the incomplete residue range instead of biasing with modulo alone.
      const threshold = UINT32_RANGE % exclusiveMax;
      let value: number;
      do {
        value = nextUint32();
      } while (value < threshold);
      return value % exclusiveMax;
    },
    derive: (...suffix) => createRng(seed, [...keys, ...suffix])
  };
}
