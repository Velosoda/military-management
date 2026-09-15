import {
  advanceCampaignClock,
  createCampaign,
  MAX_CAMPAIGN_TIME_MINUTES,
  SIMULATION_TICK_MINUTES,
  type Campaign
} from '../../domain/src/index';

export type AdvanceProgress = Readonly<{
  campaign: Campaign;
  ticksCompleted: number;
  targetTime: number;
}>;
export type TickTrace = Readonly<{ startTime: number; endTime: number }>;
export type AdvanceTimeResult = {
  campaign: Campaign;
  targetTime: number;
  ticks: readonly TickTrace[];
  reason: 'completed' | 'interrupted' | 'failed';
  error?: string;
};
export type ClockRepository = {
  load(fileName: string): Promise<Campaign>;
  /** Compare expected identity/time and atomically commit; return only after commit. */
  commitTick(fileName: string, expected: Campaign, next: Campaign): Promise<Campaign>;
};

export function createAdvanceTime(repository: ClockRepository) {
  let busy = false;
  return async (
    fileName: string,
    durationMinutes: number,
    interruptRequested = () => false,
    onProgress?: (progress: AdvanceProgress) => void | Promise<void>
  ): Promise<AdvanceTimeResult> => {
    if (busy) throw new Error('Time advancement is already running.');
    if (
      !Number.isSafeInteger(durationMinutes) ||
      durationMinutes < 0 ||
      durationMinutes % SIMULATION_TICK_MINUTES !== 0
    )
      throw new RangeError('Advance duration must be a non-negative whole multiple of 15 minutes.');
    busy = true;
    try {
      let campaign = createCampaign(await repository.load(fileName));
      const targetTime = campaign.gameTimeMinutes + durationMinutes;
      if (!Number.isSafeInteger(targetTime) || targetTime > MAX_CAMPAIGN_TIME_MINUTES)
        throw new RangeError('Advance horizon exceeds the supported calendar range.');
      const ticks: TickTrace[] = [];
      try {
        if (interruptRequested()) return { campaign, targetTime, ticks, reason: 'interrupted' };
        while (campaign.gameTimeMinutes < targetTime) {
          const next = advanceCampaignClock(campaign);
          const saved = createCampaign(await repository.commitTick(fileName, campaign, next));
          if (
            Object.keys(next).some(
              (key) => saved[key as keyof Campaign] !== next[key as keyof Campaign]
            )
          )
            throw new Error(
              'Committed response differs from the requested tick; reload the campaign.'
            );
          ticks.push(
            Object.freeze({ startTime: campaign.gameTimeMinutes, endTime: saved.gameTimeMinutes })
          );
          campaign = saved;
          await onProgress?.({ campaign, ticksCompleted: ticks.length, targetTime });
          if (interruptRequested()) return { campaign, targetTime, ticks, reason: 'interrupted' };
        }
        return { campaign, targetTime, ticks, reason: 'completed' };
      } catch (error) {
        return {
          campaign,
          targetTime,
          ticks,
          reason: 'failed',
          error: `${String(error)} Reload the save before retrying; a transport failure may hide a committed tick.`
        };
      }
    } finally {
      busy = false;
    }
  };
}
