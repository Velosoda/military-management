import { describe, expect, it, vi } from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { createCampaign, generateRecruit } from '../../../../../packages/domain/src/index';
import {
  defaultRosterQuery,
  readRosterRoute,
  rosterHash,
  searchPersonnel
} from './personnel-service';
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));
describe('Personnel bridge and routes', () => {
  it('sends the selected campaign and validates returned person data', async () => {
    const campaign = createCampaign({
      id: 'c',
      name: 'Test',
      seed: 1n,
      schemaVersion: 5,
      simulationVersion: 'simulation-v1'
    });
    const person = generateRecruit(
      {
        id: 'p',
        campaignId: 'c',
        countryId: 'country',
        citizenshipCountryId: 'country',
        name: 'Alex',
        birthDay: 5000,
        joinedAt: 18400000,
        careerTrack: 'officer',
        rankId: 'recruit'
      },
      1n
    );
    vi.mocked(invoke).mockResolvedValue({
      people: [person],
      hasMore: false,
      gameTimeMinutes: campaign.gameTimeMinutes,
      countryNames: {}
    });
    expect(
      (await searchPersonnel({ fileName: 'campaign-test.sqlite', campaign }, defaultRosterQuery))
        .people[0]
    ).toEqual(person);
    expect(invoke).toHaveBeenCalledWith('search_personnel', {
      request: {
        ...defaultRosterQuery,
        fileName: 'campaign-test.sqlite',
        campaignId: 'c',
        simulationVersion: 'simulation-v1'
      }
    });
    vi.mocked(invoke).mockResolvedValue({
      people: [{ ...person, attributes: { ...person.attributes, leadership: 101 } }]
    });
    await expect(
      searchPersonnel({ fileName: 'campaign-test.sqlite', campaign }, defaultRosterQuery)
    ).rejects.toThrow();
  });
  it('round-trips filters and encoded person IDs and rejects malformed inputs', () => {
    const query = {
      ...defaultRosterQuery,
      page: 2,
      filters: [{ kind: 'nameContains' as const, value: 'Alex & Smith' }]
    };
    expect(readRosterRoute(rosterHash(query, 'person/a?b'))).toEqual({
      query,
      personId: 'person/a?b'
    });
    expect(readRosterRoute('#/personnel').query).toEqual(defaultRosterQuery);
    for (const value of [
      'null',
      '{}',
      JSON.stringify({ ...query, page: -1 }),
      JSON.stringify({ ...query, filters: [{ kind: 'unknown' }] })
    ])
      expect(() => readRosterRoute(`#/personnel?q=${encodeURIComponent(value)}`)).toThrow();
  });
});
