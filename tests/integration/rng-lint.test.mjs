import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

describe('ENV-04-T07 randomness lint guard', () => {
  it('rejects direct, computed and destructured Math.random in domain/simulation sources', async () => {
    const eslint = new ESLint();
    for (const filePath of ['packages/domain/src/probe.ts', 'packages/simulation/src/probe.mjs']) {
      for (const code of [
        'Math.random();',
        "Math['random']();",
        'const { random } = Math; random();'
      ]) {
        const [result] = await eslint.lintText(code, { filePath });
        expect(
          result.messages.some((message) => message.ruleId === 'no-restricted-properties')
        ).toBe(true);
        expect(result.errorCount).toBeGreaterThan(0);
      }
    }
    const [allowed] = await eslint.lintText('export const roll = (rng) => rng.nextFloat();', {
      filePath: 'packages/simulation/src/probe.ts'
    });
    expect(allowed.messages).toEqual([]);
  });
});
