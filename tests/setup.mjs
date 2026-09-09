import { afterEach, vi } from 'vitest';

afterEach(() => {
  // Tests opt into a fixed clock when needed; never leak it into the next test.
  vi.useRealTimers();
});
