import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

// Set before workers start; tests must not inherit a workstation's timezone.
process.env.TZ = 'UTC';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./apps/desktop/src', import.meta.url)) } },
  test: {
    environment: 'node',
    include: [
      'apps/desktop/src/**/*.{test,spec}.{ts,tsx,js,mjs}',
      'packages/*/{src,tests}/**/*.{test,spec}.{ts,tsx,js,mjs}',
      'tests/{integration,simulation,regression}/**/*.{test,spec}.{ts,tsx,js,mjs}'
    ],
    setupFiles: [fileURLToPath(new URL('./tests/setup.mjs', import.meta.url))],
    clearMocks: true,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      enabled: true,
      provider: 'v8',
      all: true,
      include: ['apps/desktop/src/**/*.{ts,tsx}', 'packages/*/src/**/*.ts', 'scripts/*.mjs'],
      exclude: ['**/*.{test,spec}.*', '**/*.d.ts', '**/__tests__/**', '**/src/test/**'],
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      reportOnFailure: true
    }
  }
});
