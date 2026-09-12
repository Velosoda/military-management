import { test, expect } from './fixtures';

test('WORLD-01-T04 startup, explicit seed, save, restart and load through the browser IPC contract', async ({
  page
}) => {
  await page.goto('/#/home');
  await expect(
    page.getByRole('heading', { name: 'Military Management', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'New Campaign', exact: true }).click();
  await page.getByLabel('Campaign name (optional)').fill('Browser campaign');
  await page.getByLabel('Seed (optional)').fill('18446744073709551615');
  await page.getByRole('button', { name: 'Create campaign', exact: true }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Current campaign' });
  await expect(summary).toContainText('Browser campaign');
  await expect(summary).toContainText('Seed: 18446744073709551615');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Campaign saved.');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Military Management', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
  await page.getByRole('button', { name: 'Load Browser campaign', exact: true }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(summary).toContainText('Seed: 18446744073709551615');
  await page.getByRole('button', { name: 'Quit to title screen', exact: true }).click();
  await page.getByRole('button', { name: 'Quit', exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('e2e-quit')))
    .toBe('requested');
});
