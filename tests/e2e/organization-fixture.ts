import type { Page } from '@playwright/test';
import { installCampaignFixture } from './campaign-fixture';

/** Focused IPC fixture: one new battalion with one vacancy to exercise partial transfers. */
export async function installOrganizationFixture(page: Page) {
  await installCampaignFixture(page);
  await page.addInitScript(() => {
    const runtime = (
      globalThis as unknown as {
        __TAURI_INTERNALS__: {
          invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown>;
        };
      }
    ).__TAURI_INTERNALS__;
    const original = runtime.invoke;
    runtime.invoke = async (command, args = {}) => {
      const request = args.request as {
        personIds?: string[];
        selections?: { personId: string; expectedBilletId: string | null }[];
        battalionId?: string;
        fileName: string;
      };
      const key = `e2e-organization-${request?.fileName}`;
      const state = () =>
        JSON.parse(localStorage.getItem(key) ?? '{"created":false,"person":null}') as {
          created: boolean;
          person: string | null;
        };
      if (command === 'create_battalion') {
        localStorage.setItem(key, JSON.stringify({ ...state(), created: true }));
        return { id: 'new-battalion', name: 'Infantry Battalion 2' };
      }
      if (command === 'preview_personnel_transfer' || command === 'transfer_personnel') {
        const current = state();
        if (!current.created || request.battalionId !== 'new-battalion')
          throw new Error('Invalid destination');
        let occupied = Boolean(current.person);
        const ids = request.personIds?.length
          ? request.personIds
          : (request.selections ?? []).map((s) => s.personId);
        const result = [...ids].sort().map((id) => {
          const available = !occupied;
          occupied = true;
          return {
            personId: id,
            name: id === 'person-000' ? 'Alex Morgan 00' : 'Alex Morgan 01',
            expectedBilletId: id === 'person-000' ? 'old-billet' : null,
            destinationBilletId: available ? 'new-billet' : null,
            reason: available ? null : 'No compatible vacancy'
          };
        });
        if (command === 'transfer_personnel')
          localStorage.setItem(
            key,
            JSON.stringify({
              ...current,
              person: result.find((r) => r.destinationBilletId)?.personId ?? current.person
            })
          );
        return result;
      }
      const response = await original(command, args);
      if (command !== 'read_military' || !state().created) return response;
      const current = state();
      const data = response as {
        countryName: string;
        formations: Record<string, unknown>[];
        people: { id: string; formationId: string | null; role: string | null }[];
      };
      const assigned = Number(Boolean(current.person));
      return {
        ...data,
        formations: [
          ...data.formations.map((f) => ({
            ...f,
            assigned: Number(f.assigned) - assigned,
            vacancies: Number(f.vacancies) + assigned
          })),
          {
            id: 'new-battalion',
            name: 'Infantry Battalion 2',
            kind: 'battalion',
            parentId: null,
            leaderId: null,
            assigned,
            slots: 1,
            vacancies: 1 - assigned
          },
          {
            id: 'new-team',
            name: 'New Team',
            kind: 'team',
            parentId: 'new-battalion',
            leaderId: null,
            assigned,
            slots: 1,
            vacancies: 1 - assigned
          }
        ],
        people: data.people.map((p) =>
          p.id === current.person ? { ...p, formationId: 'new-team', role: 'rifleman' } : p
        )
      };
    };
  });
}
