import { test, expect } from './fixtures';

test('ENV-06-T04 EmptyWorld loads and resets with passing invariants', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Simulation Lab', exact: true }).click();
  await page.getByLabel('Scenario', { exact: true }).selectOption('empty-world');
  await page.getByLabel('Seed override').fill('18446744073709551615');
  await page.getByRole('button', { name: 'Load scenario' }).click();
  await expect(page.getByText('Loaded scenario: EmptyWorld')).toBeVisible();
  await expect(page.getByText('Effective seed: 18446744073709551615')).toBeVisible();
  const summary = page.getByText(/^Campaign: EmptyWorld;/);
  await expect(summary).toContainText('people: 0; formations: 0; inventory: 0;');
  const initial = await summary.textContent();
  await expect(page.getByRole('button', { name: 'Advance 1 day', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Advance N days' })).toBeDisabled();
  await page.getByRole('button', { name: 'Check invariants' }).click();
  await expect(page.getByText('Invariants: Passed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset scenario' }).click();
  await expect(summary).toHaveText(initial!);
  await expect(page.getByText('Completed steps: 0')).toBeVisible();
});

test('ENV-06-T03 lab loads, advances, resets and replays with an explicit seed', async ({
  page
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Simulation Lab', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Advance 1 day', exact: true })).toBeDisabled();
  await page.getByLabel('Seed override').fill('99');
  await page.getByRole('button', { name: 'Load scenario' }).click();
  await expect(page.getByText('Effective seed: 99')).toBeVisible();
  const summary = page.getByText(/^Diagnostic days:/);
  const initial = await summary.textContent();
  await page.getByRole('button', { name: 'Advance 1 day', exact: true }).click();
  await page.getByLabel('Days to advance').fill('3');
  await page.getByRole('button', { name: 'Advance N days' }).click();
  await expect(summary).toContainText('Diagnostic days: 4;');
  const advanced = await summary.textContent();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await page.getByRole('link', { name: 'Simulation Lab' }).click();
  await expect(summary).toHaveText(advanced!);
  await page.getByRole('button', { name: 'Reset scenario' }).click();
  await expect(summary).toHaveText(initial!);
  await page.getByLabel('Days to advance').fill('4');
  await page.getByRole('button', { name: 'Advance N days' }).click();
  await expect(summary).toHaveText(advanced!);
  await page.getByRole('button', { name: 'Check invariants' }).click();
  await expect(page.getByText('Invariants: Passed', { exact: true })).toBeVisible();
  await page.getByLabel('Seed override').fill('-1');
  await page.getByRole('button', { name: 'Load scenario' }).click();
  await expect(page.getByRole('alert')).toContainText('unsigned 64-bit');
  await expect(page.getByText('Effective seed: 99')).toBeVisible();
});
