// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithUser } from '@/test/render';
import { WorkQueue, type OngoingWork } from './work-queue';

const items: OngoingWork[] = [
  {
    id: 'purchase',
    title: 'Purchase radios',
    category: 'Procurement',
    owner: 'Army',
    status: { label: 'In progress', tone: 'neutral' },
    timing: 'Tomorrow'
  },
  {
    id: 'training',
    title: 'Train recruits',
    category: 'Training',
    owner: 'Army',
    status: { label: 'In progress', tone: 'neutral' },
    timing: 'Next week'
  }
];

describe('ENV-04-T02 work queue interactions', () => {
  it('filters activities and lets the player restore the full queue', async () => {
    const { user } = renderWithUser(<WorkQueue items={items} />);
    const filter = screen.getByRole('combobox', { name: 'Activity type' });
    await user.selectOptions(filter, 'Training');
    expect(screen.getByRole('table', { name: '1 of 2 ongoing activities' })).toBeVisible();
    expect(screen.getByText('Train recruits')).toBeVisible();
    expect(screen.queryByText('Purchase radios')).not.toBeInTheDocument();
    await user.selectOptions(filter, '');
    expect(screen.getByText('Purchase radios')).toBeVisible();
    expect(screen.getByRole('table', { name: '2 of 2 ongoing activities' })).toBeVisible();
  });

  it('shows remaining activities when the selected category disappears', async () => {
    const { user, rerender } = renderWithUser(<WorkQueue items={items} />);
    await user.selectOptions(screen.getByRole('combobox'), 'Training');
    rerender(<WorkQueue items={[items[0]]} />);
    expect(screen.getByRole('combobox')).toHaveValue('');
    expect(screen.getByText('Purchase radios')).toBeVisible();
  });

  it('explains an empty queue', () => {
    renderWithUser(<WorkQueue items={[]} />);
    expect(screen.getByText('No ongoing work.')).toBeVisible();
    expect(screen.getByRole('table', { name: '0 of 0 ongoing activities' })).toBeVisible();
  });
});
