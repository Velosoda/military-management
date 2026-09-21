import { test, expect } from './fixtures';
import { enterCampaign } from './campaign-fixture';

test('core navigation, global inbox and browser history', async ({ page }) => {
  await page.goto('/');
  await enterCampaign(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Home', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Advance Time' })).toBeEnabled();
  const navigation = page.getByRole('navigation', { name: 'Core game screens' });
  for (const name of [
    'Strategic Map',
    'Operations',
    'Military Organization',
    'Logistics / Procurement',
    'History'
  ]) {
    const link = navigation.getByRole('link', { name, exact: true });
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeFocused();
  }
  await expect(navigation.getByRole('link', { name: 'Personnel', exact: true })).toHaveCount(0);
  const controls = page.getByRole('navigation', { name: 'Global controls' });
  await controls.getByRole('link', { name: 'Inbox', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox', exact: true })).toBeVisible();
  await expect(page.getByText('No reports from this advance.')).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Military Management', exact: true })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Load Campaign', exact: true }).click();
  await page.getByRole('button', { name: 'Load New Campaign', exact: true }).click();
  await controls.getByRole('link', { name: 'Inbox', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox', exact: true })).toBeVisible();
  await controls.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox', exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
});

test('ENV-04-T04 unknown routes recover through a keyboard-operated Home link', async ({
  page
}) => {
  await page.goto('/');
  await enterCampaign(page);
  await page.evaluate("location.hash = '#/missing-screen'");
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  const home = page.getByRole('link', { name: 'Return Home' });
  await home.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Home', exact: true })).toBeFocused();
  const help = page.getByRole('link', { name: 'Help', exact: true });
  await help.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Help', exact: true })).toBeFocused();
});

test('ENV-04-T04 production excludes development previews and Simulation Lab', async ({ page }) => {
  await page.goto('/?preview=navigation');
  await expect(
    page.getByRole('heading', { name: 'Military Management', exact: true })
  ).toBeVisible();
  await enterCampaign(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Home', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Simulation Lab/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Inbox', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Open report/ })).toHaveCount(0);
  await page.evaluate("location.hash = '#/simulation-lab'");
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
});
