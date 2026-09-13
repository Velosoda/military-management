import type { Campaign } from '../../domain/src/campaign/campaign';

export type CampaignFileEntry =
  | { status: 'available'; fileName: string; campaign: Campaign }
  | { status: 'unavailable'; fileName: string; error: string };
export type CampaignFilesRepository = {
  list(): Promise<CampaignFileEntry[]>;
  load(fileName: string): Promise<Campaign>;
  save(fileName: string, campaignId: string): Promise<Campaign>;
};

/** WORLD-01-T03: a selection handle, not a second authoritative copy of game state. */
export function createCampaignSession(repository: CampaignFilesRepository) {
  let selected: { fileName: string; campaignId: string } | undefined;
  let busy = false;
  async function run<T>(work: () => Promise<T>): Promise<T> {
    if (busy) throw new Error('A campaign load/save is already running. Wait for it to finish.');
    busy = true;
    try {
      return await work();
    } finally {
      busy = false;
    }
  }
  return {
    list: () => repository.list(),
    selection: () => (selected ? { ...selected } : undefined),
    load: (fileName: string) =>
      run(async () => {
        const campaign = await repository.load(fileName);
        selected = { fileName, campaignId: campaign.id };
        return { fileName, campaign };
      }),
    save: () =>
      run(async () => {
        if (!selected) throw new Error('Load a campaign before saving.');
        const { fileName, campaignId } = selected;
        const campaign = await repository.save(fileName, campaignId);
        return { fileName, campaign };
      })
  };
}
