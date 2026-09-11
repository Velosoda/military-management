import { describe, expect, it, vi } from 'vitest';
import {
  createDevelopmentLogger,
  createRng,
  RNG_VERSION,
  type DevelopmentLogRecord
} from './index';

describe('ENV-05-T02 structured development logger', () => {
  it('records exact reproduction context and serializes a 64-bit seed without precision loss', () => {
    const lines: string[] = [];
    const seed = (1n << 64n) - 1n;
    const keys = ['campaign:1', 'tick:16', 'detection', 'entity:7'];
    const logger = createDevelopmentLogger((line) => lines.push(line), {
      campaignId: 'campaign:1',
      day: 2,
      gameTime: 'tick:16',
      entityId: 'entity:7',
      system: 'detection',
      phase: 'resolve',
      seed,
      streamKeys: keys,
      simulationVersion: 'fixture-v1',
      rngVersion: RNG_VERSION
    });
    const error = new Error('Invalid detection fixture');
    error.stack = 'fixture stack';
    logger.log('error', 'Detection failed', error);
    const record: DevelopmentLogRecord = JSON.parse(lines[0]);
    expect(record).toEqual({
      level: 'error',
      message: 'Detection failed',
      context: {
        campaignId: 'campaign:1',
        day: 2,
        gameTime: 'tick:16',
        entityId: 'entity:7',
        system: 'detection',
        phase: 'resolve',
        seed: '18446744073709551615',
        streamKeys: keys,
        simulationVersion: 'fixture-v1',
        rngVersion: RNG_VERSION
      },
      error: { name: 'Error', message: 'Invalid detection fixture', stack: 'fixture stack' }
    });
    // Context can recreate the fixture stream; logs do not replace the initial state/commands.
    expect(createRng(BigInt(record.context.seed!), record.context.streamKeys).nextUint32()).toBe(
      createRng(seed, keys).nextUint32()
    );
  });

  it('inherits and overrides child context without changing parents, siblings or existing records', () => {
    const lines: string[] = [];
    const keys = ['tick:1'];
    const context = { campaignId: 'campaign:1', phase: 'start', streamKeys: keys };
    const root = createDevelopmentLogger((line) => lines.push(line), context);
    const child = root.child({ entityId: 'unit:1', phase: 'resolve' });
    context.campaignId = 'changed';
    keys[0] = 'changed';
    child.log('debug', 'child');
    root.log('info', 'parent');
    root.child({ entityId: 'unit:2' }).log('warn', 'sibling');
    const records = lines.map((line) => JSON.parse(line));
    expect(records.map((record) => record.context)).toEqual([
      { campaignId: 'campaign:1', phase: 'resolve', streamKeys: ['tick:1'], entityId: 'unit:1' },
      { campaignId: 'campaign:1', phase: 'start', streamKeys: ['tick:1'] },
      { campaignId: 'campaign:1', phase: 'start', streamKeys: ['tick:1'], entityId: 'unit:2' }
    ]);
    expect(records.map((record) => record.level)).toEqual(['debug', 'info', 'warn']);
  });

  it('emits one parseable JSON line even when messages contain newlines', () => {
    const lines: string[] = [];
    createDevelopmentLogger((line) => lines.push(line)).log('info', 'first\nsecond');
    expect(lines[0].split('\n')).toHaveLength(2);
    expect(JSON.parse(lines[0])).toEqual({ level: 'info', message: 'first\nsecond', context: {} });
  });

  it.each(['failure', null, 7])('preserves non-Error thrown values (%s)', (error) => {
    const sink = vi.fn();
    createDevelopmentLogger(sink).log('error', 'Failed', error);
    expect(JSON.parse(sink.mock.calls[0][0]).error).toEqual({
      name: 'NonErrorThrown',
      message: String(error)
    });
  });

  it('does not read clocks or random generators and makes sink failures visible', () => {
    vi.spyOn(Date, 'now').mockImplementation(() => {
      throw new Error('clock');
    });
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('random');
    });
    const lines: string[] = [];
    createDevelopmentLogger((line) => lines.push(line), { seed: 0n }).log('info', 'Ready');
    expect(JSON.parse(lines[0]).context.seed).toBe('0');
    const failure = new Error('sink unavailable');
    expect(() =>
      createDevelopmentLogger(() => {
        throw failure;
      }).log('error', 'Failure')
    ).toThrow(failure);
  });
});
