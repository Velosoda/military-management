import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/desktop',
  testMatch: '*.spec.ts',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 120000,
  outputDir: 'test-results/desktop',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/desktop', open: 'never' }]]
});
