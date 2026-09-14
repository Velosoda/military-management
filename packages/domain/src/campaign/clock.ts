import { createCampaign, type Campaign } from './campaign';

export const SIMULATION_TICK_MINUTES = 15;

/** Pure single-tick transition; the application owns committing the result. */
export function advanceCampaignClock(campaign: Campaign): Campaign {
  // Creation defaults must never silently replace missing time during advancement.
  if (typeof campaign.gameTimeMinutes !== 'number')
    throw new RangeError('Clock advancement requires an explicit campaign timestamp');
  const current = createCampaign(campaign);
  return createCampaign({
    ...current,
    gameTimeMinutes: current.gameTimeMinutes + SIMULATION_TICK_MINUTES
  });
}
