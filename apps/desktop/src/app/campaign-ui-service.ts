import { createDesktopAdvanceTime } from './advance-time-service';
import type {
  AdvanceProgress,
  AdvanceTimeResult
} from '../../../../packages/application/src/advance-time';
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
  advance(
    interrupted: () => boolean,
    onProgress: (progress: AdvanceProgress) => void
  ): Promise<AdvanceTimeResult>;
};

export function createCampaignUiService(): CampaignUiService {
  const session = createDesktopCampaignSession();
  const advance = createDesktopAdvanceTime();
  let busy = false;
  async function exclusive<T>(work: () => Promise<T>): Promise<T> {
    if (busy) throw new Error('A campaign operation is already running. Wait for it to finish.');
    busy = true;
    try {
      return await work();
    } finally {
      busy = false;
    }
  }
  return {
    list: () => session.list(),
    create: (input) =>
      exclusive(async () => {
        const created = await createNewCampaign(input);
        try {
          return await session.load(created.fileName);
        } catch (error) {
          throw new CreatedCampaignError(
            `Campaign was created but could not be opened. Select it from Load Campaign instead of creating it again. ${String(error)}`
          );
        }
      }),
    load: (fileName) => exclusive(() => session.load(fileName)),
    save: () => exclusive(() => session.save()),
    quit: () => exclusive(() => invoke('quit_application')),
    advance: (interrupted, onProgress) =>
      exclusive(async () => {
        const selected = session.selection();
        if (!selected) throw new Error('Load a campaign before advancing time.');
        return advance(selected.fileName, 1440, interrupted, onProgress);
      })
  };
}
