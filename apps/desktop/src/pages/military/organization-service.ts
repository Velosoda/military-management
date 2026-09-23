import { invoke } from '@tauri-apps/api/core';
import { z } from 'zod';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
const outcomes = z.array(
  z.object({
    personId: z.string(),
    name: z.string(),
    expectedBilletId: z.string().nullable(),
    destinationBilletId: z.string().nullable(),
    reason: z.string().nullable()
  })
);
export type TransferOutcome = z.infer<typeof outcomes>[number];
export type OrganizationService = {
  create(saved: SavedCampaign): Promise<{ id: string; name: string }>;
  preview(
    saved: SavedCampaign,
    battalionId: string,
    personIds: string[]
  ): Promise<TransferOutcome[]>;
  transfer(
    saved: SavedCampaign,
    battalionId: string,
    plan: TransferOutcome[]
  ): Promise<TransferOutcome[]>;
};
function identity(saved: SavedCampaign) {
  return {
    fileName: saved.fileName,
    campaignId: saved.campaign.id,
    simulationVersion: saved.campaign.simulationVersion
  };
}
export const organizationService: OrganizationService = {
  async create(saved) {
    return z
      .object({ id: z.string(), name: z.string() })
      .parse(await invoke('create_battalion', { request: identity(saved) }));
  },
  async preview(saved, battalionId, personIds) {
    return outcomes.parse(
      await invoke('preview_personnel_transfer', {
        request: { ...identity(saved), battalionId, personIds, selections: [] }
      })
    );
  },
  async transfer(saved, battalionId, plan) {
    return outcomes.parse(
      await invoke('transfer_personnel', {
        request: {
          ...identity(saved),
          battalionId,
          personIds: [],
          selections: plan
            .filter((p) => p.destinationBilletId !== null)
            .map((p) => ({ personId: p.personId, expectedBilletId: p.expectedBilletId }))
        }
      })
    );
  }
};
