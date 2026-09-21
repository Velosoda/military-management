import { useEffect, useMemo, useState } from 'react';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { PersonnelRoster } from './PersonnelRoster';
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
  service = searchPersonnel,
  backHref,
  backLabel
}: {
  saved: SavedCampaign;
  hash: string;
  service?: PersonnelService;
  backHref?: string;
  backLabel?: string;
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
      backHref={backHref}
      backLabel={backLabel}
    />
  );
}
function PersonnelContent({
  saved,
  query,
  personId,
  backHref,
  backLabel,
  service
}: {
  saved: SavedCampaign;
  query: RosterQuery;
  personId?: string;
  service: PersonnelService;
  backHref?: string;
  backLabel?: string;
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
        if (!current) return;
        setData(result);
        setPending(false);
      },
      () => {
        if (!current) return;
        setPending(false);
        setError('Could not load personnel. Check the save and filters, then try again.');
      }
    );
    return () => {
      current = false;
    };
  }, [saved, query, personId, service, retry]);
  const navigate = (next: RosterQuery) => {
    window.location.hash = rosterHash(next);
  };
  return (
    <div className="grid gap-5">
      {personId ? (
        <a className="text-primary-highlight underline" href={backHref ?? rosterHash(query)}>
          {backLabel ?? 'Back to personnel'}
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
      <PersonnelResults
        data={data}
        error={error}
        personId={personId}
        pending={pending}
        query={query}
        navigate={navigate}
      />
    </div>
  );
}

function PersonnelResults({
  data,
  error,
  personId,
  pending,
  query,
  navigate
}: {
  data: PersonnelPageData | undefined;
  error: string;
  personId: string | undefined;
  pending: boolean;
  query: RosterQuery;
  navigate: (query: RosterQuery) => void;
}) {
  if (!data && error) return null;
  if (!data) return <p role="status">Loading personnel...</p>;
  if (!personId)
    return <PersonnelRoster data={data} pending={pending} query={query} navigate={navigate} />;

  const person = data.people[0];
  if (!person) return <p role="status">Person not found in your country's records.</p>;
  return (
    <PersonDetail person={person} gameTime={data.gameTimeMinutes} countries={data.countryNames} />
  );
}
