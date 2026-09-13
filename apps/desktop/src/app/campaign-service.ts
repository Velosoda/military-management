import { invoke } from '@tauri-apps/api/core';
import { createCampaign, type Campaign } from '../../../../packages/domain/src/campaign/campaign';
import { createCampaignCommand } from '../../../../packages/application/src/create-campaign';

type CampaignDto = Omit<Campaign, 'seed'> & { seed: string };

/** Production adapter; browser-only mode cannot create an alternative in-memory save. */
export const createNewCampaign = createCampaignCommand(
  {
    schemaVersion: () => invoke<number>('campaign_schema_version'),
    async create(fileName, campaign) {
      try {
        const saved = await invoke<CampaignDto>('create_campaign_save', {
          fileName,
          campaign: { ...campaign, seed: campaign.seed.toString() }
        });
        return { fileName, campaign: createCampaign({ ...saved, seed: BigInt(saved.seed) }) };
      } catch (error) {
        throw new Error(`Could not create campaign save: ${String(error)}`);
      }
    }
  },
  {
    id: () => crypto.randomUUID(),
    seed: () =>
      crypto
        .getRandomValues(new Uint8Array(8))
        .reduce((seed, byte) => (seed << 8n) | BigInt(byte), 0n),
    now: () => new Date()
  }
);
