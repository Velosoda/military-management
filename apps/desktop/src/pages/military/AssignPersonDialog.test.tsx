// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderWithUser } from '../../test/render';
import { createCampaign } from '../../../../../packages/domain/src';
import { AssignPersonDialog } from './AssignPersonDialog';
const saved = {
  fileName: 'campaign.sqlite',
  campaign: createCampaign({
    id: 'c',
    name: 'Test',
    seed: 1n,
    schemaVersion: 11,
    simulationVersion: 'simulation-v1'
  })
};
const person = {
  id: 'p',
  name: 'James Carter',
  rank: 'private',
  career: 'enlisted',
  age: 24,
  healthStatus: 'healthy' as const,
  leadership: 10,
  formationId: null,
  role: null
};
const options = [{ id: 'battalion', name: '1st Infantry Battalion', vacancies: 3 }];

it('requires a battalion selection and prevents repeat submissions while assigning', async () => {
  let resolve!: (receipt: { battalionName: string; teamName: string }) => void;
  const service = {
    choices: vi.fn().mockResolvedValue(options),
    assign: vi.fn().mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        })
    )
  };
  const onAssigned = vi.fn();
  const { user } = renderWithUser(
    <AssignPersonDialog
      saved={saved}
      person={person}
      service={service}
      onClose={vi.fn()}
      onAssigned={onAssigned}
      onRefresh={vi.fn()}
    />
  );
  await screen.findByRole('combobox', { name: 'Battalion' });
  expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  await user.selectOptions(screen.getByRole('combobox'), 'battalion');
  await user.click(screen.getByRole('button', { name: 'Submit' }));
  expect(screen.getByRole('button', { name: 'Assigning...' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(service.assign).toHaveBeenCalledOnce();
  expect(service.assign).toHaveBeenCalledWith(saved, 'p', 'battalion');
  resolve({ battalionName: '1st Infantry Battalion', teamName: 'Team A' });
  await waitFor(() => expect(onAssigned).toHaveBeenCalledOnce());
});

it('explains an empty list and supports cancelling without an assignment', async () => {
  const service = { choices: vi.fn().mockResolvedValue([]), assign: vi.fn() };
  const onClose = vi.fn();
  const { user } = renderWithUser(
    <AssignPersonDialog
      saved={saved}
      person={person}
      service={service}
      onClose={onClose}
      onAssigned={vi.fn()}
      onRefresh={vi.fn()}
    />
  );
  await screen.findByText(/No eligible battalions/);
  expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onClose).toHaveBeenCalledOnce();
  expect(service.assign).not.toHaveBeenCalled();
});

it('retries read failures and refreshes vacancies after a stale submission', async () => {
  const service = {
    choices: vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(options)
      .mockResolvedValue([]),
    assign: vi.fn().mockRejectedValue(new Error('occupied'))
  };
  const refresh = vi.fn();
  const { user } = renderWithUser(
    <AssignPersonDialog
      saved={saved}
      person={person}
      service={service}
      onClose={vi.fn()}
      onAssigned={vi.fn()}
      onRefresh={refresh}
    />
  );
  await screen.findByRole('alert');
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByRole('combobox');
  await user.selectOptions(screen.getByRole('combobox'), 'battalion');
  await user.click(screen.getByRole('button', { name: 'Submit' }));
  await screen.findByText(/Assignment could not be confirmed/);
  await screen.findByText(/No eligible battalions/);
  expect(refresh).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
});
