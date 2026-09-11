import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: 2,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }]],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:4176',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    timezoneId: 'UTC',
    locale: 'en-US'
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: '**/simulation-lab.spec.ts',
      use: { ...devices['Desktop Chrome'] }
    },
    {
      name: 'chromium-development',
      // Cold Vite dependency optimization runs during the first browser navigation.
      timeout: 90000,
      testMatch: '**/simulation-lab.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:4177' }
    }
  ],
  webServer: [
    {
      command:
        'corepack pnpm build:ui && corepack pnpm --dir apps/desktop exec vite preview --host 127.0.0.1 --port 4176 --strictPort',
      url: 'http://127.0.0.1:4176',
      reuseExistingServer: false,
      timeout: 180000
    },
    {
      command:
        'corepack pnpm --dir apps/desktop exec vite --host 127.0.0.1 --port 4177 --strictPort',
      url: 'http://127.0.0.1:4177',
      reuseExistingServer: false,
      timeout: 180000
    }
  ]
});
