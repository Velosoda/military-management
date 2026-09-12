import { afterEach, describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createNewCampaign } from './campaign-service';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
afterEach(() => vi.restoreAllMocks());

describe('WORLD-01-T02 native campaign adapter', () => {
  it('sends exact decimal seeds and converts committed metadata back into the domain', async () => {
    vi.mocked(invoke).mockImplementation(async (command, args) => {
      if (command === 'campaign_schema_version') return 2;
      return (args as { campaign: unknown }).campaign;
    });
    const saved = await createNewCampaign({ name: 'Test', seed: '18446744073709551615' });
    expect(saved.campaign.seed).toBe(0xffffffffffffffffn);
    expect(invoke).toHaveBeenLastCalledWith('create_campaign_save', {
      fileName: saved.fileName,
      campaign: { ...saved.campaign, seed: '18446744073709551615' }
    });
  });

  it('draws only the initial root seed from Web Crypto when omitted', async () => {
    const entropy = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      (array as Uint8Array).fill(255);
      return array;
    });
    vi.mocked(invoke).mockImplementation(async (command, args) => {
      if (command === 'campaign_schema_version') return 2;
      return (args as { campaign: unknown }).campaign;
    });
    expect((await createNewCampaign()).campaign.seed).toBe(0xffffffffffffffffn);
    expect(entropy).toHaveBeenCalledTimes(1);
  });

  it('surfaces native failure instead of falling back to an unsaved browser campaign', async () => {
    vi.mocked(invoke).mockResolvedValueOnce(2).mockRejectedValueOnce('Save already exists');
    await expect(createNewCampaign({ seed: '42' })).rejects.toThrow(
      'Could not create campaign save: Save already exists'
    );
  });
});
