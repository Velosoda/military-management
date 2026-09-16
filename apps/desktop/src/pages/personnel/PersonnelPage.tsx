import { useEffect, useMemo, useState } from 'react';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { personAge, type Person } from '../../../../../packages/domain/src/index';
import { DataTable, type GameColumnDef } from '../../components/game/shared/data-table';
import { Button } from '../../components/ui/button';
import { PersonnelFilters } from './PersonnelFilters';
import { PersonDetail } from './PersonDetail';
import {
  defaultRosterQuery,
  readRosterRoute,
  rosterHash,
  searchPersonnel,
  type PersonnelService,
  type PersonnelPageData,
  type RosterQuery
} from './personnel-service';
export function PersonnelPage({
  saved,
  hash,
  service = searchPersonnel
}: {
  saved: SavedCampaign;
  hash: string;
  service?: PersonnelService;
}) {
  // Keep the request dependency stable across response renders; only navigation changes it.
  const route = useMemo(() => {
    try {
      return readRosterRoute(hash);
    } catch {
      return null;
    }
  }, [hash]);
  if (!route) {
    return (
      <div>
        <p role="alert">Invalid personnel link or filters.</p>
        <a href="#/personnel">Reset personnel search</a>
      </div>
    );
  }
  return (
    <PersonnelContent
      key={JSON.stringify([saved.fileName, saved.campaign.id, route.personId ?? null])}
      saved={saved}
      query={route.query}
      personId={route.personId}
      service={service}
    />
  );
}
function PersonnelContent({
  saved,
  query,
  personId,
  service
}: {
  saved: SavedCampaign;
  query: RosterQuery;
  personId?: string;
  service: PersonnelService;
}) {
  const [data, setData] = useState<PersonnelPageData>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    const request = personId
      ? {
          ...defaultRosterQuery,
          filters: [{ kind: 'in' as const, field: 'id', values: [personId] }]
        }
      : query;
    setPending(true);
    setError('');
    service(saved, request).then(
      (result) => {
        if (current) {
          setData(result);
          setPending(false);
        }
      },
      () => {
        if (current) {
          setPending(false);
          setError('Could not load personnel. Check the save and filters, then try again.');
        }
      }
    );
    return () => {
      current = false;
    };
  }, [saved, query, personId, service, retry]);
  const navigate = (next: RosterQuery) => {
    window.location.hash = rosterHash(next);
  };
  const columns: GameColumnDef<Person>[] = [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => (
        <a className="text-primary-highlight underline" href={rosterHash(query, row.original.id)}>
          {row.original.name}
        </a>
      )
    },
    { id: 'rank_id', accessorKey: 'rankId', header: 'Rank' },
    { id: 'career_track', accessorKey: 'careerTrack', header: 'Career' },
    {
      id: 'age',
      header: 'Age',
      cell: ({ row }) => (data ? personAge(row.original, data.gameTimeMinutes) : '')
    },
    { accessorKey: 'status', header: 'Status' },
    {
      id: 'leadership',
      header: 'Leadership',
      cell: ({ row }) => row.original.attributes.leadership
    }
  ];
  return (
    <div className="grid gap-5">
      {personId ? (
        <a className="text-primary-highlight underline" href={rosterHash(query)}>
          Back to personnel
        </a>
      ) : (
        <>
          <p className="text-muted">People who serve or have served your country.</p>
          <PersonnelFilters
            key={JSON.stringify(query.filters)}
            query={query}
            countries={data?.countryNames ?? {}}
            onApply={(filters) => navigate({ ...query, filters, page: 0 })}
          />
        </>
      )}
      {error && (
        <div>
          <p role="alert">
            {error}
            {data ? ' Previous results are still shown.' : ''}
          </p>
          <Button variant="outline" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </Button>
        </div>
      )}
      {!data ? (
        !error && <p role="status">Loading personnel...</p>
      ) : personId ? (
        data.people[0] ? (
          <PersonDetail
            person={data.people[0]}
            gameTime={data.gameTimeMinutes}
            countries={data.countryNames}
          />
        ) : (
          <p role="status">Person not found in your country's records.</p>
        )
      ) : (
        <div className="grid gap-5" aria-busy={pending} aria-label="Personnel results">
          <DataTable
            caption={`Personnel - page ${query.page + 1}`}
            rows={data.people}
            columns={columns}
            remoteSort={{
              column: query.sort,
              descending: query.descending,
              onChange: (sort, descending) => navigate({ ...query, sort, descending, page: 0 })
            }}
            getRowId={(p) => p.id}
            emptyMessage="No personnel match these filters. This campaign may not have personnel yet."
            onRowClick={(p) => {
              window.location.hash = rosterHash(query, p.id);
            }}
          />
          <nav aria-label="Personnel pages" className="flex items-center gap-3">
            <Button
              variant="outline"
              disabled={pending || query.page === 0}
              onClick={() => navigate({ ...query, page: query.page - 1 })}
            >
              Previous page
            </Button>
            <span>Page {query.page + 1}</span>
            <Button
              variant="outline"
              disabled={pending || !data.hasMore || query.page >= 40000}
              onClick={() => navigate({ ...query, page: query.page + 1 })}
            >
              Next page
            </Button>
          </nav>
        </div>
      )}
    </div>
  );
}
