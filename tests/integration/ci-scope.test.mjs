import { describe, expect, it } from 'vitest';
import { checkScope, requiresFullChecks } from '../../scripts/ci-scope.mjs';

describe('ENV-05-T01 CI change scope', () => {
  it('limits the fast path to documentation and README changes', () => {
    expect(requiresFullChecks(['README.md', 'docs/testing/a guide.md'])).toBe(false);
    for (const file of [
      'package.json',
      'pnpm-lock.yaml',
      '.github/workflows/ci.yml',
      'scripts/test.mjs',
      'packages/shared/src/rng.ts',
      'apps/desktop/src/App.tsx',
      'docs/example.ts',
      'image.png'
    ]) {
      expect(requiresFullChecks(['docs/README.md', file])).toBe(true);
    }
    expect(requiresFullChecks([])).toBe(true);
  });
  it('compares the complete PR against its base, not just the latest docs commit', () => {
    const calls = [];
    expect(
      checkScope(
        'pull_request',
        { pull_request: { base: { sha: 'base' } } },
        'merge',
        (base, head) => {
          calls.push([base, head]);
          return 'docs/README.md\0packages/shared/src/rng.ts\0';
        }
      )
    ).toBe(true);
    expect(calls).toEqual([['base', 'merge']]);
  });
  it('uses push history and falls back to full checks for manual, empty or unavailable history', () => {
    expect(checkScope('push', { before: 'previous' }, 'head', () => 'README.md\0')).toBe(false);
    expect(checkScope('workflow_dispatch', {}, 'head', () => 'README.md\0')).toBe(true);
    expect(checkScope('push', { before: '000000' }, 'head', () => 'README.md\0')).toBe(true);
    expect(checkScope('push', { before: 'previous' }, 'head', () => '')).toBe(true);
    expect(
      checkScope('push', { before: 'previous' }, 'head', () => {
        throw new Error('missing commit');
      })
    ).toBe(true);
  });
});
