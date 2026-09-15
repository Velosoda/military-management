// @vitest-environment jsdom
import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { renderWithUser } from '../../test/render';
import { createCampaign } from '../../../../../packages/domain/src/index';
import type {
  AdvanceProgress,
  AdvanceTimeResult
} from '../../../../../packages/application/src/advance-time';
import type { CampaignUiService } from '../../app/campaign-ui-service';

const saved = {
  fileName: 'campaign-test.sqlite',
  campaign: createCampaign({
    id: 'one',
    name: 'Test campaign',
    seed: 42n,
    schemaVersion: 4,
    simulationVersion: 'simulation-v1'
  })
};
beforeEach(() => {
  window.location.hash = '';
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
async function setup() {
  let progress!: (value: AdvanceProgress) => void;
  let stopped!: () => boolean;
  let finish!: (result: AdvanceTimeResult) => void;
  const service: CampaignUiService = {
    list: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockResolvedValue(saved),
    load: vi.fn().mockResolvedValue(saved),
    save: vi.fn().mockResolvedValue(saved),
    quit: vi.fn(),
    advance: vi.fn<CampaignUiService['advance']>((interrupt, observer) => {
      stopped = interrupt;
      progress = observer;
      return new Promise((resolve) => {
        finish = resolve;
      });
    })
  };
  const view = renderWithUser(<App service={service} />);
  await view.user.click(screen.getByRole('button', { name: 'New Campaign' }));
  await view.user.click(screen.getByRole('button', { name: 'Create campaign' }));
  await view.user.click(await screen.findByRole('button', { name: 'Advance Time' }));
  const campaign = createCampaign({
    ...saved.campaign,
    gameTimeMinutes: saved.campaign.gameTimeMinutes + 15
  });
  const result = (reason: AdvanceTimeResult['reason']): AdvanceTimeResult => ({
    campaign,
    targetTime: saved.campaign.gameTimeMinutes + 1440,
    ticks: [{ startTime: saved.campaign.gameTimeMinutes, endTime: campaign.gameTimeMinutes }],
    reason
  });
  return {
    ...view,
    service,
    stopped: () => stopped(),
    publish: () =>
      act(() =>
        progress({ campaign, targetTime: result('completed').targetTime, ticksCompleted: 1 })
      ),
    finish: async (value: AdvanceTimeResult) => {
      await act(async () => finish(value));
    },
    result
  };
}

describe('Live time advancement screen', () => {
  it('shows committed progress while running and waits for an in-flight tick when stopped', async () => {
    const run = await setup();
    expect(screen.getByRole('heading', { name: 'Advance Time' })).toHaveFocus();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByTestId('campaign-time')).toHaveTextContent('00:00');
    run.publish();
    expect(screen.getByTestId('campaign-time')).toHaveTextContent('00:15');
    expect(screen.getByRole('status')).toHaveTextContent('Time is advancing');
    await run.user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(run.stopped()).toBe(true);
    expect(screen.getByRole('button', { name: 'Stopping…' })).toBeDisabled();
    await run.finish(run.result('interrupted'));
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument();
    await run.user.click(screen.getByRole('link', { name: 'Settings' }));
    expect(screen.getByRole('region', { name: 'Current campaign' })).toHaveTextContent('00:15');
  });
  it('shows completion and starts another batch only when asked', async () => {
    const run = await setup();
    await run.finish(run.result('completed'));
    expect(screen.getByRole('status')).toHaveTextContent('Advancement complete');
    await run.user.click(screen.getByRole('button', { name: 'Continue advancing' }));
    expect(run.service.advance).toHaveBeenCalledTimes(2);
    run.unmount();
    expect(run.stopped()).toBe(true);
    await run.finish(run.result('interrupted'));
  });
  it('shows a failed commit without displaying uncommitted time or offering blind retry', async () => {
    const run = await setup();
    await run.finish({
      ...run.result('failed'),
      campaign: saved.campaign,
      ticks: [],
      error: 'Disk write failed. Reload the save.'
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Disk write failed');
    expect(screen.getByTestId('campaign-time')).toHaveTextContent('00:00');
    expect(screen.queryByRole('button', { name: 'Continue advancing' })).not.toBeInTheDocument();
    await run.user.click(screen.getByRole('button', { name: 'Return Home' }));
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument();
  });
});
