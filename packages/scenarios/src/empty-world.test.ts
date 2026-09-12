import { describe, expect, it } from 'vitest';
import { createScenarioRegistry, emptyWorld, type ScenarioFixture } from './index';

describe('ENV-06-T04 EmptyWorld', () => {
  it('registers and builds only valid campaign metadata and empty entity collections', () => {
    const registry = createScenarioRegistry<ScenarioFixture>();
    registry.register(emptyWorld);
    expect(registry.list()[0]).toMatchObject({ id: 'empty-world', name: 'EmptyWorld', seed: 42n });
    const snapshot = registry.build(emptyWorld.id).snapshot();
    expect(snapshot.invariants.passed).toBe(true);
    expect(snapshot.state.campaign).toMatchObject({ name: 'EmptyWorld', seed: 42n });
    expect(snapshot.state.campaign.status).toBe('active');
    expect(new Date(snapshot.state.campaign.gameTimeMinutes * 60_000).toISOString()).toBe(
      '2005-01-01T00:00:00.000Z'
    );
    const collections = Object.entries(snapshot.state).filter(([key]) => key !== 'campaign');
    expect(collections.every(([, items]) => Array.isArray(items) && items.length === 0)).toBe(true);
  });

  it.each([0n, 99n, 0xffffffffffffffffn])(
    'rebuilds independent identical state for seed %s',
    (seed) => {
      const registry = createScenarioRegistry<ScenarioFixture>();
      registry.register(emptyWorld);
      const session = registry.build(emptyWorld.id, seed);
      const initial = session.snapshot();
      expect(initial.state.campaign.seed).toBe(seed);
      expect(session.reset()).toEqual(initial);
      expect(session.snapshot().state).not.toBe(initial.state);
      expect(session.snapshot().state.people).not.toBe(initial.state.people);
      expect(registry.build(emptyWorld.id, seed).snapshot()).toEqual(initial);
      expect(session.checkInvariants().invariants.passed).toBe(true);
      expect(() => session.run(1)).toThrow('campaign clock');
      expect(session.reset()).toEqual(initial);
    }
  );
});
