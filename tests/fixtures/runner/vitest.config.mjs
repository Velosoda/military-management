import base from '../../../vitest.config.mjs';

// Replace include rather than merging arrays and recursively running the self-test.
export default {
  ...base,
  test: {
    ...base.test,
    include: ['tests/fixtures/runner/failure.fixture.mjs'],
    coverage: { enabled: false }
  }
};
