import { describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createDesktopAdvanceTime } from './advance-time-service';
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

describe('Desktop clock persistence bridge', () => {
  it('loads the selected save and sends expected and next time without losing seed precision', async () => {
    const campaign = {
      id: 'one',
      name: 'Test',
      seed: '18446744073709551615',
      gameTimeMinutes: 0,
      schemaVersion: 4,
      simulationVersion: 'simulation-v1',
      status: 'active'
    };
    vi.mocked(invoke)
      .mockResolvedValueOnce(campaign)
      .mockResolvedValueOnce({ ...campaign, gameTimeMinutes: 15 });
    const result = await createDesktopAdvanceTime()('campaign-test.sqlite', 15);
    expect(invoke).toHaveBeenNthCalledWith(1, 'load_campaign_save', {
      fileName: 'campaign-test.sqlite',
      simulationVersion: 'simulation-v1'
    });
    expect(invoke).toHaveBeenNthCalledWith(2, 'commit_campaign_clock_tick', {
      fileName: 'campaign-test.sqlite',
      campaignId: 'one',
      simulationVersion: 'simulation-v1',
      expectedTime: 0,
      nextTime: 15
    });
    expect(result.reason).toBe('completed');
    expect(result.campaign.seed).toBe(18446744073709551615n);
  });
});
