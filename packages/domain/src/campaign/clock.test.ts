import { describe, expect, it, vi } from 'vitest';
import fc from 'fast-check';
import {
  advanceCampaignClock,
  createCampaign,
  MAX_CAMPAIGN_TIME_MINUTES,
  SIMULATION_TICK_MINUTES
} from '../index';

const input = {
  id: 'clock-campaign',
  name: 'Clock test',
  seed: 42n,
  schemaVersion: 2,
  simulationVersion: 'fixture-v1'
};

describe('Campaign clock', () => {
  it('advances one tick while preserving identity and leaving the caller unchanged', () => {
    const current = { ...createCampaign(input) };
    const original = { ...current };
    const next = advanceCampaignClock(current);
    expect(SIMULATION_TICK_MINUTES).toBe(15);
    expect(next).toEqual({ ...original, gameTimeMinutes: original.gameTimeMinutes + 15 });
    expect(current).toEqual(original);
    expect(next).not.toBe(current);
    expect(Object.isFrozen(next)).toBe(true);
    expect(advanceCampaignClock(current)).toEqual(next);
  });

  it('advances exactly one day in 96 ticks across the supported calendar', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -MAX_CAMPAIGN_TIME_MINUTES, max: MAX_CAMPAIGN_TIME_MINUTES - 1440 }),
        (start) => {
          let current = createCampaign({ ...input, gameTimeMinutes: start });
          for (let tick = 1; tick <= 96; tick += 1) {
            current = advanceCampaignClock(current);
            expect(current.gameTimeMinutes).toBe(start + tick * 15);
          }
          expect(current.gameTimeMinutes - start).toBe(1440);
        }
      )
    );
  });

  it.each([
    ['2005-12-31T23:55:00.000Z', '2006-01-01T00:10:00.000Z'],
    ['2000-02-28T23:45:00.000Z', '2000-02-29T00:00:00.000Z'],
    ['1900-02-28T23:45:00.000Z', '1900-03-01T00:00:00.000Z'],
    ['1969-12-31T23:50:00.000Z', '1970-01-01T00:05:00.000Z']
  ])('preserves calendar arithmetic from %s to %s without rounding', (start, end) => {
    const next = advanceCampaignClock(
      createCampaign({
        ...input,
        gameTimeMinutes: Date.parse(start) / 60_000
      })
    );
    expect(new Date(next.gameTimeMinutes * 60_000).toISOString()).toBe(end);
  });

  it('rejects invalid current time and overflow without mutating the campaign', () => {
    for (const gameTimeMinutes of [
      undefined,
      null,
      '0',
      NaN,
      Infinity,
      -Infinity,
      0.5,
      -MAX_CAMPAIGN_TIME_MINUTES - 1,
      MAX_CAMPAIGN_TIME_MINUTES + 1,
      MAX_CAMPAIGN_TIME_MINUTES - 14,
      MAX_CAMPAIGN_TIME_MINUTES
    ]) {
      const current = { ...createCampaign(input), gameTimeMinutes };
      const original = { ...current };
      expect(() => advanceCampaignClock(current as never)).toThrow();
      expect(current).toEqual(original);
    }
    expect(
      advanceCampaignClock(
        createCampaign({
          ...input,
          gameTimeMinutes: MAX_CAMPAIGN_TIME_MINUTES - 15
        })
      ).gameTimeMinutes
    ).toBe(MAX_CAMPAIGN_TIME_MINUTES);
    expect(
      advanceCampaignClock(
        createCampaign({
          ...input,
          gameTimeMinutes: -MAX_CAMPAIGN_TIME_MINUTES
        })
      ).gameTimeMinutes
    ).toBe(-MAX_CAMPAIGN_TIME_MINUTES + 15);
    expect(() => advanceCampaignClock({ ...createCampaign(input), seed: -1n })).toThrow();
  });

  it('does not consult the host clock', () => {
    const current = createCampaign(input);
    const now = vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('Host clock read');
    });
    try {
      expect(advanceCampaignClock(current).gameTimeMinutes).toBe(current.gameTimeMinutes + 15);
      expect(now).not.toHaveBeenCalled();
    } finally {
      now.mockRestore();
    }
  });
});
