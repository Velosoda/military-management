// @vitest-environment jsdom
import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithUser } from '../../test/render';
import { createCampaign, generateRecruit } from '../../../../../packages/domain/src/index';
import { useRouteHash } from '../../app/use-route';
import { PersonnelPage } from './PersonnelPage';
import { PersonDetail } from './PersonDetail';
import {
  defaultRosterQuery,
  rosterHash,
  type PersonnelPageData,
  type PersonnelService
} from './personnel-service';
const saved = {
  fileName: 'campaign-test.sqlite',
  campaign: createCampaign({
    id: 'campaign',
    name: 'Test',
    seed: 42n,
    schemaVersion: 5,
    simulationVersion: 'simulation-v1'
  })
};
const person = generateRecruit(
  {
    id: 'person-1',
    campaignId: 'campaign',
    countryId: 'home',
    citizenshipCountryId: 'home',
    name: 'Alex Morgan',
    birthDay: 5000,
    careerTrack: 'enlisted',
    rankId: 'recruit',
    joinedAt: 18400000
  },
  42n
);
const data: PersonnelPageData = {
  people: [person],
  gameTimeMinutes: 18408960,
  countryNames: { home: 'Home country' },
  hasMore: false
};
function Harness({ service }: { service: PersonnelService }) {
  const hash = useRouteHash();
  return <PersonnelPage saved={saved} hash={hash} service={service} />;
}
beforeEach(() => {
  window.location.hash = rosterHash(defaultRosterQuery);
});
describe('Personnel roster and records', () => {
  it('keeps applied filters, sorting and page when opening a name and going back', async () => {
    const query = {
      ...defaultRosterQuery,
      sort: 'leadership',
      descending: true,
      page: 1,
      filters: [{ kind: 'nameContains' as const, value: 'Alex' }]
    };
    window.location.hash = rosterHash(query);
    const service = vi.fn<PersonnelService>().mockResolvedValue(data);
    const { user } = renderWithUser(<Harness service={service} />);
    await user.click(await screen.findByRole('link', { name: 'Alex Morgan' }));
    expect(await screen.findByRole('heading', { name: 'Health Report' })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Career' })).toHaveTextContent(
      'Assignments, certificates and career history are not available yet.'
    );
    await user.click(screen.getByRole('link', { name: 'Back to personnel' }));
    await screen.findByRole('table');
    expect(screen.getByLabelText('Name contains')).toHaveValue('Alex');
    expect(screen.getByRole('columnheader', { name: 'Leadership' })).toHaveAttribute(
      'aria-sort',
      'descending'
    );
    expect(screen.getByText('Page 2')).toBeVisible();
    expect(service).toHaveBeenLastCalledWith(saved, query);
  });
  it('applies a numeric filter and opens the record by clicking its row', async () => {
    const service = vi.fn<PersonnelService>().mockResolvedValue(data);
    const { user } = renderWithUser(<Harness service={service} />);
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: 'Add filter' }));
    await user.type(screen.getByLabelText('Minimum'), '20');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    await waitFor(() =>
      expect(service).toHaveBeenLastCalledWith(
        saved,
        expect.objectContaining({
          page: 0,
          filters: [{ kind: 'range', field: 'leadership', min: 20, max: null }]
        })
      )
    );
    const row = (await screen.findByRole('link', { name: 'Alex Morgan' })).closest('tr')!;
    await user.click(within(row).getByText('recruit'));
    await screen.findByRole('heading', { name: 'Identity' });
  });
  it('shows errors with retry, empty results and unavailable records', async () => {
    const service = vi
      .fn<PersonnelService>()
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValue({ ...data, people: [] });
    const { user } = renderWithUser(<Harness service={service} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load personnel');
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(/No personnel match/)).toBeVisible();
    await act(async () => {
      window.location.hash = rosterHash(defaultRosterQuery, 'missing');
    });
    expect(await screen.findByText(/Person not found/)).toBeVisible();
  });
  it('ignores stale requests after campaign replacement', async () => {
    let resolve!: (value: PersonnelPageData) => void;
    const service = vi
      .fn<PersonnelService>()
      .mockImplementationOnce(
        () =>
          new Promise((done) => {
            resolve = done;
          })
      )
      .mockResolvedValue({ ...data, people: [] });
    const { rerender } = renderWithUser(
      <PersonnelPage saved={saved} hash="#/personnel" service={service} />
    );
    rerender(
      <PersonnelPage
        saved={{ ...saved, fileName: 'campaign-other.sqlite' }}
        hash="#/personnel"
        service={service}
      />
    );
    await screen.findByText(/No personnel match/);
    await act(async () => {
      resolve(data);
    });
    expect(screen.queryByText('Alex Morgan')).not.toBeInTheDocument();
  });
  it('rejects malformed route filters without calling the service', () => {
    const service = vi.fn<PersonnelService>();
    renderWithUser(<PersonnelPage saved={saved} hash="#/personnel?q=invalid" service={service} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid personnel link');
    expect(service).not.toHaveBeenCalled();
  });
});

it('toggles column sorting across the full query, resetting the page and retaining filters', async () => {
  const filters = [{ kind: 'nameContains' as const, value: 'Alex' }];
  window.location.hash = rosterHash({ ...defaultRosterQuery, page: 2, filters });
  const service = vi.fn<PersonnelService>().mockResolvedValue(data);
  const { user } = renderWithUser(<Harness service={service} />);
  for (const descending of [false, true, false]) {
    await user.click(await screen.findByRole('button', { name: 'Leadership' }));
    await waitFor(() =>
      expect(service).toHaveBeenLastCalledWith(saved, {
        filters,
        sort: 'leadership',
        descending,
        page: 0
      })
    );
    await screen.findByRole('table');
  }
  await user.click(screen.getByRole('button', { name: 'Rank' }));
  await waitFor(() =>
    expect(service).toHaveBeenLastCalledWith(
      saved,
      expect.objectContaining({ sort: 'rank_id', descending: false, page: 0 })
    )
  );
});

it.each([18400000, null])(
  'shows recorded death or an explicit unknown in a killed biography (%s)',
  async (deathAt) => {
    const service = vi
      .fn<PersonnelService>()
      .mockResolvedValue({ ...data, people: [{ ...person, healthStatus: 'dead', deathAt }] });
    renderWithUser(
      <PersonnelPage
        saved={saved}
        hash={rosterHash(defaultRosterQuery, person.id)}
        service={service}
      />
    );
    const identity = await screen.findByRole('region', { name: 'Identity' });
    expect(within(identity).getByText('Date of death')).toBeVisible();
    expect(
      within(identity).getByText(deathAt === null ? 'Not recorded' : '25 December 2004')
    ).toBeVisible();
  }
);

it('keeps rows visible through sorting and filtering and ignores superseded responses', async () => {
  const requests: { resolve: (data: PersonnelPageData) => void; reject: (error: Error) => void }[] =
    [];
  const service = vi.fn<PersonnelService>().mockImplementation(
    () =>
      new Promise((resolve, reject) => {
        requests.push({ resolve, reject });
      })
  );
  const { user } = renderWithUser(<Harness service={service} />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading personnel');
  await act(async () => requests[0].resolve(data));
  const table = screen.getByRole('table');
  await user.click(screen.getByRole('button', { name: 'Leadership' }));
  await waitFor(() => expect(requests).toHaveLength(2));
  expect(screen.getByRole('table')).toBe(table);
  expect(screen.queryByText('Loading personnel...')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Alex Morgan' })).toBeVisible();
  await user.type(screen.getByLabelText('Name contains'), 'Taylor');
  await user.click(screen.getByRole('button', { name: 'Apply filters' }));
  await waitFor(() => expect(requests).toHaveLength(3));
  expect(screen.getByRole('table')).toBe(table);
  await act(async () =>
    requests[2].resolve({ ...data, people: [{ ...person, name: 'Taylor Reed' }] })
  );
  await act(async () => requests[1].resolve(data));
  expect(screen.getByRole('link', { name: 'Taylor Reed' })).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Alex Morgan' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Rank' }));
  await waitFor(() => expect(requests).toHaveLength(4));
  await act(async () => requests[3].reject(new Error('Unavailable')));
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Taylor Reed' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(requests).toHaveLength(5));
  expect(screen.queryByText('Loading personnel...')).not.toBeInTheDocument();
  await act(async () => requests[4].resolve({ ...data, people: [] }));
  expect(screen.getByText(/No personnel match/)).toBeVisible();
});

it('does not retain previous rows when opening another campaign', async () => {
  const service = vi
    .fn<PersonnelService>()
    .mockResolvedValueOnce(data)
    .mockImplementation(() => new Promise(() => {}));
  const { rerender } = renderWithUser(
    <PersonnelPage saved={saved} hash="#/personnel" service={service} />
  );
  await screen.findByRole('table');
  rerender(
    <PersonnelPage
      saved={{ ...saved, fileName: 'campaign-other.sqlite' }}
      hash="#/personnel"
      service={service}
    />
  );
  expect(screen.getByRole('status')).toHaveTextContent('Loading personnel');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('shows health independently of retained former service', () => {
  renderWithUser(
    <PersonDetail
      person={{
        ...person,
        militaryService: { ...person.militaryService!, separationReason: 'retired' },
        healthStatus: 'wounded',
        woundSeverity: 'major'
      }}
      gameTime={data.gameTimeMinutes}
      countries={data.countryNames}
    />
  );
  expect(screen.getByRole('region', { name: 'Career' })).toHaveTextContent('retired');
  expect(screen.getByRole('region', { name: 'Health Report' })).toHaveTextContent(
    'Current health: wounded'
  );
  expect(screen.getByRole('region', { name: 'Health Report' })).toHaveTextContent(
    'Active wound: major'
  );
});
it('does not invent military fields for a person without service', () => {
  renderWithUser(
    <PersonDetail
      person={{ ...person, militaryService: null, healthStatus: 'unknown' }}
      gameTime={data.gameTimeMinutes}
      countries={data.countryNames}
    />
  );
  expect(screen.getByText('No military service recorded.')).toBeVisible();
  expect(screen.queryByText('Rank')).not.toBeInTheDocument();
  expect(screen.queryByText('Joined service')).not.toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Health Report' })).toHaveTextContent(
    'Current health: unknown'
  );
});
