import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { resolveRoute, routes } from './routes';

// Explicit test-generator seed; unrelated to the future simulation RNG service.
const parameters = { seed: 40405, numRuns: 200 };

describe('ENV-04-T05 property testing', () => {
  it('resolves registered destinations only when available in the supplied route set', () => {
    fc.assert(
      fc.property(fc.subarray(routes), fc.constantFrom(...routes), (available, destination) => {
        expect(resolveRoute(`#/${destination.id}`, available)).toBe(
          available.includes(destination) ? destination : undefined
        );
      }),
      parameters
    );
  });

  it('rejects arbitrary unregistered destinations without throwing', () => {
    const unknownId = fc
      .string({ minLength: 1, maxLength: 200 })
      .filter((id) => !routes.some((route) => route.id === id));
    fc.assert(
      fc.property(unknownId, (id) => {
        expect(resolveRoute(`#/${id}`)).toBeUndefined();
      }),
      parameters
    );
  });

  it('reports and replays a shrunk counterexample for an intentionally false property', () => {
    const intentionallyFalse = fc.property(fc.integer({ min: 1, max: 1000 }), (n) => n === 0);
    const failure = fc.check(intentionallyFalse, parameters);
    expect(failure.failed).toBe(true);
    expect(failure.counterexample).toEqual([1]);
    if (failure.counterexamplePath === null) throw new Error('Expected a replay path');
    const replay = { ...parameters, seed: failure.seed, path: failure.counterexamplePath };
    expect(fc.check(intentionallyFalse, replay).counterexample).toEqual(failure.counterexample);
    expect(() => fc.assert(intentionallyFalse, replay)).toThrow(/Property failed/);
  });
});
