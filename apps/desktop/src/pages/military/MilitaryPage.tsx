import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { PersonnelPage } from '../personnel/PersonnelPage';
import { defaultRosterQuery, rosterHash } from '../personnel/personnel-service';
import { Button } from '../../components/ui/button';
import {
  readMilitary,
  MilitaryResponseError,
  type MilitaryService,
  type Organization
} from './military-service';
import { OrganizationTree } from './OrganizationTree';

export function MilitaryPage({
  saved,
  hash,
  service = readMilitary
}: {
  saved: SavedCampaign;
  hash: string;
  service?: MilitaryService;
}) {
  const [data, setData] = useState<Organization>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(new Set<string>());
  const [searchClosed, setSearchClosed] = useState(new Set<string>());
  const tree = useRef<HTMLDivElement>(null);
  const origin = useRef<{ scroll: number; href: string }>();
  const personId = new URLSearchParams(hash.split('?')[1]).get('person');
  useEffect(() => {
    let current = true;
    setError('');
    service(saved).then(
      (next) => {
        if (current) setData(next);
      },
      (failure: unknown) => {
        if (current)
          setError(
            failure instanceof MilitaryResponseError
              ? failure.message
              : 'Could not load military organization.'
          );
      }
    );
    return () => {
      current = false;
    };
  }, [saved, service, attempt]);
  useLayoutEffect(() => {
    if (personId || !origin.current) return;
    const main = tree.current?.closest('main');
    const link = Array.from(tree.current?.querySelectorAll<HTMLAnchorElement>('a') ?? []).find(
      (element) => element.getAttribute('href') === origin.current?.href
    );
    link?.focus({ preventScroll: true });
    if (main) main.scrollTop = origin.current.scroll;
  }, [personId]);
  function toggle(id: string) {
    const update = (previous: Set<string>) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    };
    if (query.trim()) setSearchClosed(update);
    else setExpanded(update);
  }
  return (
    <>
      <div
        ref={tree}
        hidden={Boolean(personId)}
        onClickCapture={(event) => {
          const clicked = event.target as HTMLElement;
          const target =
            clicked.closest<HTMLAnchorElement>('a[href^="#/military?person="]') ??
            clicked
              .closest('tr')
              ?.querySelector<HTMLAnchorElement>('a[href^="#/military?person="]');
          if (target)
            origin.current = {
              href: target.getAttribute('href') ?? '',
              scroll: tree.current?.closest('main')?.scrollTop ?? 0
            };
        }}
      >
        <label className="grid gap-2">
          Search formations or personnel
          <input
            className="rounded border border-border bg-surface p-2"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchClosed(new Set());
            }}
          />
        </label>
        <p className="my-3 text-muted">
          Staffing reflects assigned positions, not combat readiness. Equipment and location are not
          available yet.
        </p>
        {error && (
          <div>
            <p role="alert">{error}</p>
            <Button onClick={() => setAttempt((n) => n + 1)}>Retry</Button>
          </div>
        )}
        {!data && !error && <p role="status">Loading military organization…</p>}
        {data && (
          <OrganizationTree
            data={data}
            query={query}
            open={(id) => (query.trim() ? !searchClosed.has(id) : expanded.has(id))}
            toggle={toggle}
          />
        )}
      </div>
      {personId && (
        <PersonnelPage
          saved={saved}
          hash={rosterHash(defaultRosterQuery, personId)}
          backHref="#/military"
          backLabel="Back to Military Organization"
        />
      )}
    </>
  );
}
