import { test, expect } from '@playwright/test';
import { installCampaignFixture, enterCampaign } from './campaign-fixture';
test('personnel filters and page survive opening a record and going back', async ({ page }) => {
  await installCampaignFixture(page);
  await page.goto('/');
  await enterCampaign(page);
  // Retained personnel deep links still preserve advanced filters.
  await page.evaluate(() => {
    (globalThis as unknown as { location: { hash: string } }).location.hash = '#/personnel';
  });
  await page.getByLabel('Name contains').fill('Alex');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await page.getByRole('button', { name: 'Leadership', exact: true }).click();
  await page.getByRole('button', { name: 'Leadership', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Leadership', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Next page' }).click();
  await page.getByRole('link', { name: 'Alex Morgan 34', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Health Report' })).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to personnel' }).click();
  await expect(page.getByLabel('Name contains')).toHaveValue('Alex');
  await expect(page.getByRole('columnheader', { name: 'Leadership' })).toHaveAttribute(
    'aria-sort',
    'descending'
  );
  await expect(page.getByText('Page 2', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Alex Morgan 34', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Alex Morgan 34', exact: true }).click();
  await page.goBack();
  await expect(page.getByText('Page 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add filter' }).click();
  await page.getByRole('combobox', { name: 'Field', exact: true }).selectOption('status');
  await page.getByRole('checkbox', { name: 'available', exact: true }).check();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText('Page 1', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Alex Morgan 59', exact: true }).click();
  await page.getByRole('link', { name: 'Back to personnel' }).click();
  await expect(page.getByRole('checkbox', { name: 'available', exact: true })).toBeChecked();
});
