import { invoke } from '@tauri-apps/api/core';
import { createPerson, type Person } from '../../../../../packages/domain/src/index';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
export type PersonnelFilter =
  | { kind: 'in'; field: string; values: string[] }
  | { kind: 'range'; field: string; min: number | null; max: number | null }
  | { kind: 'nameContains'; value: string }
  | { kind: 'noActiveWound' };
export type RosterQuery = {
  filters: PersonnelFilter[];
  sort: string;
  descending: boolean;
  page: number;
};
export type PersonnelPageData = {
  people: Person[];
  hasMore: boolean;
  gameTimeMinutes: number;
  countryNames: Record<string, string>;
};
export type PersonnelService = (
  saved: SavedCampaign,
  query: RosterQuery
) => Promise<PersonnelPageData>;
export const searchPersonnel: PersonnelService = async (saved, query) => {
  const result = await invoke<PersonnelPageData>('search_personnel', {
    request: {
      fileName: saved.fileName,
      campaignId: saved.campaign.id,
      simulationVersion: saved.campaign.simulationVersion,
      ...query
    }
  });
  return { ...result, people: result.people.map(createPerson) };
};
export const defaultRosterQuery: RosterQuery = {
  filters: [],
  sort: 'name',
  descending: false,
  page: 0
};
export function rosterHash(query: RosterQuery, personId?: string) {
  return `#/personnel${personId ? `/${encodeURIComponent(personId)}` : ''}?q=${encodeURIComponent(JSON.stringify(query))}`;
}
export function readRosterRoute(hash: string): { query: RosterQuery; personId?: string } {
  const [path, raw] = hash.split('?');
  const personId = path.startsWith('#/personnel/')
    ? decodeURIComponent(path.slice('#/personnel/'.length))
    : undefined;
  const encoded = new URLSearchParams(raw).get('q');
  if (!encoded) return { query: defaultRosterQuery, personId };
  if (encoded.length > 16000) throw new Error('Personnel filters are too long.');
  const q = JSON.parse(encoded) as RosterQuery;
  if (
    !q ||
    !Array.isArray(q.filters) ||
    q.filters.length > 16 ||
    typeof q.sort !== 'string' ||
    typeof q.descending !== 'boolean' ||
    !Number.isInteger(q.page) ||
    q.page < 0 ||
    q.page > 40000
  )
    throw new Error('Invalid personnel filters.');
  for (const f of q.filters) {
    if (!f || typeof f !== 'object') throw new Error('Invalid personnel filter.');
    if (f.kind === 'nameContains' && typeof f.value === 'string') continue;
    if (f.kind === 'noActiveWound') continue;
    if (
      f.kind === 'in' &&
      typeof f.field === 'string' &&
      Array.isArray(f.values) &&
      f.values.every((v) => typeof v === 'string')
    )
      continue;
    if (
      f.kind === 'range' &&
      typeof f.field === 'string' &&
      [f.min, f.max].every((v) => v === null || Number.isSafeInteger(v))
    )
      continue;
    throw new Error('Invalid personnel filter.');
  }
  return { query: q, personId };
}
