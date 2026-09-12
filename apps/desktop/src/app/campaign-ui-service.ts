import { invoke } from '@tauri-apps/api/core';
import { createNewCampaign } from './campaign-service';
import { createDesktopCampaignSession } from './campaign-files-service';
import type {
  CreateCampaignInput,
  SavedCampaign
} from '../../../../packages/application/src/create-campaign';
import type { CampaignFileEntry } from '../../../../packages/application/src/campaign-session';

export class CreatedCampaignError extends Error {}
export type CampaignUiService = {
  list(): Promise<CampaignFileEntry[]>;
  create(input: CreateCampaignInput): Promise<SavedCampaign>;
  load(fileName: string): Promise<SavedCampaign>;
  save(): Promise<SavedCampaign>;
  quit(): Promise<void>;
};

export function createCampaignUiService(): CampaignUiService {
  const session = createDesktopCampaignSession();
  return {
    list: () => session.list(),
    async create(input) {
      const created = await createNewCampaign(input);
      try {
        return await session.load(created.fileName);
      } catch (error) {
        throw new CreatedCampaignError(
          `Campaign was created but could not be opened. Select it from Load Campaign instead of creating it again. ${String(error)}`
        );
      }
    },
    load: (fileName) => session.load(fileName),
    save: () => session.save(),
    quit: () => invoke('quit_application')
  };
}
