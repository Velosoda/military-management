import { test as base, expect } from '@playwright/test';
import { installCampaignFixture } from './campaign-fixture';

export const test = base.extend<{ runtimeErrors: void; campaignFixture: void }>({
  campaignFixture: [
    async ({ page }, use) => {
      await installCampaignFixture(page);
      await use();
    },
    { auto: true }
  ],
  runtimeErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await use();
      expect(errors, 'Browser runtime/console errors').toEqual([]);
    },
    { auto: true }
  ]
});

export { expect };
