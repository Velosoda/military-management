import { invoke } from '@tauri-apps/api/core';
import { z } from 'zod';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import type { PersonnelRowSummary } from '../personnel/personnel-columns';
export type FormationRow = {
  id: string;
  parentId: string | null;
  name: string;
  kind: string;
  leaderId: string | null;
  assigned: number;
  slots: number | null;
  vacancies: number | null;
};
export type PersonRow = Omit<PersonnelRowSummary, 'status'> & {
  healthStatus: 'healthy' | 'wounded' | 'recovering' | 'unknown';
  id: string;
  name: string;
  rank: string;
  formationId: string | null;
  role: string | null;
};
export type Organization = {
  countryName: string | null;
  formations: FormationRow[];
  people: PersonRow[];
};
export type MilitaryService = (saved: SavedCampaign) => Promise<Organization>;
export class MilitaryResponseError extends Error {}

const personRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  rank: z.string(),
  career: z.enum(['enlisted', 'officer']),
  age: z.number().int().nonnegative(),
  healthStatus: z.enum(['healthy', 'wounded', 'recovering', 'unknown']),
  leadership: z.number().int().min(0).max(100),
  formationId: z.string().nullable(),
  role: z.string().nullable()
});
const organizationSchema = z.object({
  countryName: z.string().min(1).nullable(),
  people: z.array(personRowSchema),
  formations: z.array(
    z.object({
      id: z.string(),
      parentId: z.string().nullable(),
      name: z.string(),
      kind: z.string(),
      leaderId: z.string().nullable(),
      assigned: z.number().int().nonnegative(),
      slots: z.number().int().nonnegative().nullable(),
      vacancies: z.number().int().nonnegative().nullable()
    })
  )
});

export const readMilitary: MilitaryService = async (saved) => {
  const response = await invoke('read_military', {
    request: {
      fileName: saved.fileName,
      campaignId: saved.campaign.id,
      simulationVersion: saved.campaign.simulationVersion
    }
  });
  const result = organizationSchema.safeParse(response);
  if (!result.success)
    throw new MilitaryResponseError(
      'Military data is incomplete. Restart the desktop app to load the current backend, then retry.'
    );
  return result.data;
};

/** A derived search projection; never changes the authoritative roster or its totals. */
export function searchOrganization(data: Organization, search: string) {
  const query = search.trim().toLocaleLowerCase();
  const matches = (text: string) => text.toLocaleLowerCase().includes(query);
  const formations = new Map(data.formations.map((f) => [f.id, f]));
  const visible = new Set<string>();
  const people = data.people.filter((p) => matches(`${p.name} ${p.rank} ${p.role ?? ''}`));
  function reveal(id: string | null) {
    while (id && !visible.has(id)) {
      visible.add(id);
      id = formations.get(id)?.parentId ?? null;
    }
  }
  for (const f of data.formations) if (matches(f.name)) reveal(f.id);
  for (const p of people) reveal(p.formationId);
  return { visible, people };
}

/** Include direct assignments and every descendant, independent of search/expansion. */
export function formationPersonnel(data: Organization, formationId: string): PersonRow[] {
  const children = new Map<string, string[]>();
  for (const formation of data.formations) {
    if (formation.parentId === null) continue;
    const siblings = children.get(formation.parentId) ?? [];
    siblings.push(formation.id);
    children.set(formation.parentId, siblings);
  }
  const included = new Set<string>();
  const pending = [formationId];
  while (pending.length) {
    const id = pending.pop()!;
    if (included.has(id)) continue;
    included.add(id);
    pending.push(...(children.get(id) ?? []));
  }
  return data.people.filter(
    (person) => person.formationId !== null && included.has(person.formationId)
  );
}
