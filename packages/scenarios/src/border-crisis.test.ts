import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  borderCrisis,
  borderCrisisGraph,
  createScenarioRegistry,
  type BorderCrisisState
} from './index';

function session(seed = 42n) {
  const registry = createScenarioRegistry<BorderCrisisState>();
  registry.register(borderCrisis);
  return registry.build(borderCrisis.id, seed);
}

describe('BorderCrisis geography', () => {
  it('builds two valid countries with bases, forest, an airfield and cross-border routes', () => {
    const current = session().snapshot();
    const state = current.state;
    expect(current.invariants.passed).toBe(true);
    expect(state.countries.map((country) => country.controller)).toEqual(['player', 'ai']);
    expect(state.regions).toHaveLength(2);
    expect(state.sectors).toHaveLength(2);
    expect(state.cells).toHaveLength(12);
    expect(state.connections).toHaveLength(16);
    expect(state.cells.filter((cell) => cell.infrastructure === 'base')).toHaveLength(2);
    expect(state.cells.some((cell) => cell.terrain === 'forest')).toBe(true);
    const graph = borderCrisisGraph(state);
    const west = state.cells[0];
    const east = state.cells[5];
    const airfield = state.cells.find((cell) => cell.infrastructure === 'airfield')!;
    expect(graph.route(west.id, east.id)).toEqual(state.cells.slice(0, 6).map((cell) => cell.id));
    expect(graph.route(east.id, west.id)).toEqual(
      state.cells
        .slice(0, 6)
        .reverse()
        .map((cell) => cell.id)
    );
    expect(graph.route(west.id, airfield.id)).toHaveLength(6);
    expect(state.formations).toEqual([]);
    expect(state.people).toEqual([]);
    expect(state.operations).toEqual([]);
  });

  it('supports alternate and disconnected border fixtures without inferring missing edges', () => {
    const run = session();
    const state = run.snapshot().state;
    const west = state.cells[0].id;
    const east = state.cells[5].id;
    const upperWest = state.cells[2].id;
    const upperEast = state.cells[3].id;
    state.connections.splice(
      state.connections.findIndex((edge) => edge.from === upperWest && edge.to === upperEast),
      1
    );
    expect(run.checkInvariants().invariants.passed).toBe(true);
    const route = borderCrisisGraph(state).route(west, east)!;
    expect(route).toHaveLength(8);
    expect(route).toContain(state.cells[8].id);
    expect(route).toContain(state.cells[9].id);
    state.connections.splice(
      state.connections.findIndex(
        (edge) => edge.from === state.cells[8].id && edge.to === state.cells[9].id
      ),
      1
    );
    expect(run.checkInvariants().invariants.passed).toBe(true);
    expect(borderCrisisGraph(state).route(west, east)).toBeNull();
    expect(session().snapshot().state.connections).toHaveLength(16);
  });

  it('replays fresh owned geography for uint64 seeds and refuses invented simulation steps', () => {
    fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 0xffffffffffffffffn }), (seed) => {
        const run = session(seed);
        const initial = run.snapshot();
        expect(initial.state.campaign.seed).toBe(seed);
        expect(initial.invariants.passed).toBe(true);
        expect(session(seed).snapshot()).toEqual(initial);
        expect(run.reset()).toEqual(initial);
        expect(run.snapshot().state.cells).not.toBe(initial.state.cells);
        expect(run.snapshot().state.cells[0]).not.toBe(initial.state.cells[0]);
      }),
      { numRuns: 20 }
    );
    const run = session();
    expect(run.run(0).reason).toBe('step-limit');
    expect(() => run.run(1)).toThrow('geography only');
    expect(run.reset().invariants.passed).toBe(true);
  });

  it.each<[string, (state: BorderCrisisState) => void]>([
    [
      'duplicate cell identity',
      (s) => {
        s.cells[1].id = s.cells[0].id;
      }
    ],
    [
      'missing parent',
      (s) => {
        s.cells[0].sectorId = 'missing';
      }
    ],
    [
      'foreign campaign',
      (s) => {
        s.cells[0].campaignId = 'other';
      }
    ],
    [
      'overlapping cells',
      (s) => {
        s.cells[1].column = 0;
      }
    ],
    [
      'invalid terrain',
      (s) => {
        Object.assign(s.cells[0], { terrain: 'invalid' });
      }
    ],
    [
      'invalid infrastructure',
      (s) => {
        Object.assign(s.cells[0], { infrastructure: 'invalid' });
      }
    ],
    [
      'diagonal edge',
      (s) => {
        s.connections.push({ from: s.cells[0].id, to: s.cells[7].id });
      }
    ],
    [
      'missing endpoint',
      (s) => {
        s.connections.push({ from: s.cells[0].id, to: 'missing' });
      }
    ],
    [
      'wrong country count',
      (s) => {
        s.countries.pop();
      }
    ],
    [
      'duplicate layout',
      (s) => {
        s.layouts[1] = s.layouts[0];
      }
    ],
    [
      'foreign layout',
      (s) => {
        s.layouts[0] = { ...s.layouts[0], campaignId: 'other' };
      }
    ],
    [
      'out-of-bounds sector',
      (s) => {
        s.sectors[0] = { ...s.sectors[0], column: 1 };
      }
    ],
    [
      'invalid country balance',
      (s) => {
        s.countries[0] = { ...s.countries[0], procurementBalanceMinor: 1n << 63n };
      }
    ]
  ])('rejects %s before running a modified fixture', (_name, corrupt) => {
    const run = session();
    corrupt(run.snapshot().state);
    expect(run.checkInvariants().invariants.passed).toBe(false);
    expect(run.run(1).reason).toBe('invariant-failed');
  });
});
