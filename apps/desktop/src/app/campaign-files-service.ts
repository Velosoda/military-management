import { invoke } from '@tauri-apps/api/core';
import { createCampaign, type Campaign } from '../../../../packages/domain/src/campaign/campaign';
import { SIMULATION_VERSION } from '../../../../packages/application/src/create-campaign';
import { createCampaignSession } from '../../../../packages/application/src/campaign-session';

type CampaignDto = Omit<Campaign, 'seed'> & { seed: string };
type FileEntryDto =
  | { status: 'available'; fileName: string; campaign: CampaignDto }
  | { status: 'unavailable'; fileName: string; error: string };
const decode = (campaign: CampaignDto) =>
  createCampaign({ ...campaign, seed: BigInt(campaign.seed) });

async function call<T>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  try {
    return await invoke<T>(command, { ...args, simulationVersion: SIMULATION_VERSION });
  } catch (error) {
    throw new Error(String(error));
  }
}

/** Construct one session for the desktop shell; no browser-only persistence fallback. */
export function createDesktopCampaignSession() {
  return createCampaignSession({
    async list() {
      return (await call<FileEntryDto[]>('list_campaign_saves')).map((entry) =>
        entry.status === 'available' ? { ...entry, campaign: decode(entry.campaign) } : entry
      );
    },
    async load(fileName) {
      return decode(await call<CampaignDto>('load_campaign_save', { fileName }));
    },
    async save(fileName, campaignId) {
      return decode(await call<CampaignDto>('save_current_campaign', { fileName, campaignId }));
    }
  });
}
