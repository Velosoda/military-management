// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithUser } from '@/test/render';
import { InboxSummary, type InboxReport } from './inbox-summary';

const reports: InboxReport[] = [
  {
    id: 'report-1',
    title: 'Training finished',
    summary: 'Recruits are ready.',
    receivedAt: 'Today',
    priority: { label: 'Routine', tone: 'neutral' }
  }
];

describe('ENV-04-T02 inbox interactions', () => {
  it('opens the selected report by keyboard using its stable ID', async () => {
    const onOpenReport = vi.fn();
    const { user } = renderWithUser(
      <InboxSummary intervalLabel="Last advance" reports={reports} onOpenReport={onOpenReport} />
    );
    await user.tab();
    expect(screen.getByRole('button', { name: 'Open report: Training finished' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onOpenReport).toHaveBeenCalledTimes(1);
    expect(onOpenReport).toHaveBeenCalledWith('report-1');
  });

  it('disables unavailable report actions', async () => {
    const { user } = renderWithUser(
      <InboxSummary intervalLabel="Last advance" reports={reports} />
    );
    const button = screen.getByRole('button', { name: 'Open report: Training finished' });
    expect(button).toBeDisabled();
    await user.tab();
    expect(button).not.toHaveFocus();
  });

  it('shows an empty state without report actions', () => {
    renderWithUser(<InboxSummary intervalLabel="Last advance" reports={[]} />);
    expect(screen.getByText('No reports from this advance.')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
