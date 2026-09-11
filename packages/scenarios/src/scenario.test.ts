import { describe, expect, it } from 'vitest';
import { createScenarioRegistry, type ScenarioDefinition } from './index';

type State = { draws: number[] };
const fixture: ScenarioDefinition<State> = {
  id: 'ENV-06-T01-seeded-draws',
  name: 'Seeded draws',
  description: 'Framework fixture, not a gameplay scenario.',
  tags: ['framework'],
  seed: 42n,
  build: ({ rng }) => ({ draws: [rng.integer(1000)] }),
  step: (state, { rng }) => ({ draws: [...state.draws, rng.integer(1000)] }),
  invariants: [
    {
      id: 'bounded-draws',
      description: 'Draws are between zero and 999',
      check: (state) =>
        state.draws.every((value) => value >= 0 && value < 1000)
          ? []
          : [{ message: 'Draw out of range', path: 'draws' }]
    }
  ]
};

function registry(definition = fixture) {
  const result = createScenarioRegistry<State>();
  result.register(definition);
  return result;
}

describe('ENV-06-T01 scenario lifecycle', () => {
  it('ENV-06-T03 rechecks invariants without advancing or consuming random draws', () => {
    let checks = 0;
    const scenarios = registry({
      ...fixture,
      invariants: [
        {
          ...fixture.invariants[0],
          check: (state) => {
            checks += 1;
            return fixture.invariants[0].check(state);
          }
        }
      ]
    });
    const session = scenarios.build(fixture.id);
    expect(checks).toBe(1);
    expect(session.checkInvariants()).toEqual(session.snapshot());
    expect(checks).toBe(2);
    expect(session.snapshot().steps).toBe(0);
    expect(session.run(3)).toEqual(scenarios.build(fixture.id).run(3));
  });
  it('lists registered metadata in order without exposing callbacks or mutable tags', () => {
    const scenarios = registry();
    scenarios.register({ ...fixture, id: 'second' });
    const listed = scenarios.list();
    expect(listed.map(({ id }) => id)).toEqual([fixture.id, 'second']);
    expect(listed[0]).toEqual({
      id: fixture.id,
      name: fixture.name,
      description: fixture.description,
      tags: ['framework'],
      seed: 42n
    });
    listed[0] = { ...listed[0], tags: ['changed'] };
    expect(scenarios.list()[0].tags).toEqual(['framework']);
    expect(createScenarioRegistry<State>().list()).toEqual([]);
  });

  it('builds independent state and resets both builder and run randomness', () => {
    const scenarios = registry();
    const first = scenarios.build(fixture.id);
    const initial = first.snapshot();
    const completed = first.run(5);
    expect(completed).toMatchObject({
      scenarioId: fixture.id,
      seed: 42n,
      steps: 5,
      reason: 'step-limit',
      invariants: { passed: true }
    });
    expect(completed.state.draws).toHaveLength(6);
    expect(first.reset()).toEqual(initial);
    expect(first.snapshot().state).not.toBe(initial.state);
    expect(first.run(5)).toEqual(completed);
    const second = scenarios.build(fixture.id);
    second.run(2);
    expect(second.run(3)).toEqual(completed);
    expect(scenarios.build(fixture.id, 99n).run(5).state).not.toEqual(completed.state);
    expect(scenarios.build(fixture.id, 99n).run(5)).toEqual(
      scenarios.build(fixture.id, 99n).run(5)
    );
  });

  it('stops at a condition including at build time and never exceeds the supplied budget', () => {
    const scenario = registry({ ...fixture, stopWhen: (_, steps) => steps >= 3 }).build(fixture.id);
    expect(scenario.run(2)).toMatchObject({ steps: 2, reason: 'step-limit' });
    expect(scenario.run(10)).toMatchObject({ steps: 3, reason: 'condition-met' });
    expect(scenario.run(10).steps).toBe(3);
    expect(
      registry({ ...fixture, stopWhen: () => true })
        .build(fixture.id)
        .run(0).reason
    ).toBe('condition-met');
    expect(registry().build(fixture.id).run(0).steps).toBe(0);
  });

  it('halts on invalid initial or stepped state with actionable invariant results', () => {
    const invalid = registry({
      ...fixture,
      build: () => ({ draws: [-1] }),
      step: () => {
        throw new Error('must not advance');
      }
    }).build(fixture.id);
    expect(invalid.run(10)).toMatchObject({ steps: 0, reason: 'invariant-failed' });
    const failure = registry({
      ...fixture,
      step: () => ({ draws: [1000] }),
      stopWhen: (_, steps) => steps === 1
    })
      .build(fixture.id)
      .run(10);
    expect(failure).toMatchObject({
      steps: 1,
      reason: 'invariant-failed',
      invariants: {
        passed: false,
        results: [
          {
            id: 'bounded-draws',
            status: 'failed',
            issues: [{ message: 'Draw out of range', path: 'draws' }]
          }
        ]
      }
    });
  });

  it('reports thrown invariant checks and requires reset after a step callback throws', () => {
    const brokenCheck = registry({
      ...fixture,
      invariants: [
        {
          id: 'broken',
          description: 'Throws',
          check: () => {
            throw new Error('check failed');
          }
        }
      ]
    }).build(fixture.id);
    expect(brokenCheck.run(1)).toMatchObject({
      reason: 'invariant-failed',
      invariants: { results: [{ status: 'error', message: 'check failed' }] }
    });
    let shouldThrow = true;
    const scenario = registry({
      ...fixture,
      step: (state, context) => {
        context.rng.nextUint32();
        if (shouldThrow) throw new Error('step failed');
        return fixture.step(state, context);
      }
    }).build(fixture.id);
    expect(() => scenario.run(1)).toThrow('step failed');
    expect(() => scenario.run(1)).toThrow('reset');
    shouldThrow = false;
    scenario.reset();
    const recovered = scenario.run(2);
    scenario.reset();
    expect(scenario.run(2)).toEqual(recovered);
  });

  it('rejects duplicate/unknown IDs and malformed definitions, seeds and budgets', () => {
    const scenarios = registry();
    expect(() => scenarios.register(fixture)).toThrow('Duplicate');
    expect(() => scenarios.build('missing')).toThrow('Unknown');
    for (const change of [
      { id: ' ' },
      { name: '' },
      { description: '' },
      { tags: [' '] },
      { seed: -1n },
      { invariants: [] }
    ]) {
      expect(() => registry({ ...fixture, ...change })).toThrow();
    }
    expect(() => scenarios.build(fixture.id, 1n << 64n)).toThrow();
    const scenario = scenarios.build(fixture.id);
    for (const limit of [-1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => scenario.run(limit)).toThrow(RangeError);
    }
    expect(scenario.run(1).steps).toBe(1);
  });
});
