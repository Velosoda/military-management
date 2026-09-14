import { invoke } from '@tauri-apps/api/core';
import { createAdvanceTime } from '../../../../packages/application/src/advance-time';
import { createCampaign, type Campaign } from '../../../../packages/domain/src/index';
import { SIMULATION_VERSION } from '../../../../packages/application/src/create-campaign';

type CampaignDto = Omit<Campaign, 'seed'> & { seed: string };
const decode = (value: CampaignDto) => createCampaign({ ...value, seed: BigInt(value.seed) });

/** Reuse one instance per active UI session; UI wiring belongs to WORLD-03-T04. */
export function createDesktopAdvanceTime() {
  return createAdvanceTime({
    async load(fileName) {
      return decode(
        await invoke<CampaignDto>('load_campaign_save', {
          fileName,
          simulationVersion: SIMULATION_VERSION
        })
      );
    },
    async commitTick(fileName, expected, next) {
      return decode(
        await invoke<CampaignDto>('commit_campaign_clock_tick', {
          fileName,
          campaignId: expected.id,
          simulationVersion: SIMULATION_VERSION,
          expectedTime: expected.gameTimeMinutes,
          nextTime: next.gameTimeMinutes
        })
      );
    }
  });
}
