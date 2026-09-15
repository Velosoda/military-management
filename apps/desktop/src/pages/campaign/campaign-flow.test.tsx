// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { renderWithUser } from '../../test/render';
import { createCampaign } from '../../../../../packages/domain/src/campaign/campaign';
import { CreatedCampaignError, type CampaignUiService } from '../../app/campaign-ui-service';

const saved = {
  fileName: 'campaign-test.sqlite',
  campaign: createCampaign({
    id: 'one',
    name: 'Test campaign',
    seed: 42n,
    schemaVersion: 2,
    simulationVersion: 'simulation-v1'
  })
};
function fixture() {
  return {
    advance: vi.fn<CampaignUiService['advance']>(),
    list: vi.fn<CampaignUiService['list']>().mockResolvedValue([{ status: 'available', ...saved }]),
    create: vi.fn<CampaignUiService['create']>().mockResolvedValue(saved),
    load: vi.fn<CampaignUiService['load']>().mockResolvedValue(saved),
    save: vi.fn<CampaignUiService['save']>().mockResolvedValue(saved),
    quit: vi.fn<CampaignUiService['quit']>().mockResolvedValue(undefined)
  };
}
beforeEach(() => {
  window.location.hash = '';
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

describe('Campaign screens', () => {
  it('always starts at the title and supports keyboard creation, saving and returning to title', async () => {
    window.location.hash = '#/home';
    const service = fixture();
    const { user } = renderWithUser(<App service={service} />);
    expect(screen.getByRole('heading', { name: 'Military Management' })).toHaveFocus();
    expect(screen.queryByRole('navigation', { name: 'Core game screens' })).not.toBeInTheDocument();
    expect(service.load).not.toHaveBeenCalled();
    await user.tab();
    expect(screen.getByRole('button', { name: 'New Campaign' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.type(screen.getByLabelText('Campaign name (optional)'), 'Custom campaign');
    await user.type(screen.getByLabelText('Seed (optional)'), '18446744073709551615');
    await user.click(screen.getByRole('button', { name: 'Create campaign' }));
    expect(service.create).toHaveBeenCalledWith({
      name: 'Custom campaign',
      seed: '18446744073709551615'
    });
    expect(await screen.findByRole('heading', { name: 'Home' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Quit to title screen' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    expect(await screen.findByRole('heading', { name: 'Settings' })).toHaveFocus();
    expect(screen.getByRole('region', { name: 'Current campaign' })).toHaveTextContent(
      '1 January 2005'
    );
    expect(screen.queryByText('No campaign loaded')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Campaign saved.');
    service.save.mockRejectedValueOnce(new Error('Disk busy; retry.'));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Disk busy');
    expect(screen.getByRole('region', { name: 'Current campaign' })).toHaveTextContent(
      'Test campaign'
    );
    await user.click(screen.getByRole('button', { name: 'Quit to title screen' }));
    expect(screen.getByRole('heading', { name: 'Military Management' })).toHaveFocus();
    expect(service.quit).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Quit' }));
    await waitFor(() => expect(service.quit).toHaveBeenCalledTimes(1));
  });

  it('validates seeds before creating and retains input after creation errors', async () => {
    const service = fixture();
    service.create.mockRejectedValueOnce(new Error('Unable to write save'));
    const { user } = renderWithUser(<App service={service} />);
    await user.click(screen.getByRole('button', { name: 'New Campaign' }));
    await user.type(screen.getByLabelText('Seed (optional)'), '-1');
    await user.click(screen.getByRole('button', { name: 'Create campaign' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('whole-number seed');
    expect(service.create).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText('Seed (optional)'));
    await user.click(screen.getByRole('button', { name: 'Create campaign' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to write save');
    expect(service.create).toHaveBeenCalledWith({ name: '', seed: '' });
    expect(screen.getByRole('button', { name: 'Create campaign' })).toBeEnabled();
  });

  it('lists empty/errors/healthy saves and retries without opening an invalid campaign', async () => {
    const service = fixture();
    service.list
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('Folder unavailable'))
      .mockResolvedValueOnce([
        { status: 'unavailable', fileName: 'campaign-bad.sqlite', error: 'Unsupported version' },
        { status: 'available', ...saved }
      ]);
    service.load.mockRejectedValueOnce(new Error('Save was removed'));
    const { user } = renderWithUser(<App service={service} />);
    await user.click(screen.getByRole('button', { name: 'Load Campaign' }));
    expect(await screen.findByText(/No saved campaigns yet/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Refresh saves' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Folder unavailable');
    await user.click(screen.getByRole('button', { name: 'Refresh saves' }));
    const invalid = await screen.findByRole('article', { name: 'campaign-bad.sqlite' });
    expect(within(invalid).queryByRole('button')).not.toBeInTheDocument();
    expect(invalid).toHaveTextContent('Unsupported version');
    await user.click(screen.getByRole('button', { name: 'Load Test campaign' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Save was removed');
    await user.click(screen.getByRole('button', { name: 'Load Test campaign' }));
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeVisible();
    expect(service.load).toHaveBeenLastCalledWith(saved.fileName);
  });

  it('disables repeat submissions and recovers an already-created campaign through loading', async () => {
    const service = fixture();
    let reject!: (error: Error) => void;
    service.create.mockImplementationOnce(
      () =>
        new Promise((_resolve, fail) => {
          reject = fail;
        })
    );
    const { user } = renderWithUser(<App service={service} />);
    await user.click(screen.getByRole('button', { name: 'New Campaign' }));
    await user.click(screen.getByRole('button', { name: 'Create campaign' }));
    expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Back to title' })).toBeDisabled();
    reject(new CreatedCampaignError('Created but opening failed. Load the saved campaign.'));
    expect(await screen.findByRole('heading', { name: 'Load Campaign' })).toBeVisible();
    expect(await screen.findByRole('alert')).toHaveTextContent('Created but opening failed');
    expect(service.create).toHaveBeenCalledTimes(1);
  });

  it('reopens at the title rather than resuming and sends Quit through the service', async () => {
    const service = fixture();
    const first = renderWithUser(<App service={service} />);
    await first.user.click(screen.getByRole('button', { name: 'Load Campaign' }));
    await first.user.click(await screen.findByRole('button', { name: 'Load Test campaign' }));
    first.unmount();
    const { user } = renderWithUser(<App service={service} />);
    expect(screen.getByRole('heading', { name: 'Military Management' })).toBeVisible();
    service.quit.mockRejectedValueOnce(new Error('Could not quit'));
    await user.click(screen.getByRole('button', { name: 'Quit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not quit');
    await user.click(screen.getByRole('button', { name: 'Quit' }));
    await waitFor(() => expect(service.quit).toHaveBeenCalledTimes(2));
  });
});
