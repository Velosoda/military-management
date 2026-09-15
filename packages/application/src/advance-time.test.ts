import { describe, expect, it, vi } from 'vitest';
import { createAdvanceTime } from './advance-time';
import { createCampaign, MAX_CAMPAIGN_TIME_MINUTES } from '../../domain/src/index';

const initial = createCampaign({
  id: 'one',
  name: 'Clock',
  seed: 42n,
  schemaVersion: 4,
  simulationVersion: 'simulation-v1'
});
function fixture() {
  let stored = initial;
  const repository = {
    load: vi.fn(async () => stored),
    commitTick: vi.fn(async (_file: string, expected: typeof initial, next: typeof initial) => {
      expect(expected).toEqual(stored);
      stored = next;
      return stored;
    })
  };
  return { repository, advance: createAdvanceTime(repository) };
}

describe('Time advancement', () => {
  it('publishes committed state before continuing and never publishes a rejected tick', async () => {
    const { advance, repository } = fixture();
    const observed: number[] = [];
    let stop = false;
    const result = await advance(
      'save',
      1440,
      () => stop,
      (progress) => {
        expect(repository.commitTick).toHaveBeenCalledTimes(1);
        expect(progress.campaign.gameTimeMinutes).toBe(initial.gameTimeMinutes + 15);
        observed.push(progress.ticksCompleted);
        stop = true;
      }
    );
    expect(observed).toEqual([1]);
    expect(result.reason).toBe('interrupted');
    const failed = fixture();
    failed.repository.commitTick.mockRejectedValue(new Error('Rejected'));
    const observer = vi.fn();
    expect((await failed.advance('save', 15, () => false, observer)).reason).toBe('failed');
    expect(observer).not.toHaveBeenCalled();
  });
  it('commits 96 contiguous ticks for a day and produces a reproducible trace', async () => {
    const { advance, repository } = fixture();
    const result = await advance('save', 1440);
    expect(result.reason).toBe('completed');
    expect(result.campaign.gameTimeMinutes).toBe(initial.gameTimeMinutes + 1440);
    expect(repository.commitTick).toHaveBeenCalledTimes(96);
    expect(result.ticks).toEqual(
      Array.from({ length: 96 }, (_, i) => ({
        startTime: initial.gameTimeMinutes + i * 15,
        endTime: initial.gameTimeMinutes + (i + 1) * 15
      }))
    );
    expect(await fixture().advance('save', 1440)).toEqual(result);
  });
  it.each([0, 1, 48, 96])('stops at committed tick %s including the final tick', async (stop) => {
    const { advance, repository } = fixture();
    const result = await advance(
      'save',
      1440,
      () => repository.commitTick.mock.calls.length >= stop
    );
    expect(result.reason).toBe('interrupted');
    expect(result.ticks).toHaveLength(stop);
    expect(result.campaign.gameTimeMinutes).toBe(initial.gameTimeMinutes + stop * 15);
  });
  it('reports a failed commit without counting it and allows a subsequent request', async () => {
    const { advance, repository } = fixture();
    const commit = repository.commitTick.getMockImplementation()!;
    repository.commitTick.mockImplementation(async (...args) => {
      if (repository.commitTick.mock.calls.length === 3) throw new Error('Rejected tick');
      return commit(...args);
    });
    const failed = await advance('save', 1440);
    expect(failed.reason).toBe('failed');
    expect(failed.error).toContain('Rejected tick');
    expect(failed.ticks).toHaveLength(2);
    expect(failed.campaign.gameTimeMinutes).toBe(initial.gameTimeMinutes + 30);
    expect((await advance('save', 15)).campaign.gameTimeMinutes).toBe(initial.gameTimeMinutes + 45);
  });
  it('rejects invalid horizons before any write and permits zero-duration inspection', async () => {
    const { advance, repository } = fixture();
    for (const value of [-15, 1, 14, 15.5, NaN, Infinity])
      await expect(advance('save', value)).rejects.toThrow('multiple');
    expect(repository.load).not.toHaveBeenCalled();
    expect((await advance('save', 0)).ticks).toEqual([]);
    repository.load.mockResolvedValue(
      createCampaign({ ...initial, gameTimeMinutes: MAX_CAMPAIGN_TIME_MINUTES })
    );
    await expect(advance('save', 15)).rejects.toThrow('range');
    expect(repository.commitTick).not.toHaveBeenCalled();
  });
  it('rejects overlapping requests and releases the guard after load failure', async () => {
    const { advance, repository } = fixture();
    let reject!: (error: Error) => void;
    repository.load.mockImplementationOnce(
      () =>
        new Promise((_resolve, fail) => {
          reject = fail;
        })
    );
    const pending = advance('save', 15);
    await expect(advance('save', 15)).rejects.toThrow('already running');
    reject(new Error('Load failed'));
    await expect(pending).rejects.toThrow('Load failed');
    expect((await advance('save', 15)).reason).toBe('completed');
  });
  it('does not acknowledge an inconsistent repository response', async () => {
    const { advance, repository } = fixture();
    repository.commitTick.mockResolvedValue(initial);
    const result = await advance('save', 15);
    expect(result.reason).toBe('failed');
    expect(result.error).toContain('reload');
    expect(result.ticks).toEqual([]);
  });
});
