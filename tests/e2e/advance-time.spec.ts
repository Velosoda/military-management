import { test, expect } from '@playwright/test';
import { enterCampaign, installCampaignFixture } from './campaign-fixture';

test('advance screen shows progress and stops before returning Home', async ({ page }) => {
  await installCampaignFixture(page);
  await page.goto('/');
  await enterCampaign(page);
  await page.getByRole('button', { name: 'Advance Time', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Advance Time' })).toBeVisible();
  await expect
    .poll(async () => Number(await page.getByRole('progressbar').getAttribute('value')))
    .toBeGreaterThan(0);
  const shown = Number(await page.getByRole('progressbar').getAttribute('value'));
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const persisted = await page.evaluate(() => {
    const values = Object.values(JSON.parse(localStorage.getItem('e2e-campaigns')!)) as {
      gameTimeMinutes: number;
    }[];
    return values[0].gameTimeMinutes;
  });
  expect(persisted).toBeGreaterThanOrEqual(Date.UTC(2005, 0, 1) / 60000 + shown * 15);
  await page.getByRole('button', { name: 'Quit to title screen' }).click();
  await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
  await page.getByRole('button', { name: 'Load New Campaign', exact: true }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Current campaign' })).toBeVisible();
});
