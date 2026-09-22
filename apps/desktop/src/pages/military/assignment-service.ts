import { invoke } from '@tauri-apps/api/core';
import { z } from 'zod';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';

const choicesSchema = z.array(
  z.object({ id: z.string(), name: z.string(), vacancies: z.number().int().positive() })
);
const receiptSchema = z.object({ battalionName: z.string(), teamName: z.string() });
export type BattalionChoice = z.infer<typeof choicesSchema>[number];
export type AssignmentReceipt = z.infer<typeof receiptSchema>;
export type AssignmentService = {
  choices: (saved: SavedCampaign, personId: string) => Promise<BattalionChoice[]>;
  assign: (
    saved: SavedCampaign,
    personId: string,
    battalionId: string
  ) => Promise<AssignmentReceipt>;
};
function request(saved: SavedCampaign, personId: string) {
  return {
    fileName: saved.fileName,
    campaignId: saved.campaign.id,
    simulationVersion: saved.campaign.simulationVersion,
    personId
  };
}
export const assignmentService: AssignmentService = {
  async choices(saved, personId) {
    return choicesSchema.parse(
      await invoke('read_battalion_vacancies', { request: request(saved, personId) })
    );
  },
  async assign(saved, personId, battalionId) {
    return receiptSchema.parse(
      await invoke('assign_to_battalion', { request: { ...request(saved, personId), battalionId } })
    );
  }
};
