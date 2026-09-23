import { expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createCampaign } from '../../../../../packages/domain/src';
import { readMilitary } from './military-service';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

it('validates table data and rejects responses from an older backend instead of showing blank cells', async () => {
  const saved = {
    fileName: 'campaign.sqlite',
    campaign: createCampaign({
      id: 'c',
      name: 'Test',
      seed: 1n,
      schemaVersion: 10,
      simulationVersion: 'simulation-v1'
    })
  };
  const person = {
    id: 'p',
    name: 'Alex',
    rank: 'private',
    career: 'enlisted',
    age: 24,
    healthStatus: 'healthy',
    leadership: 0,
    formationId: null,
    role: null
  };
  vi.mocked(invoke).mockResolvedValue({
    countryName: 'Blue Republic',
    formations: [],
    people: [person]
  });
  expect((await readMilitary(saved)).people).toEqual([person]);
  for (const field of ['career', 'age', 'healthStatus', 'leadership'] as const) {
    vi.mocked(invoke).mockResolvedValue({
      countryName: 'Blue Republic',
      formations: [],
      people: [{ ...person, [field]: undefined }]
    });
    await expect(readMilitary(saved)).rejects.toThrow('Restart the desktop app');
  }
});
