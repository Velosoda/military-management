import { describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createCampaignUiService, CreatedCampaignError } from './campaign-ui-service';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
describe('Desktop campaign service', () => {
  it('locks selection and saving during advancement and releases the lock after Stop', async () => {
    const dto = {
      id: 'one',
      name: 'Test',
      seed: '42',
      gameTimeMinutes: 0,
      schemaVersion: 4,
      simulationVersion: 'simulation-v1',
      status: 'active'
    };
    let complete!: () => void;
    let stop = false;
    vi.mocked(invoke).mockImplementation(async (command) => {
      if (command === 'commit_campaign_clock_tick')
        return new Promise((resolve) => {
          complete = () => resolve({ ...dto, gameTimeMinutes: 15 });
        });
      return dto;
    });
    const service = createCampaignUiService();
    await expect(
      service.advance(
        () => false,
        () => {}
      )
    ).rejects.toThrow('Load a campaign');
    await service.load('campaign-test.sqlite');
    const running = service.advance(
      () => stop,
      () => {}
    );
    // Let the load response reach the first pending native tick.
    await vi.waitFor(() => expect(complete).toBeDefined());
    await expect(service.save()).rejects.toThrow('already running');
    await expect(service.load('other')).rejects.toThrow('already running');
    await expect(service.quit()).rejects.toThrow('already running');
    stop = true;
    complete();
    expect((await running).reason).toBe('interrupted');
    await expect(service.save()).resolves.toMatchObject({ fileName: 'campaign-test.sqlite' });
  });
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
