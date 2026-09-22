import { expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createCampaign } from '../../../../../packages/domain/src';
import { assignmentService } from './assignment-service';
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

it('sends only the selected save and person/battalion identities and validates the replies', async () => {
  const saved = {
    fileName: 'campaign.sqlite',
    campaign: createCampaign({
      id: 'c',
      name: 'Test',
      seed: 1n,
      schemaVersion: 11,
      simulationVersion: 'simulation-v1'
    })
  };
  const request = {
    fileName: 'campaign.sqlite',
    campaignId: 'c',
    simulationVersion: 'simulation-v1',
    personId: 'p'
  };
  vi.mocked(invoke).mockResolvedValue([{ id: 'b', name: 'Battalion', vacancies: 1 }]);
  expect(await assignmentService.choices(saved, 'p')).toHaveLength(1);
  expect(invoke).toHaveBeenLastCalledWith('read_battalion_vacancies', { request });
  vi.mocked(invoke).mockResolvedValue({ battalionName: 'Battalion', teamName: 'Team A' });
  expect(await assignmentService.assign(saved, 'p', 'b')).toEqual({
    battalionName: 'Battalion',
    teamName: 'Team A'
  });
  expect(invoke).toHaveBeenLastCalledWith('assign_to_battalion', {
    request: { ...request, battalionId: 'b' }
  });
  vi.mocked(invoke).mockResolvedValue([{ id: 'b', name: 'Battalion', vacancies: 0 }]);
  await expect(assignmentService.choices(saved, 'p')).rejects.toThrow();
});
