import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { PersonnelPage } from '../personnel/PersonnelPage';
import { defaultRosterQuery, rosterHash } from '../personnel/personnel-service';
import { Button } from '../../components/ui/button';
import {
  readMilitary,
  MilitaryResponseError,
  type MilitaryService,
  type Organization,
  type PersonRow
} from './military-service';
import { OrganizationTree } from './OrganizationTree';
import { AssignPersonDialog } from './AssignPersonDialog';
import { assignmentService, type AssignmentService } from './assignment-service';

export function MilitaryPage({
  saved,
  hash,
  service = readMilitary,
  assignments = assignmentService
}: {
  saved: SavedCampaign;
  hash: string;
  service?: MilitaryService;
  assignments?: AssignmentService;
}) {
  const [data, setData] = useState<Organization>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState<PersonRow>();
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(new Set<string>());
  const [searchClosed, setSearchClosed] = useState(new Set<string>());
  const tree = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const lastAddedPerson = useRef<string>();
  const origin = useRef<{ scroll: number; href: string }>();
  const personId = new URLSearchParams(hash.split('?')[1]).get('person');
  useLayoutEffect(() => {
    if (adding) {
      lastAddedPerson.current = adding.id;
      return;
    }
    if (!lastAddedPerson.current) return;
    const button = Array.from(
      tree.current?.querySelectorAll<HTMLButtonElement>('button[data-add-person]') ?? []
    ).find((element) => element.dataset.addPerson === lastAddedPerson.current);
    (button ?? searchInput.current)?.focus({ preventScroll: true });
    lastAddedPerson.current = undefined;
  }, [adding]);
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
          if (clicked.closest('button')) return;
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
            ref={searchInput}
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
        {message && <p role="status">{message}</p>}
        {!data && !error && <p role="status">Loading military organization…</p>}
        {data && (
          <OrganizationTree
            data={data}
            query={query}
            open={(id) => (query.trim() ? !searchClosed.has(id) : expanded.has(id))}
            toggle={toggle}
            onAdd={setAdding}
          />
        )}
      </div>
      {adding && (
        <AssignPersonDialog
          key={adding.id}
          saved={saved}
          person={adding}
          service={assignments}
          onClose={() => setAdding(undefined)}
          onRefresh={() => setAttempt((n) => n + 1)}
          onAssigned={(receipt) => {
            setMessage(
              `${adding.name} assigned to ${receipt.teamName} in ${receipt.battalionName}.`
            );
            setAdding(undefined);
            setData(undefined);
            setAttempt((n) => n + 1);
          }}
        />
      )}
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
