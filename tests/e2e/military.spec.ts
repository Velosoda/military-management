import { installOrganizationFixture } from './organization-fixture';
import { test, expect } from '@playwright/test';
import { installCampaignFixture, enterCampaign } from './campaign-fixture';

test('organization drills down to a person and restores browsing state on return', async ({
  page
}) => {
  await installCampaignFixture(page);
  await page.goto('/');
  await enterCampaign(page);
  await page.getByRole('link', { name: 'Military Organization', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Personnel', exact: true })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/military-overview.png', fullPage: true });
  for (const name of ['1st Battalion', 'Alpha Company', '1st Platoon', '1st Squad', 'Team A']) {
    await page.getByRole('button', { name: `Open ${name}`, exact: true }).click();
  }
  const person = page.getByRole('link', { name: 'View details for Alex Morgan 00', exact: true });
  const soldierRow = page.getByRole('row', { name: /Alex Morgan 00/ });
  await expect(soldierRow).toContainText('enlisted');
  await soldierRow.getByRole('cell', { name: 'private', exact: true }).click();
  await expect(soldierRow.getByRole('checkbox')).toBeChecked();
  await expect(page).toHaveURL(/#\/military$/);
  await person.click();
  await expect(page.getByRole('heading', { name: 'Health Report' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Military Organization' }).click();
  await expect(person).toBeVisible();
  await expect(person).toBeFocused();
  await expect(soldierRow.getByRole('checkbox')).toBeChecked();
  await page.getByRole('searchbox').fill('Morgan 00');
  await expect(person).toBeVisible();
  await person.click();
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('Morgan 00');
  await expect(person).toBeVisible();
  await page.getByRole('searchbox').fill('01');
  await page.getByRole('button', { name: 'Locate Alex Morgan 01', exact: true }).click();
  await expect(
    page.getByRole('link', { name: 'View details for Alex Morgan 01', exact: true })
  ).toBeVisible();
  await expect(person).toHaveCount(0);
  await page.getByRole('link', { name: 'History', exact: true }).click();
  await page.getByRole('link', { name: 'Former personnel', exact: true }).click();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
});

test('an unassigned soldier can fill a battalion vacancy and remains assigned after loading again', async ({
  page
}) => {
  await installCampaignFixture(page);
  await page.goto('/');
  await enterCampaign(page);
  await page.getByRole('link', { name: 'Military Organization', exact: true }).click();
  await page.getByRole('searchbox').fill('Morgan 01');
  await page.getByRole('button', { name: 'Locate Alex Morgan 01', exact: true }).click();
  await page.getByRole('button', { name: 'Add Alex Morgan 01', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add Alex Morgan 01 to a battalion' });
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Add Alex Morgan 01', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Add Alex Morgan 01', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Submit' })).toBeDisabled();
  await dialog.getByRole('combobox', { name: 'Battalion' }).selectOption('formation-0');
  await dialog.getByRole('button', { name: 'Submit' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Alex Morgan 01 assigned to Team A in 1st Battalion.')).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveValue('Morgan 01');
  await page.getByRole('button', { name: 'Locate Alex Morgan 01', exact: true }).click();
  await expect(
    page
      .getByRole('table', { name: 'Team A personnel' })
      .getByRole('link', { name: 'View details for Alex Morgan 01', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add Alex Morgan 01', exact: true })
  ).toBeDisabled();
  await page.reload();
  await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
  await page.getByRole('button', { name: 'Load New Campaign', exact: true }).click();
  await page.getByRole('link', { name: 'Military Organization', exact: true }).click();
  await page.getByRole('searchbox').fill('Morgan 01');
  await page.getByRole('button', { name: 'Locate Alex Morgan 01', exact: true }).click();
  await expect(
    page
      .getByRole('table', { name: 'Team A personnel' })
      .getByRole('link', { name: 'View details for Alex Morgan 01', exact: true })
  ).toBeVisible();
});

test('formation detail stays usable on narrow screens', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await installCampaignFixture(page);
  await page.goto('/');
  await enterCampaign(page);
  await page.getByRole('link', { name: 'Military Organization', exact: true }).click();
  await page.getByRole('searchbox').fill('Morgan 00');
  await page.getByRole('button', { name: 'Locate Alex Morgan 00', exact: true }).click();
  const person = page.getByRole('link', { name: 'View details for Alex Morgan 00', exact: true });
  await expect(person).toBeFocused();
  await expect(page.getByRole('row', { name: /Alex Morgan 00/ })).toHaveAttribute(
    'aria-current',
    'true'
  );
  expect((await page.locator('body').boundingBox())?.width).toBeLessThanOrEqual(700);
  await page.screenshot({ path: testInfo.outputPath('military-narrow.png'), fullPage: true });
});

test('creates an empty battalion and transfers eligible selections while leaving the rest', async ({
  page
}) => {
  await installOrganizationFixture(page);
  await page.goto('/');
  await enterCampaign(page);
  await page.getByRole('link', { name: 'Military Organization', exact: true }).click();
  await page.getByRole('button', { name: 'Create Battalion', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Open Infantry Battalion 2', exact: true })
  ).toBeVisible();
  await page.getByRole('checkbox', { name: 'Select Alex Morgan 00', exact: true }).check();
  await page.getByRole('checkbox', { name: 'Select Alex Morgan 01', exact: true }).check();
  await page.getByRole('button', { name: 'Transfer selected (2)', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Transfer selected personnel' });
  await dialog
    .getByRole('combobox', { name: 'Destination battalion' })
    .selectOption('new-battalion');
  await dialog.getByRole('button', { name: 'Preview transfers' }).click();
  await expect(dialog.getByText('1 will transfer; 1 will remain.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirm transfers' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/1 transferred; 1 remained/)).toBeVisible();
  await expect(
    page.getByRole('checkbox', { name: 'Select Alex Morgan 01', exact: true })
  ).toBeChecked();
  await page.getByRole('button', { name: 'Open Infantry Battalion 2', exact: true }).click();
  await expect(
    page.getByRole('link', { name: 'View details for Alex Morgan 00', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'View details for Alex Morgan 01', exact: true })
  ).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
  await page.getByRole('button', { name: 'Load New Campaign', exact: true }).click();
  await page.getByRole('link', { name: 'Military Organization', exact: true }).click();
  await page.getByRole('button', { name: 'Open Infantry Battalion 2', exact: true }).click();
  await expect(
    page.getByRole('link', { name: 'View details for Alex Morgan 00', exact: true })
  ).toBeVisible();
});
