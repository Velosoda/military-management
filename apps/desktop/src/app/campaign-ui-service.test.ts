import { describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createCampaignUiService, CreatedCampaignError } from './campaign-ui-service';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
describe('WORLD-01-T04 desktop UI service', () => {
  it('selects a created save before saving it and invokes native Quit', async () => {
    let dto: unknown;
    vi.mocked(invoke).mockImplementation(async (command, args) => {
      if (command === 'campaign_schema_version') return 2;
      if (command === 'create_campaign_save') dto = (args as { campaign: unknown }).campaign;
      return dto;
    });
    const service = createCampaignUiService();
    const created = await service.create({ seed: '42' });
    expect(await service.save()).toEqual(created);
    await service.quit();
    expect(invoke).toHaveBeenLastCalledWith('quit_application');
  });
  it('distinguishes a saved campaign that could not be opened from a failed creation', async () => {
    vi.mocked(invoke).mockImplementation(async (command, args) => {
      if (command === 'campaign_schema_version') return 2;
      if (command === 'create_campaign_save') return (args as { campaign: unknown }).campaign;
      throw new Error('Disk unavailable');
    });
    await expect(createCampaignUiService().create({ seed: '42' })).rejects.toBeInstanceOf(
      CreatedCampaignError
    );
  });
});
