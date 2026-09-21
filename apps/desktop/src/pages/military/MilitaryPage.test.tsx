// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderWithUser } from '../../test/render';
import { createCampaign } from '../../../../../packages/domain/src';
import { MilitaryPage } from './MilitaryPage';
import { searchOrganization, type Organization } from './military-service';

const saved = {
  fileName: 'campaign.sqlite',
  campaign: createCampaign({
    id: 'campaign',
    name: 'Test',
    seed: 1n,
    schemaVersion: 10,
    simulationVersion: 'simulation-v1'
  })
};
const data: Organization = {
  formations: [
    {
      id: 'root',
      parentId: null,
      name: 'Alpha Company',
      kind: 'company',
      leaderId: null,
      assigned: 1,
      slots: 9,
      vacancies: 8
    },
    {
      id: 'child',
      parentId: 'root',
      name: 'First Squad',
      kind: 'squad',
      leaderId: 'alex',
      assigned: 1,
      slots: 9,
      vacancies: 8
    }
  ],
  people: [
    {
      id: 'alex',
      name: 'Alex Morgan',
      rank: 'sergeant',
      career: 'enlisted',
      age: 28,
      status: 'available',
      leadership: 65,
      formationId: 'child',
      role: 'squad_leader'
    },
    {
      id: 'sam',
      name: 'Sam Waiting',
      rank: 'recruit',
      career: 'enlisted',
      age: 18,
      status: 'available',
      leadership: 4,
      formationId: null,
      role: null
    }
  ]
};
it('searches each character without refetching and reveals matching ancestor paths', async () => {
  const service = vi.fn().mockResolvedValue(data);
  const { user } = renderWithUser(
    <MilitaryPage saved={saved} hash="#/military" service={service} />
  );
  await screen.findByRole('button', { name: /Alpha Company/ });
  expect(screen.queryByRole('button', { name: /First Squad/ })).not.toBeInTheDocument();
  await user.type(screen.getByRole('searchbox'), 'Alex');
  expect(screen.getByRole('link', { name: 'Alex Morgan' })).toBeVisible();
  expect(screen.getByRole('button', { name: /Alpha Company/ })).toHaveAttribute(
    'aria-expanded',
    'true'
  );
  expect(screen.queryByRole('link', { name: 'Sam Waiting' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Awaiting Assignment/ })).toHaveTextContent('1 people');
  expect(
    within(screen.getByRole('table', { name: 'First Squad personnel' })).getByRole('columnheader', {
      name: /Leadership/
    })
  ).toBeVisible();
  expect(screen.getByRole('row', { name: /Alex Morgan/ })).toHaveTextContent('65');
  expect(service).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: /First Squad/ }));
  expect(screen.queryByRole('link', { name: 'Alex Morgan' })).not.toBeInTheDocument();
  await user.clear(screen.getByRole('searchbox'));
  await user.click(screen.getByRole('button', { name: /Awaiting Assignment/ }));
  expect(screen.getByRole('link', { name: 'Sam Waiting' })).toBeVisible();
});
it('keeps the awaiting group for an empty military and can recover from errors', async () => {
  const service = vi
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ formations: [], people: [] });
  const { user } = renderWithUser(
    <MilitaryPage saved={saved} hash="#/military" service={service} />
  );
  await screen.findByRole('alert');
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByRole('button', { name: /Awaiting Assignment/ });
  expect(screen.getByText('No matching formations or personnel.')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
});
it('ignores a stale save response after switching campaigns', async () => {
  let resolve!: (value: Organization) => void;
  const service = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<Organization>((done) => {
          resolve = done;
        })
    )
    .mockResolvedValue({ formations: [], people: [] });
  const view = renderWithUser(<MilitaryPage saved={saved} hash="#/military" service={service} />);
  view.rerender(
    <MilitaryPage
      saved={{ ...saved, fileName: 'another.sqlite' }}
      hash="#/military"
      service={service}
    />
  );
  await screen.findByRole('button', { name: /Awaiting Assignment/ });
  resolve(data);
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /Alpha Company/ })).not.toBeInTheDocument()
  );
});
it('keeps true staffing totals while deriving search matches', () => {
  const matches = searchOrganization(data, 'MORGAN');
  expect([...matches.visible]).toEqual(['child', 'root']);
  expect(matches.people.map((p) => p.id)).toEqual(['alex']);
  expect(data.formations[0].vacancies).toBe(8);
  expect(searchOrganization(data, 'nobody').visible.size).toBe(0);
});
