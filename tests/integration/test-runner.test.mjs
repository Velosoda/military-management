import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';
import { resolveRoute } from '@/app/routes';
import { rootDir } from '../../scripts/environment.mjs';

describe('ENV-04-T01 runner contracts', () => {
  it('resolves the application alias and uses UTC regardless of workstation timezone', () => {
    expect(resolveRoute('#/home')?.id).toBe('home');
    expect(new Date('2026-01-01T00:00:00Z').getTimezoneOffset()).toBe(0);
    expect(new Date('2026-07-01T00:00:00Z').getTimezoneOffset()).toBe(0);
  });

  it('returns a failing process exit code for a real assertion failure', () => {
    const result = spawnSync(
      process.execPath,
      [
        path.join(rootDir, 'node_modules/vitest/vitest.mjs'),
        'run',
        '--config',
        'tests/fixtures/runner/vitest.config.mjs'
      ],
      { cwd: rootDir, encoding: 'utf8', timeout: 90000, windowsHide: true }
    );
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain(
      'ENV-04-T01 intentional failure proves exit status'
    );
    expect(result.stdout + result.stderr).toContain('AssertionError');
  }, 100000);
});

describe.sequential('ENV-04-T01 test isolation', () => {
  const subject = { value: () => 'original' };
  const originalEnvironment = process.env.MM_RUNNER_ISOLATION;

  it('allows a test to control time, environment, globals and spies', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2000-01-01T00:00:00Z'));
    vi.stubEnv('MM_RUNNER_ISOLATION', 'changed');
    vi.stubGlobal('mmRunnerIsolation', 'changed');
    vi.spyOn(subject, 'value').mockReturnValue('changed');
    expect(Date.now()).toBe(946684800000);
    expect(subject.value()).toBe('changed');
  });

  it('restores those changes before the next test', () => {
    expect(vi.isFakeTimers()).toBe(false);
    expect(process.env.MM_RUNNER_ISOLATION).toBe(originalEnvironment);
    expect(globalThis).not.toHaveProperty('mmRunnerIsolation');
    expect(subject.value()).toBe('original');
  });
});
