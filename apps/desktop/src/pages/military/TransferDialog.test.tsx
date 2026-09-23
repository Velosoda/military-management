// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderWithUser } from '../../test/render';
import { createCampaign } from '../../../../../packages/domain/src';
import { TransferDialog } from './TransferDialog';
const saved = {
  fileName: 'campaign.sqlite',
  campaign: createCampaign({
    id: 'c',
    name: 'Test',
    seed: 1n,
    schemaVersion: 12,
    simulationVersion: 'simulation-v1'
  })
};
const battalions = [
  {
    id: 'b',
    name: 'Battalion',
    kind: 'battalion',
    parentId: null,
    leaderId: null,
    assigned: 0,
    slots: 2,
    vacancies: 2
  }
];
const plan = [
  {
    personId: 'a',
    name: 'Able',
    expectedBilletId: 'old',
    destinationBilletId: 'new',
    reason: null
  },
  {
    personId: 'b',
    name: 'Baker',
    expectedBilletId: null,
    destinationBilletId: null,
    reason: 'No compatible vacancy'
  }
];
it('previews partial results before confirmation and reports those left behind', async () => {
  const service = {
    create: vi.fn(),
    preview: vi.fn().mockResolvedValue(plan),
    transfer: vi.fn().mockResolvedValue([plan[0]])
  };
  const onTransferred = vi.fn();
  const { user } = renderWithUser(
    <TransferDialog
      saved={saved}
      people={['a', 'b']}
      battalions={battalions}
      service={service}
      onClose={vi.fn()}
      onTransferred={onTransferred}
    />
  );
  expect(screen.getByRole('button', { name: 'Confirm transfers' })).toBeDisabled();
  await user.selectOptions(screen.getByRole('combobox'), 'b');
  await user.click(screen.getByRole('button', { name: 'Preview transfers' }));
  await screen.findByText('1 will transfer; 1 will remain.');
  expect(service.transfer).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Confirm transfers' }));
  expect(service.transfer).toHaveBeenCalledWith(saved, 'b', plan);
  expect(onTransferred).toHaveBeenCalledWith([plan[1], plan[0]]);
});
it('requires another preview after an uncertain submission and preserves the dialog', async () => {
  const service = {
    create: vi.fn(),
    preview: vi.fn().mockResolvedValue(plan),
    transfer: vi.fn().mockRejectedValue(new Error('failed'))
  };
  const onTransferred = vi.fn();
  const { user } = renderWithUser(
    <TransferDialog
      saved={saved}
      people={['a', 'b']}
      battalions={battalions}
      service={service}
      onClose={vi.fn()}
      onTransferred={onTransferred}
    />
  );
  await user.selectOptions(screen.getByRole('combobox'), 'b');
  await user.click(screen.getByRole('button', { name: 'Preview transfers' }));
  await screen.findByText('1 will transfer; 1 will remain.');
  await user.click(screen.getByRole('button', { name: 'Confirm transfers' }));
  await screen.findByRole('alert');
  expect(screen.getByRole('button', { name: 'Confirm transfers' })).toBeDisabled();
  expect(onTransferred).not.toHaveBeenCalled();
});
