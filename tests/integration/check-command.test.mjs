import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { rootDir } from '../../scripts/environment.mjs';

const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const stages = ['format:check', 'lint', 'typecheck', 'test', 'test:native'];

describe('ENV-04-T09 aggregate command', () => {
  // Run the real aggregate script through pnpm, replacing only its leaf commands.
  // This avoids recursive Vitest execution and mutation of the working checkout.
  it.each([null, ...stages])(
    'runs in order and stops on failure (%s)',
    (failedStage) => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-check-'));
      try {
        fs.copyFileSync(
          path.join(rootDir, 'tests/fixtures/check/stage.mjs'),
          path.join(directory, 'stage.mjs')
        );
        fs.writeFileSync(
          path.join(directory, 'package.json'),
          JSON.stringify({
            name: 'mm-check-fixture',
            private: true,
            packageManager: manifest.packageManager,
            scripts: {
              ...Object.fromEntries(stages.map((stage) => [stage, `node stage.mjs ${stage}`])),
              check: manifest.scripts.check
            }
          })
        );
        // Fixed command/arguments only; Windows needs the shell to execute corepack.cmd.
        const result = spawnSync('corepack pnpm run check', {
          cwd: directory,
          shell: true,
          windowsHide: true,
          encoding: 'utf8',
          timeout: 45000,
          env: {
            ...process.env,
            COREPACK_ENABLE_NETWORK: '0',
            MM_CHECK_FAIL_STAGE: failedStage ?? ''
          }
        });
        expect(result.error, result.stderr).toBeUndefined();
        expect(result.status, result.stdout + result.stderr).toBe(failedStage === null ? 0 : 1);
        const observed = fs
          .readFileSync(path.join(directory, 'stages.jsonl'), 'utf8')
          .trim()
          .split('\n')
          .map((line) => JSON.parse(line));
        expect(observed).toEqual(
          failedStage === null ? stages : stages.slice(0, stages.indexOf(failedStage) + 1)
        );
        if (failedStage !== null) {
          expect(result.stdout + result.stderr).toContain(
            `ENV-04-T09 intentional failure: ${failedStage}`
          );
        }
      } finally {
        // Delete only the direct temporary directory allocated by this test.
        if (
          path.dirname(directory) !== path.resolve(os.tmpdir()) ||
          !path.basename(directory).startsWith('mm-check-')
        ) {
          throw new Error('Refusing cleanup outside the check fixture directory');
        }
        fs.rmSync(directory, { recursive: true, force: true });
      }
    },
    50000
  );
});
