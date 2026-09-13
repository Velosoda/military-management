import { describe, expect, it, vi } from 'vitest';
import fc from 'fast-check';
import { createCampaignCommand, type SavedCampaign } from './create-campaign';
import { DEFAULT_CAMPAIGN_TIME_MINUTES } from '../../domain/src/campaign/campaign';

const id = 'c7b0bc80-b5f2-4fc0-a447-f4c107803510';
function fixture() {
  const saves = new Map<string, SavedCampaign>();
  const repository = {
    schemaVersion: vi.fn(async () => 2),
    create: vi.fn(async (fileName: string, campaign: SavedCampaign['campaign']) => {
      if (saves.has(fileName)) throw new Error('Save already exists');
      const saved = { fileName, campaign };
      saves.set(fileName, saved);
      return saved;
    })
  };
  const providers = {
    id: vi.fn(() => id),
    seed: vi.fn(() => 42n),
    now: vi.fn(() => new Date('2026-09-11T18:30:00.000Z'))
  };
  return { repository, providers, saves, command: createCampaignCommand(repository, providers) };
}

describe('WORLD-01-T02 create campaign command', () => {
  it('creates a usable default campaign and dates the filename without changing game time', async () => {
    const { command, saves } = fixture();
    const saved = await command();
    expect(saved.fileName).toBe(`campaign-2026-09-11T18-30-00-000Z-${id}.sqlite`);
    expect(saved.campaign).toEqual({
      id,
      name: 'New Campaign',
      seed: 42n,
      gameTimeMinutes: DEFAULT_CAMPAIGN_TIME_MINUTES,
      schemaVersion: 2,
      simulationVersion: 'simulation-v1',
      status: 'active'
    });
    expect(saves.get(saved.fileName)).toEqual(saved);
    expect(Object.isFrozen(saved.campaign)).toBe(true);
  });

  it('defaults blank names and seeds, and trims custom names without using them as paths', async () => {
    for (const name of ['', ' \t\n', undefined]) {
      expect((await fixture().command({ name, seed: ' ' })).campaign.name).toBe('New Campaign');
    }
    const { command, providers } = fixture();
    const saved = await command({ name: '  My / campaign: α  ', seed: ' 00042 ' });
    expect(saved.campaign.name).toBe('My / campaign: α');
    expect(saved.campaign.seed).toBe(42n);
    expect(providers.seed).not.toHaveBeenCalled();
    expect(saved.fileName).not.toContain('My');
  });

  it('preserves every unsigned 64-bit explicit seed without drawing a replacement', async () => {
    await fc.assert(
      fc.asyncProperty(fc.bigInt({ min: 0n, max: 0xffffffffffffffffn }), async (seed) => {
        const { command, providers } = fixture();
        expect((await command({ seed: seed.toString() })).campaign.seed).toBe(seed);
        expect(providers.seed).not.toHaveBeenCalled();
      }),
      { seed: 10102, numRuns: 100 }
    );
    for (const seed of ['0', '18446744073709551615']) {
      expect((await fixture().command({ seed })).campaign.seed).toBe(BigInt(seed));
    }
  });

  it('rejects invalid input without creating a save', async () => {
    for (const seed of ['-1', '1.2', '+1', '1e3', '18446744073709551616', '9'.repeat(100)]) {
      const { command, repository } = fixture();
      await expect(command({ seed })).rejects.toThrow('unsigned 64-bit');
      expect(repository.create).not.toHaveBeenCalled();
    }
    const { command, repository } = fixture();
    await expect(command({ name: 'bad\0name' })).rejects.toThrow('NUL');
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('keeps same-time same-name saves independent through their IDs', async () => {
    const { command, providers, saves } = fixture();
    const first = await command();
    providers.id.mockReturnValue('c7b0bc80-b5f2-4fc0-a447-f4c107803511');
    const second = await command();
    expect(second.fileName).not.toBe(first.fileName);
    expect(second.campaign.name).toBe(first.campaign.name);
    expect(saves.size).toBe(2);
  });

  it('propagates duplicate and persistence errors without replacing a save or returning success', async () => {
    const { command, repository, saves } = fixture();
    const original = await command();
    await expect(command({ name: 'Replacement' })).rejects.toThrow('already exists');
    expect(saves.get(original.fileName)).toEqual(original);
    repository.create.mockRejectedValueOnce(new Error('Disk unavailable'));
    await expect(command()).rejects.toThrow('Disk unavailable');
    expect(saves.size).toBe(1);
  });

  it('rejects broken providers or schema versions without writing', async () => {
    const { command, providers, repository } = fixture();
    providers.id.mockReturnValue('../unsafe');
    await expect(command()).rejects.toThrow('UUID');
    providers.id.mockReturnValue(id);
    providers.seed.mockReturnValue(-1n);
    await expect(command()).rejects.toThrow('unsigned 64-bit');
    providers.seed.mockReturnValue(42n);
    providers.now.mockReturnValue(new Date(NaN));
    await expect(command()).rejects.toThrow();
    providers.now.mockReturnValue(new Date('2026-09-11'));
    repository.schemaVersion.mockResolvedValue(0);
    await expect(command()).rejects.toThrow('schema version');
    expect(repository.create).not.toHaveBeenCalled();
  });
});
