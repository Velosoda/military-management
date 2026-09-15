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
    const records = () =>
      JSON.parse(localStorage.getItem('e2e-campaigns') ?? '{}') as Record<string, RecordDto>;
    Object.defineProperty(globalThis, '__TAURI_INTERNALS__', {
      configurable: true,
      value: {
        invoke: async (command: string, args: Record<string, unknown> = {}) => {
          const stored = records();
          const file = String(args.fileName);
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
            return Object.entries(stored).map(([fileName, campaign]) => ({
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
