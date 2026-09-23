import { expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createCampaign } from '../../../../../packages/domain/src';
import { organizationService } from './organization-service';
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
it('submits only preview-approved people with their source assignment guards', async () => {
  const saved = {
    fileName: 'campaign.sqlite',
    campaign: createCampaign({
      id: 'c',
      name: 'Test',
      seed: 1n,
      schemaVersion: 12,
      simulationVersion: 'simulation-v1'
    })
  };
  const ready = {
    personId: 'a',
    name: 'Able',
    expectedBilletId: 'old',
    destinationBilletId: 'proposed',
    reason: null
  };
  const skipped = {
    personId: 'b',
    name: 'Baker',
    expectedBilletId: null,
    destinationBilletId: null,
    reason: 'Unavailable'
  };
  vi.mocked(invoke).mockResolvedValue([ready]);
  expect(await organizationService.transfer(saved, 'battalion', [ready, skipped])).toEqual([ready]);
  expect(invoke).toHaveBeenCalledWith('transfer_personnel', {
    request: {
      fileName: 'campaign.sqlite',
      campaignId: 'c',
      simulationVersion: 'simulation-v1',
      battalionId: 'battalion',
      personIds: [],
      selections: [{ personId: 'a', expectedBilletId: 'old' }]
    }
  });
  vi.mocked(invoke).mockResolvedValue([{ personId: 'a' }]);
  await expect(organizationService.preview(saved, 'battalion', ['a'])).rejects.toThrow();
});
