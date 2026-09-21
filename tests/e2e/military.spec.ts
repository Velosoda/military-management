import { test, expect } from '@playwright/test';
import { installCampaignFixture, enterCampaign } from './campaign-fixture';

test('organization expands to a person and restores browsing state on return', async ({ page }) => {
  await installCampaignFixture(page);
  await page.goto('/');
  await enterCampaign(page);
  await page.getByRole('link', { name: 'Military Organization', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Personnel', exact: true })).toHaveCount(0);
  for (const name of ['1st Battalion', 'Alpha Company', '1st Platoon', '1st Squad', 'Team A']) {
    await page.getByRole('button', { name: new RegExp(name) }).click();
  }
  const person = page.getByRole('link', { name: 'Alex Morgan 00', exact: true });
  const soldierRow = page.getByRole('row', { name: /Alex Morgan 00/ });
  await expect(soldierRow).toContainText('enlisted');
  await soldierRow.getByRole('cell', { name: 'private', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Health Report' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Military Organization' }).click();
  await expect(person).toBeVisible();
  await expect(person).toBeFocused();
  await page.getByRole('searchbox').fill('Morgan 00');
  await expect(person).toBeVisible();
  await person.click();
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('Morgan 00');
  await expect(person).toBeVisible();
  await page.getByRole('searchbox').fill('01');
  await expect(page.getByRole('link', { name: 'Alex Morgan 01', exact: true })).toBeVisible();
  await expect(person).toHaveCount(0);
  await page.getByRole('link', { name: 'History', exact: true }).click();
  await page.getByRole('link', { name: 'Former personnel', exact: true }).click();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
});
