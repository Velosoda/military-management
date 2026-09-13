import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  createCampaign,
  DEFAULT_CAMPAIGN_TIME_MINUTES,
  MAX_CAMPAIGN_TIME_MINUTES
} from './campaign';

const input = {
  id: 'campaign-1',
  name: 'First campaign',
  seed: 42n,
  schemaVersion: 2,
  simulationVersion: 'simulation-v1'
};

describe('WORLD-01-T01 campaign entity', () => {
  it('uses the agreed fixed date without reading the host clock and preserves explicit metadata', () => {
    const campaign = createCampaign(input);
    expect(new Date(campaign.gameTimeMinutes * 60_000).toISOString()).toBe(
      '2005-01-01T00:00:00.000Z'
    );
    expect(campaign).toEqual({
      ...input,
      gameTimeMinutes: DEFAULT_CAMPAIGN_TIME_MINUTES,
      status: 'active'
    });
    expect(Object.isFrozen(campaign)).toBe(true);
    expect(createCampaign(input)).toEqual(campaign);
  });

  it('round-trips full-range seeds and historical/future calendar minutes without precision loss', () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: 0n, max: 0xffffffffffffffffn }),
        fc.integer({ min: -MAX_CAMPAIGN_TIME_MINUTES, max: MAX_CAMPAIGN_TIME_MINUTES }),
        (seed, gameTimeMinutes) => {
          const campaign = createCampaign({ ...input, seed, gameTimeMinutes });
          expect(BigInt(campaign.seed.toString())).toBe(seed);
          expect(
            Date.parse(new Date(campaign.gameTimeMinutes * 60_000).toISOString()) / 60_000
          ).toBe(gameTimeMinutes);
        }
      ),
      { seed: 10101, numRuns: 200 }
    );
    for (const year of [-50, 1914, 1962, 2005]) {
      const gameTimeMinutes = Date.UTC(year, 0, 1) / 60_000;
      expect(createCampaign({ ...input, gameTimeMinutes }).gameTimeMinutes).toBe(gameTimeMinutes);
    }
  });

  it('rejects invalid metadata and out-of-range values', () => {
    for (const bad of [
      { id: '' },
      { name: ' ' },
      { simulationVersion: '' },
      { id: 'bad\0id' },
      { seed: -1n },
      { seed: 1n << 64n },
      { gameTimeMinutes: 0.5 },
      { gameTimeMinutes: NaN },
      { gameTimeMinutes: Infinity },
      { gameTimeMinutes: MAX_CAMPAIGN_TIME_MINUTES + 1 },
      { gameTimeMinutes: -MAX_CAMPAIGN_TIME_MINUTES - 1 },
      { schemaVersion: 0 },
      { schemaVersion: 1.5 },
      { schemaVersion: 2 ** 32 }
    ]) {
      expect(() => createCampaign({ ...input, ...bad })).toThrow();
    }
    expect(createCampaign({ ...input, seed: 0n, gameTimeMinutes: 0 }).seed).toBe(0n);
    expect(createCampaign({ ...input, seed: 0xffffffffffffffffn }).seed).toBe(0xffffffffffffffffn);
    expect(() =>
      Reflect.apply(createCampaign, undefined, [{ ...input, status: 'completed' }])
    ).toThrow('Unsupported campaign status');
  });
});
