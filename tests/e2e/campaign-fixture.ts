import { expect, type Page } from '@playwright/test';

/** Test-only IPC double. Production browser code never gains an alternate save implementation. */
export async function installCampaignFixture(page: Page) {
  await page.addInitScript(() => {
    type RecordDto = {
      id: string;
      name: string;
      seed: string;
      gameTimeMinutes: number;
      schemaVersion: number;
      simulationVersion: string;
      status: 'active';
    };
    type AvailableSaveDto = {
      status: 'available';
      fileName: string;
      campaign: RecordDto;
    };
    const records = () =>
      JSON.parse(localStorage.getItem('e2e-campaigns') ?? '{}') as Record<string, RecordDto>;
    Object.defineProperty(globalThis, '__TAURI_INTERNALS__', {
      configurable: true,
      value: {
        invoke: async (command: string, args: Record<string, unknown> = {}) => {
          const stored = records();
          const file = String(args.fileName);
          if (command === 'read_battalion_vacancies' || command === 'assign_to_battalion') {
            const request = args.request as {
              fileName: string;
              campaignId: string;
              personId: string;
              battalionId?: string;
            };
            if (stored[request.fileName]?.id !== request.campaignId)
              throw new Error('Wrong campaign');
            const key = `e2e-assignment-${request.fileName}`;
            const eligible = request.personId === 'person-001' && !localStorage.getItem(key);
            if (command === 'read_battalion_vacancies')
              return eligible ? [{ id: 'formation-0', name: '1st Battalion', vacancies: 1 }] : [];
            if (!eligible || request.battalionId !== 'formation-0')
              throw new Error('No eligible vacancy');
            localStorage.setItem(key, 'assigned');
            return { battalionName: '1st Battalion', teamName: 'Team A' };
          }
          if (command === 'read_military') {
            const request = args.request as { fileName: string; campaignId: string };
            if (stored[request.fileName]?.id !== request.campaignId)
              throw new Error('Wrong campaign');
            const assigned = Boolean(localStorage.getItem(`e2e-assignment-${request.fileName}`));
            const names = ['1st Battalion', 'Alpha Company', '1st Platoon', '1st Squad', 'Team A'];
            return {
              countryName: 'Blue Republic',
              formations: names.map((name, i) => ({
                id: `formation-${i}`,
                parentId: i ? `formation-${i - 1}` : null,
                name,
                kind: ['battalion', 'company', 'platoon', 'squad', 'team'][i],
                leaderId: null,
                assigned: 1 + Number(assigned),
                slots: 9,
                vacancies: 8 - Number(assigned)
              })),
              people: [
                {
                  id: 'person-000',
                  name: 'Alex Morgan 00',
                  rank: 'private',
                  career: 'enlisted',
                  age: 21,
                  healthStatus: 'healthy',
                  leadership: 30,
                  formationId: 'formation-4',
                  role: 'rifleman'
                },
                {
                  id: 'person-001',
                  name: 'Alex Morgan 01',
                  rank: 'private',
                  career: 'enlisted',
                  age: 18,
                  healthStatus: 'healthy',
                  leadership: 4,
                  formationId: assigned ? 'formation-4' : null,
                  role: assigned ? 'rifleman' : null
                }
              ]
            };
          }
          if (command === 'search_personnel') {
            const request = args.request as {
              fileName: string;
              campaignId: string;
              filters: Array<{
                kind: string;
                field?: string;
                values?: string[];
                value?: string;
                min?: number | null;
                max?: number | null;
              }>;
              sort: string;
              descending: boolean;
              page: number;
            };
            const campaign = stored[request.fileName];
            if (!campaign || campaign.id !== request.campaignId) throw new Error('Wrong campaign');
            let people = Array.from({ length: 60 }, (_, i) => ({
              id: `person-${String(i).padStart(3, '0')}`,
              campaignId: campaign.id,
              citizenshipCountryId: 'home',
              name: `Alex Morgan ${String(i).padStart(2, '0')}`,
              birthDay: 5000,
              healthStatus: 'healthy',
              militaryService: {
                countryId: 'home',
                careerTrack: 'enlisted',
                rankId: 'private',
                trainingStage: 'qualified',
                joinedAt: 18400000,
                separationReason: null
              },
              woundSeverity: null,
              deathAt: null,
              experience: i * 10,
              createdAt: 18400000,
              updatedAt: 18408960,
              attributes: {
                marksmanship: i,
                fieldcraft: i,
                fitness: i,
                discipline: i,
                technical: i,
                leadership: i
              }
            }));
            for (const filter of request.filters)
              people = people.filter((p) => {
                if (filter.kind === 'nameContains')
                  return p.name.toLowerCase().includes(String(filter.value).toLowerCase());
                const field = String(filter.field).replace(/_([a-z])/g, (_, c: string) =>
                  c.toUpperCase()
                );
                const value =
                  (p as unknown as Record<string, unknown>)[field] ??
                  (p.militaryService as Record<string, unknown>)[field] ??
                  (
                    { status: 'available', serviceState: 'current', ...p.attributes } as Record<
                      string,
                      unknown
                    >
                  )[field];
                if (filter.kind === 'in') return filter.values?.includes(String(value));
                if (filter.kind === 'range')
                  return (
                    (filter.min === null ||
                      filter.min === undefined ||
                      Number(value) >= filter.min) &&
                    (filter.max === null || filter.max === undefined || Number(value) <= filter.max)
                  );
                return p.woundSeverity === null;
              });
            people.sort((a, b) => {
              const value = (p: typeof a) => {
                switch (request.sort) {
                  case 'leadership':
                    return p.attributes.leadership;
                  case 'id':
                    return p.id;
                  default:
                    return p.name;
                }
              };
              const av = value(a),
                bv = value(b);
              return (
                (Number(av > bv) - Number(av < bv)) * (request.descending ? -1 : 1) ||
                a.id.localeCompare(b.id)
              );
            });
            return {
              people: people.slice(request.page * 25, request.page * 25 + 25),
              hasMore: people.length > (request.page + 1) * 25,
              gameTimeMinutes: campaign.gameTimeMinutes,
              countryNames: { home: 'Home country' }
            };
          }
          if (command === 'campaign_schema_version') return 2;
          if (command === 'create_campaign_save') {
            if (stored[file]) throw new Error('Save already exists');
            stored[file] = args.campaign as RecordDto;
            localStorage.setItem('e2e-campaigns', JSON.stringify(stored));
            return stored[file];
          }
          if (command === 'commit_campaign_clock_tick') {
            await new Promise((resolve) => setTimeout(resolve, 20));
            if (
              !stored[file] ||
              stored[file].id !== args.campaignId ||
              stored[file].gameTimeMinutes !== args.expectedTime
            )
              throw new Error('Stale campaign');
            stored[file].gameTimeMinutes = Number(args.nextTime);
            localStorage.setItem('e2e-campaigns', JSON.stringify(stored));
            return stored[file];
          }
          if (command === 'list_campaign_saves')
            return Object.entries(stored).map(([fileName, campaign]): AvailableSaveDto => ({
              status: 'available',
              fileName,
              campaign
            }));
          if (command === 'load_campaign_save' || command === 'save_current_campaign') {
            if (!stored[file]) throw new Error('Save not found');
            if (command === 'save_current_campaign' && stored[file].id !== args.campaignId)
              throw new Error('Wrong campaign');
            return stored[file];
          }
          if (command === 'quit_application') {
            sessionStorage.setItem('e2e-quit', 'requested');
            return;
          }
          throw new Error(`Unexpected test IPC: ${command}`);
        }
      }
    });
  });
}

export async function enterCampaign(page: Page) {
  await page.getByRole('button', { name: 'New Campaign', exact: true }).click();
  await page.getByRole('button', { name: 'Create campaign', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible();
}
