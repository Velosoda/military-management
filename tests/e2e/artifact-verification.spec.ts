import { test, expect } from './fixtures';

// Temporary hosted verification for ENV-05-T03; remove before marking the PR ready.
test('ENV-05-T03 intentional artifact verification failure', async ({ page }) => {
  await page.goto('/');
  const heading = page.getByRole('heading', { level: 1, name: 'Home', exact: true });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveText('ENV-05-T03 intentional failure', { timeout: 1000 });
});
