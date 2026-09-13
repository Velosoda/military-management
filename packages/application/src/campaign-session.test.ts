import { describe, expect, it, vi } from 'vitest';
import { createCampaignSession, type CampaignFileEntry } from './campaign-session';
import { createCampaign } from '../../domain/src/campaign/campaign';

const campaign = createCampaign({
  id: 'one',
  name: 'First',
  seed: 42n,
  schemaVersion: 2,
  simulationVersion: 'simulation-v1'
});
function fixture() {
  const repository = {
    list: vi.fn(async (): Promise<CampaignFileEntry[]> => [
      { status: 'available', fileName: 'campaign-one.sqlite', campaign },
      { status: 'unavailable', fileName: 'campaign-bad.sqlite', error: 'Unsupported save' }
    ]),
    load: vi.fn(async () => campaign),
    save: vi.fn(async () => ({ ...campaign, name: 'Latest committed name' }))
  };
  return { repository, session: createCampaignSession(repository) };
}

describe('WORLD-01-T03 campaign session', () => {
  it('lists available and invalid saves without selecting one, and requires load before save', async () => {
    const { session, repository } = fixture();
    expect(session.selection()).toBeUndefined();
    expect(await session.list()).toHaveLength(2);
    expect(session.selection()).toBeUndefined();
    await expect(session.save()).rejects.toThrow('Load a campaign');
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('saves only the selected filename and ID, returning fresh authoritative metadata', async () => {
    const { session, repository } = fixture();
    await session.load('campaign-one.sqlite');
    const handle = session.selection()!;
    handle.fileName = 'changed-by-caller';
    const saved = await session.save();
    expect(repository.save).toHaveBeenCalledWith('campaign-one.sqlite', 'one');
    expect(saved.campaign.name).toBe('Latest committed name');
    expect(saved.fileName).toBe('campaign-one.sqlite');
    expect(session.selection()).toEqual({ fileName: 'campaign-one.sqlite', campaignId: 'one' });
  });

  it('preserves selection on failed load/save and supports switching to another campaign', async () => {
    const { session, repository } = fixture();
    await session.load('campaign-one.sqlite');
    repository.load.mockRejectedValueOnce(new Error('Unsupported save'));
    await expect(session.load('campaign-bad.sqlite')).rejects.toThrow('Unsupported');
    repository.save.mockRejectedValueOnce(new Error('Disk busy'));
    await expect(session.save()).rejects.toThrow('Disk busy');
    expect(session.selection()?.campaignId).toBe('one');
    repository.load.mockResolvedValueOnce({ ...campaign, id: 'two' });
    await session.load('campaign-two.sqlite');
    await session.save();
    expect(repository.save).toHaveBeenLastCalledWith('campaign-two.sqlite', 'two');
  });

  it('rejects overlapping operations so a late load cannot change the save target', async () => {
    const { session, repository } = fixture();
    let resolve!: (value: typeof campaign) => void;
    repository.load.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        })
    );
    const pending = session.load('campaign-one.sqlite');
    await expect(session.load('campaign-two.sqlite')).rejects.toThrow('already running');
    await expect(session.save()).rejects.toThrow('already running');
    resolve(campaign);
    await pending;
    await expect(session.save()).resolves.toMatchObject({ fileName: 'campaign-one.sqlite' });
  });
});
