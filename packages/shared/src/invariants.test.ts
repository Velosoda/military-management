import { describe, expect, it } from 'vitest';
import {
  assertInvariants,
  createInvariantRegistry,
  InvariantViolationError,
  type Invariant
} from './index';

type Fixture = { readonly items: readonly { readonly id: string; readonly quantity: number }[] };
// Framework fixture only; the inventory domain rule belongs to its own ticket.
const nonnegative: Invariant<Fixture> = {
  id: 'fixture.nonnegative',
  description: 'Fixture quantities must be nonnegative',
  check: ({ items }) =>
    items.flatMap((item) =>
      item.quantity < 0
        ? [
            {
              entityId: item.id,
              path: 'quantity',
              message: `Quantity ${item.quantity} is negative`
            }
          ]
        : []
    )
};

describe('ENV-04-T06 invariant registry', () => {
  it('passes a valid frozen snapshot and lists discoverable metadata', () => {
    const registry = createInvariantRegistry([nonnegative]);
    const state = Object.freeze({
      items: Object.freeze([Object.freeze({ id: 'item-1', quantity: 0 })])
    });
    const report = registry.run(state);
    expect(registry.list()).toEqual([{ id: nonnegative.id, description: nonnegative.description }]);
    expect(report).toEqual({
      passed: true,
      results: [{ ...registry.list()[0], status: 'passed' }]
    });
    expect(() => assertInvariants(report)).not.toThrow();
  });

  it('reports exact entity, field and cause for every invalid fixture item', () => {
    const registry = createInvariantRegistry([nonnegative]);
    const state = {
      items: [
        { id: 'item-1', quantity: -2 },
        { id: 'item-2', quantity: -1 }
      ]
    };
    const report = registry.run(state);
    expect(report).toEqual({
      passed: false,
      results: [
        {
          id: nonnegative.id,
          description: nonnegative.description,
          status: 'failed',
          issues: [
            { entityId: 'item-1', path: 'quantity', message: 'Quantity -2 is negative' },
            { entityId: 'item-2', path: 'quantity', message: 'Quantity -1 is negative' }
          ]
        }
      ]
    });
    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
    expect(registry.run(state)).toEqual(report);
    expect(() => assertInvariants(report)).toThrow(InvariantViolationError);
    try {
      assertInvariants(report);
    } catch (error) {
      expect((error as InvariantViolationError).report).toBe(report);
      expect((error as Error).message).toContain('fixture.nonnegative: Quantity -2 is negative');
    }
  });

  it.each([new Error('broken checker'), 'broken checker'])(
    'fails closed on thrown checks and still runs later checks (%s)',
    (error) => {
      const registry = createInvariantRegistry<Fixture>([
        {
          id: 'broken',
          description: 'Broken check',
          check: () => {
            throw error;
          }
        },
        nonnegative
      ]);
      const report = registry.run({ items: [] });
      expect(report.passed).toBe(false);
      expect(report.results.map((result) => result.status)).toEqual(['error', 'passed']);
      expect(report.results[0]).toMatchObject({ id: 'broken', message: 'broken checker' });
      expect(() => assertInvariants(report)).toThrow('broken: check error: broken checker');
    }
  );

  it('rejects empty, duplicate and blank definitions', () => {
    expect(() => createInvariantRegistry([])).toThrow('must contain checks');
    expect(() => createInvariantRegistry([nonnegative, nonnegative])).toThrow(
      'Duplicate invariant ID'
    );
    for (const definition of [
      { ...nonnegative, id: ' ' },
      { ...nonnegative, description: '' }
    ]) {
      expect(() => createInvariantRegistry([definition])).toThrow('must not be blank');
    }
  });

  it('isolates registration metadata and repeated runs from caller mutations', () => {
    const definition = { ...nonnegative };
    const definitions = [definition];
    const registry = createInvariantRegistry(definitions);
    definition.id = 'changed';
    definitions.length = 0;
    registry.list()[0].id = 'also changed';
    expect(registry.list()[0].id).toBe(nonnegative.id);
    expect(registry.run({ items: [{ id: 'bad', quantity: -1 }] }).passed).toBe(false);
    expect(registry.run({ items: [] }).passed).toBe(true);
  });
});
