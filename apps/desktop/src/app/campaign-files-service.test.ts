import { describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createDesktopCampaignSession } from './campaign-files-service';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
const dto = {
  id: 'one',
  name: 'First',
  seed: '18446744073709551615',
  gameTimeMinutes: 18408960,
  schemaVersion: 2,
  simulationVersion: 'simulation-v1',
  status: 'active'
};

describe('WORLD-01-T03 campaign file transport', () => {
  it('lists per-file errors and decodes full seed precision without converting errors into campaigns', async () => {
    vi.mocked(invoke).mockResolvedValueOnce([
      { status: 'available', fileName: 'campaign-one.sqlite', campaign: dto },
      { status: 'unavailable', fileName: 'campaign-bad.sqlite', error: 'Unsupported save' }
    ]);
    const entries = await createDesktopCampaignSession().list();
    expect(entries).toEqual([
      {
        status: 'available',
        fileName: 'campaign-one.sqlite',
        campaign: { ...dto, seed: 0xffffffffffffffffn }
      },
      { status: 'unavailable', fileName: 'campaign-bad.sqlite', error: 'Unsupported save' }
    ]);
    expect(invoke).toHaveBeenCalledWith('list_campaign_saves', {
      simulationVersion: 'simulation-v1'
    });
  });

  it('loads and saves through native commands without sending a frontend state snapshot', async () => {
    vi.mocked(invoke).mockResolvedValue(dto);
    const session = createDesktopCampaignSession();
    expect((await session.load('campaign-one.sqlite')).campaign.seed).toBe(0xffffffffffffffffn);
    await session.save();
    expect(invoke).toHaveBeenCalledWith('load_campaign_save', {
      fileName: 'campaign-one.sqlite',
      simulationVersion: 'simulation-v1'
    });
    expect(invoke).toHaveBeenLastCalledWith('save_current_campaign', {
      fileName: 'campaign-one.sqlite',
      campaignId: 'one',
      simulationVersion: 'simulation-v1'
    });
    vi.mocked(invoke).mockRejectedValueOnce('Save is busy');
    await expect(session.save()).rejects.toThrow('Save is busy');
    expect(session.selection()?.campaignId).toBe('one');
  });
});
