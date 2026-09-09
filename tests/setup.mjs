import { afterEach, vi } from 'vitest';

if (typeof document !== 'undefined') {
  await import('../apps/desktop/src/test/setup');
}

afterEach(() => {
  // Tests opt into a fixed clock when needed; never leak it into the next test.
  vi.useRealTimers();
});
