import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { createRng, RNG_VERSION, type SeededRng } from './index';

const sample = (rng: SeededRng, count = 6) => Array.from({ length: count }, () => rng.nextUint32());

describe('ENV-04-T07 deterministic RNG', () => {
  it('matches the published PCG32 seed 42, sequence 54 reference vector', () => {
    expect(RNG_VERSION).toBe('pcg32-fnv1a64-utf16le-v1');
    expect(sample(createRng(42n))).toEqual([
      0xa15c02b7, 0x7b47f409, 0xba1d3330, 0x83d2f293, 0xbfa4784b, 0xcbed606e
    ]);
  });

  it('reproduces generated seeds and contexts without ambient randomness or time', () => {
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('ambient randomness');
    });
    vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('ambient time');
    });
    fc.assert(
      fc.property(
        fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
        fc.array(fc.string(), { maxLength: 6 }),
        (seed, keys) => {
          expect(sample(createRng(seed, keys), 30)).toEqual(sample(createRng(seed, keys), 30));
        }
      ),
      { seed: 40407, numRuns: 100 }
    );
  });

  it('derives streams independently of parent draws, sibling order and caller array mutation', () => {
    const keys = ['tick:4'];
    const root = createRng(1n, keys);
    keys[0] = 'changed';
    const expected = sample(root.derive('detection', 'entity:1'));
    // Independently calculated from the documented derivation with Python integer arithmetic.
    expect(expected).toEqual([
      0x9ded87f8, 0x76b19526, 0xb2d54bba, 0x1024b396, 0x12cd736e, 0x5f4cbbaa
    ]);
    sample(root, 100);
    sample(root.derive('combat'), 100);
    expect(sample(root.derive('detection').derive('entity:1'))).toEqual(expected);
    expect(sample(createRng(1n, ['tick:4', 'detection', 'entity:1']))).toEqual(expected);
    expect(sample(root.derive('entity:1', 'detection'))).not.toEqual(expected);
    expect(sample(createRng(2n, ['tick:4', 'detection', 'entity:1']))).not.toEqual(expected);
    expect(sample(root.derive('ab', 'c'))).not.toEqual(sample(root.derive('a', 'bc')));
    expect(sample(root.derive('a/b'))).not.toEqual(sample(root.derive('a', 'b')));
  });

  it('produces bounded integers and half-open floats including full uint32 bounds', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 2 ** 32 }), (bound) => {
        const rng = createRng(0n);
        for (let i = 0; i < 30; i++) {
          const integer = rng.integer(bound);
          expect(Number.isInteger(integer)).toBe(true);
          expect(integer).toBeGreaterThanOrEqual(0);
          expect(integer).toBeLessThan(bound);
          const float = rng.nextFloat();
          expect(float).toBeGreaterThanOrEqual(0);
          expect(float).toBeLessThan(1);
        }
      }),
      { seed: 40407, numRuns: 100 }
    );
    expect(createRng(42n).integer(1)).toBe(0);
    expect(createRng(42n).integer(2 ** 32)).toBe(0xa15c02b7);
    expect(createRng(42n).nextFloat()).toBe(0xa15c02b7 / 2 ** 32);
  });

  it('rejects incomplete residue ranges before mapping a bounded integer', () => {
    const rng = createRng(42n);
    const bound = 2 ** 31 + 1;
    expect(rng.integer(bound)).toBe(0xa15c02b7 % bound);
    // The next reference output 0x7b47f409 falls below the rejection threshold.
    expect(rng.integer(bound)).toBe(0xba1d3330 % bound);
    expect(rng.nextUint32()).toBe(0x83d2f293);
  });

  it('rejects invalid input without consuming a draw', () => {
    for (const seed of [-1n, 1n << 64n, 42 as unknown as bigint]) {
      expect(() => createRng(seed)).toThrow('unsigned 64-bit bigint');
    }
    expect(() => createRng(0n, [1 as unknown as string])).toThrow('keys must be strings');
    const rng = createRng(42n);
    for (const bound of [0, -1, 1.5, NaN, Infinity, 2 ** 32 + 1]) {
      expect(() => rng.integer(bound)).toThrow('RNG bound');
    }
    expect(rng.nextUint32()).toBe(0xa15c02b7);
  });
});
