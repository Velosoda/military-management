// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderWithUser } from '../../test/render';
import { createCampaign } from '../../../../../packages/domain/src';
import { MilitaryPage } from './MilitaryPage';
import { OrganizationBrowser } from './OrganizationBrowser';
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
  countryName: 'Blue Republic',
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
      healthStatus: 'healthy',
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
      healthStatus: 'healthy',
      leadership: 4,
      formationId: null,
      role: null
    }
  ]
};
it('searches each character without refetching and locates the person in their formation', async () => {
  const service = vi.fn().mockResolvedValue(data);
  const { user } = renderWithUser(
    <MilitaryPage saved={saved} hash="#/military" service={service} />
  );
  await screen.findByRole('button', { name: 'Open Alpha Company' });
  expect(screen.queryByRole('button', { name: /First Squad/ })).not.toBeInTheDocument();
  await user.type(screen.getByRole('searchbox'), 'Alex');
  await user.click(screen.getByRole('button', { name: 'Locate Alex Morgan' }));
  expect(screen.getByRole('link', { name: 'View details for Alex Morgan' })).toBeVisible();
  expect(
    screen.queryByRole('link', { name: 'View details for Sam Waiting' })
  ).not.toBeInTheDocument();
  expect(
    within(screen.getByRole('table', { name: 'First Squad personnel' })).getByRole('columnheader', {
      name: /Leadership/
    })
  ).toBeVisible();
  expect(screen.getByRole('row', { name: /Alex Morgan/ })).toHaveAttribute('aria-current', 'true');
  expect(service).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('link', { name: 'View details for Alex Morgan' })).toBeVisible();
  await user.clear(screen.getByRole('searchbox'));
  await user.click(screen.getByRole('button', { name: "Blue Republic's Military" }));
  await user.click(screen.getByRole('button', { name: /Awaiting Assignment/ }));
  expect(screen.getByRole('link', { name: 'View details for Sam Waiting' })).toBeVisible();
});

it('keeps the awaiting group for an empty military and can recover from errors', async () => {
  const service = vi
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ countryName: 'Blue Republic', formations: [], people: [] });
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
    .mockResolvedValue({ countryName: 'Blue Republic', formations: [], people: [] });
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

it('supports keyboard drill-down and breadcrumb return', async () => {
  const { user } = renderWithUser(
    <MilitaryPage saved={saved} hash="#/military" service={async () => data} />
  );
  const navigator = await screen.findByRole('region', { name: 'Formation choices' });
  const selectCompany = within(navigator).getByRole('button', { name: 'Open Alpha Company' });
  selectCompany.focus();
  await user.keyboard('{Enter}');
  const details = screen.getByRole('region', { name: 'Formation details' });
  expect(within(details).getByRole('heading', { name: 'Alpha Company' })).toBeVisible();
  expect(screen.getByText('Company', { exact: true })).toBeVisible();
  await user.click(within(details).getByRole('button', { name: 'Open First Squad' }));
  expect(within(details).getByRole('link', { name: 'View details for Alex Morgan' })).toBeVisible();
  expect(screen.getByRole('button', { name: /Awaiting Assignment/ })).toBeVisible();
  const breadcrumb = screen.getByRole('navigation', { name: 'Formation breadcrumb' });
  await user.click(within(breadcrumb).getByRole('button', { name: 'Alpha Company' }));
  expect(within(details).getByRole('link', { name: 'View details for Alex Morgan' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: "Blue Republic's Military" }));
  await user.click(screen.getByRole('button', { name: /Awaiting Assignment/ }));
  expect(within(details).getByRole('button', { name: 'Add Sam Waiting' })).toBeVisible();
});

it('narrows the complete formation roster when drilling down and excludes other formations', async () => {
  const army: Organization = {
    countryName: 'Blue Republic',
    formations: [
      ...data.formations,
      { ...data.formations[1], id: 'team', parentId: 'child', name: 'Team A' },
      { ...data.formations[1], id: 'other', parentId: null, name: 'Other Company' }
    ],
    people: [
      ...data.people,
      { ...data.people[0], id: 'direct', name: 'Company Leader', formationId: 'root' },
      { ...data.people[0], id: 'deep', name: 'Team Soldier', formationId: 'team' },
      { ...data.people[0], id: 'outside', name: 'Outside Soldier', formationId: 'other' }
    ]
  };
  const { user } = renderWithUser(
    <MilitaryPage saved={saved} hash="#/military" service={async () => army} />
  );
  const navigator = await screen.findByRole('region', { name: 'Formation choices' });
  await user.click(within(navigator).getByRole('button', { name: 'Open Alpha Company' }));
  const details = screen.getByRole('region', { name: 'Formation details' });
  expect(within(details).getAllByRole('link')).toHaveLength(3);
  expect(
    within(details).getByRole('link', { name: 'View details for Company Leader' })
  ).toBeVisible();
  expect(
    within(details).getByRole('link', { name: 'View details for Team Soldier' })
  ).toBeVisible();
  expect(
    within(details).queryByRole('link', { name: 'View details for Outside Soldier' })
  ).not.toBeInTheDocument();
  expect(
    within(details).queryByRole('link', { name: 'View details for Sam Waiting' })
  ).not.toBeInTheDocument();
  await user.click(within(details).getByRole('button', { name: 'Open First Squad' }));
  expect(within(details).getAllByRole('link')).toHaveLength(2);
  await user.click(within(details).getByRole('button', { name: 'Open Team A' }));
  expect(within(details).getAllByRole('link')).toHaveLength(1);
  expect(
    within(details).getByRole('link', { name: 'View details for Team Soldier' })
  ).toBeVisible();
});

it('toggles an enlisted row without navigation and keeps Info separate from selection', async () => {
  const { user } = renderWithUser(
    <MilitaryPage saved={saved} hash="#/military" service={async () => data} />
  );
  const row = await screen.findByRole('row', { name: /Alex Morgan/ });
  expect(screen.getByRole('columnheader', { name: /Health/ })).toBeVisible();
  expect(within(row).getByRole('cell', { name: 'Healthy' })).toBeVisible();
  const checkbox = () => screen.getByRole('checkbox', { name: 'Select Alex Morgan' });
  await user.click(within(row).getByRole('cell', { name: 'Alex Morgan' }));
  expect(checkbox()).toBeChecked();
  await user.click(within(row).getByRole('cell', { name: 'sergeant' }));
  expect(checkbox()).not.toBeChecked();
  await user.click(checkbox());
  expect(checkbox()).toBeChecked();
  expect(checkbox()).toHaveFocus();
  await user.keyboard(' ');
  expect(checkbox()).not.toBeChecked();
  expect(checkbox()).toHaveFocus();
  expect(within(row).getByRole('link', { name: 'View details for Alex Morgan' })).toHaveAttribute(
    'href',
    '#/military?person=alex'
  );
});

it('uses every selected person when clicking a row assignment action', async () => {
  const preview = vi.fn().mockResolvedValue([]);
  const onAdd = vi.fn();
  const { user } = renderWithUser(
    <OrganizationBrowser
      data={{ ...data, formations: [{ ...data.formations[0], kind: 'battalion' }] }}
      saved={saved}
      query=""
      onRefresh={vi.fn()}
      onAdd={onAdd}
      commands={{ create: vi.fn(), preview, transfer: vi.fn() }}
    />
  );
  await user.click(screen.getByRole('checkbox', { name: 'Select Alex Morgan' }));
  await user.click(screen.getByRole('checkbox', { name: 'Select Sam Waiting' }));
  const add = screen.getByRole('button', { name: 'Add Sam Waiting' });
  expect(add).toHaveAttribute('title', 'Assign 2 selected personnel to a battalion');
  await user.click(add);
  await user.selectOptions(screen.getByRole('combobox', { name: 'Destination battalion' }), 'root');
  await user.click(screen.getByRole('button', { name: 'Preview transfers' }));
  await waitFor(() => expect(preview).toHaveBeenCalledWith(saved, 'root', ['alex', 'sam']));
  expect(onAdd).not.toHaveBeenCalled();
});

it('keeps unavailable assignment actions visible and explains how to transfer', async () => {
  const onAdd = vi.fn();
  const { user } = renderWithUser(
    <OrganizationBrowser data={data} saved={saved} query="" onRefresh={vi.fn()} onAdd={onAdd} />
  );
  const add = screen.getByRole('button', { name: 'Add Alex Morgan' });
  expect(add).toHaveAttribute('aria-disabled', 'true');
  expect(add).toHaveAttribute(
    'title',
    'Already assigned. Select this soldier to transfer them to another battalion.'
  );
  await user.click(add);
  expect(onAdd).not.toHaveBeenCalled();
  expect(screen.getByRole('checkbox', { name: 'Select Alex Morgan' })).not.toBeChecked();
  await user.click(screen.getByRole('checkbox', { name: 'Select Alex Morgan' }));
  expect(add).toHaveAttribute('aria-disabled', 'false');
  expect(add).toHaveAttribute('title', 'Assign 1 selected personnel to a battalion');
});
