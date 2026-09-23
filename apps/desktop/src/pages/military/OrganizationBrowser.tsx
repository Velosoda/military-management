import { useCallback, useMemo, useState } from 'react';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import {
  organizationService,
  type OrganizationService,
  type TransferOutcome
} from './organization-service';
import { TransferDialog } from './TransferDialog';
import { ChevronRight, Shield } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { formationKindLabel } from './formation-labels';
import { SoldierTable } from './SoldierTable';
import {
  formationPersonnel,
  searchOrganization,
  type FormationRow,
  type Organization,
  type PersonRow
} from './military-service';

export function OrganizationBrowser({
  data,
  query,
  onAdd,
  saved,
  onRefresh,
  commands = organizationService
}: {
  data: Organization;
  saved: SavedCampaign;
  onRefresh: () => void;
  commands?: OrganizationService;
  query: string;
  onAdd: (person: PersonRow) => void;
}) {
  const [peopleSelected, setPeopleSelected] = useState(new Set<string>());
  const [transferring, setTransferring] = useState(false);
  const addPeople = useCallback(
    (person: PersonRow) => {
      if (peopleSelected.size > 0) {
        setTransferring(true);
        return;
      }
      onAdd(person);
    },
    [peopleSelected, onAdd]
  );
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const [remaining, setRemaining] = useState<TransferOutcome[]>([]);
  const [mutationError, setMutationError] = useState('');
  async function createBattalion() {
    setCreating(true);
    setMutationError('');
    try {
      const created = await commands.create(saved);
      setNotice(`${created.name} created with empty positions.`);
      onRefresh();
    } catch {
      setMutationError(
        'Could not confirm creation. Check the refreshed organization before retrying.'
      );
      onRefresh();
    } finally {
      setCreating(false);
    }
  }
  const togglePerson = useCallback((id: string) => {
    setPeopleSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const [selected, setSelected] = useState<string | null>(null);
  const [awaiting, setAwaiting] = useState(false);
  const [highlighted, setHighlighted] = useState<string>();
  const formations = new Map(data.formations.map((f) => [f.id, f]));
  const current = selected ? formations.get(selected) : undefined;
  const waiting = useMemo(() => data.people.filter((p) => p.formationId === null), [data.people]);
  const children = data.formations.filter((f) => f.parentId === (current?.id ?? null));
  const ancestors: FormationRow[] = [];
  let parent = current;
  while (parent) {
    ancestors.unshift(parent);
    parent = parent.parentId ? formations.get(parent.parentId) : undefined;
  }
  function select(id: string | null, showWaiting = false) {
    setSelected(id);
    setAwaiting(showWaiting);
    setHighlighted(undefined);
  }
  function locate(person: PersonRow) {
    select(person.formationId, person.formationId === null);
    setHighlighted(person.id);
  }
  const militaryName = data.countryName ? `${data.countryName}'s Military` : 'Military';
  const title = current?.name ?? (awaiting ? 'Awaiting Assignment' : militaryName);
  const currentId = current?.id;
  const people = useMemo(
    () => (currentId ? formationPersonnel(data, currentId) : data.people),
    [data, currentId]
  );
  const roster = awaiting ? waiting : people;
  const matches = searchOrganization(data, query);
  const matchingFormations = data.formations.filter((f) =>
    f.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  );
  return (
    <section aria-label="Formation details" className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={creating} onClick={() => void createBattalion()}>
          {creating ? 'Creating...' : 'Create Battalion'}
        </Button>
        <Button
          variant="outline"
          disabled={!peopleSelected.size}
          onClick={() => setTransferring(true)}
        >
          Transfer selected ({peopleSelected.size})
        </Button>
        {peopleSelected.size > 0 && (
          <Button variant="ghost" onClick={() => setPeopleSelected(new Set())}>
            Clear selection
          </Button>
        )}
      </div>
      {notice && <p role="status">{notice}</p>}
      {remaining.length > 0 && (
        <details className="rounded border border-border p-3">
          <summary className="cursor-pointer">Why personnel remained</summary>
          <ul className="mt-2 max-h-60 overflow-y-auto">
            {remaining.map((row) => (
              <li key={row.personId}>
                {row.name}: {row.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
      {mutationError && <p role="alert">{mutationError}</p>}
      {transferring && (
        <TransferDialog
          saved={saved}
          people={[...peopleSelected]}
          battalions={data.formations.filter((f) => f.kind === 'battalion')}
          service={commands}
          onClose={() => setTransferring(false)}
          onTransferred={(rows) => {
            setTransferring(false);
            const moved = rows.filter((r) => r.destinationBilletId !== null);
            setNotice(`${moved.length} transferred; ${rows.length - moved.length} remained.`);
            setRemaining(rows.filter((r) => r.reason !== null));
            setPeopleSelected(
              new Set(rows.filter((r) => r.destinationBilletId === null).map((r) => r.personId))
            );
            onRefresh();
          }}
        />
      )}

      <nav aria-label="Formation breadcrumb" className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => select(null)}>
          {militaryName}
        </Button>
        {ancestors.map((f) => (
          <span key={f.id} className="inline-flex items-center gap-2">
            <ChevronRight size={14} aria-hidden="true" />
            <Button
              variant="outline"
              aria-current={f.id === current?.id ? 'location' : undefined}
              onClick={() => select(f.id)}
            >
              {f.name}
            </Button>
          </span>
        ))}
        {awaiting && <span aria-current="location"> / Awaiting Assignment</span>}
      </nav>
      {query.trim() && (
        <section
          aria-label="Search results"
          className="rounded-lg border border-border bg-panel p-4"
        >
          <h2 className="mb-3 text-base font-semibold">Search results</h2>
          {!matches.people.length && !matchingFormations.length && (
            <p role="status">No matching formations or personnel.</p>
          )}
          <div className="flex max-h-60 flex-wrap gap-2 overflow-y-auto">
            {matchingFormations.map((f) => (
              <Button key={f.id} variant="outline" onClick={() => select(f.id)}>
                Open {f.name}
              </Button>
            ))}
            {matches.people.map((person) => (
              <Button key={person.id} variant="outline" onClick={() => locate(person)}>
                Locate {person.name}
              </Button>
            ))}
          </div>
        </section>
      )}
      <header className="rounded-lg border border-border border-l-4 border-l-primary bg-panel p-5">
        <p className="text-xs tracking-wide text-muted">
          {current ? formationKindLabel(current.kind) : 'Military overview'}
        </p>
        <h2 className="mt-1 text-xl font-semibold">{title}</h2>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <span>
            Personnel: <strong>{roster.length}</strong>
          </span>
          {current && (
            <>
              <span>
                Leader: <strong>{leaderName(current, data)}</strong>
              </span>
              <span>
                Vacancies: <strong>{current.vacancies ?? 'Unknown'}</strong>
              </span>
            </>
          )}
          {!current && !awaiting && (
            <span>
              Top-level formations: <strong>{children.length}</strong>
            </span>
          )}
        </div>
        {current && (
          <p className="mt-3 text-sm text-muted">Formation history is not available yet.</p>
        )}
      </header>
      <section aria-label="Formation choices">
        <h3 className="mb-3 font-semibold">{current ? 'Subformations' : 'Top-level formations'}</h3>
        <div
          tabIndex={0}
          role="region"
          aria-label="Formation cards"
          className="grid max-h-[30rem] gap-3 overflow-y-auto rounded p-1 focus-visible:outline-2 focus-visible:outline-primary sm:grid-cols-2 xl:grid-cols-3"
        >
          {!awaiting &&
            children.map((f) => (
              <FormationCard key={f.id} formation={f} data={data} onSelect={() => select(f.id)} />
            ))}
          <button
            type="button"
            aria-pressed={awaiting}
            onClick={() => select(null, true)}
            className="group cursor-pointer rounded-lg border border-dashed border-border border-t-2 border-t-primary bg-panel p-4 text-left transition-colors hover:border-primary hover:bg-selected focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-selected"
          >
            <span className="flex items-center justify-between gap-3">
              <span className="font-semibold">Awaiting Assignment</span>
              <ChevronRight size={18} aria-hidden="true" />
            </span>
            <span className="mt-3 block text-sm">{waiting.length} people without a formation</span>
            <span className="mt-4 block text-sm font-medium text-primary-highlight group-hover:underline">
              View personnel
            </span>
          </button>
        </div>
        {current && !children.length && (
          <p className="text-sm text-muted">No subordinate formations.</p>
        )}
        {!data.formations.length && !data.people.length && (
          <p role="status">No matching formations or personnel.</p>
        )}
      </section>
      <section aria-label="Personnel roster" className="min-w-0 border-t border-border pt-5">
        <h3 className="font-semibold">Personnel ({roster.length})</h3>
        <p className="mb-3 text-sm text-muted">
          Everyone in this view, including subordinate formations. Click an enlisted row to select
          it; use its Info button to open the personnel record.
        </p>
        {highlighted && (
          <p role="status" className="mb-3">
            Located {roster.find((p) => p.id === highlighted)?.name} in {title}.
          </p>
        )}
        <SoldierTable
          selected={peopleSelected}
          onToggle={togglePerson}
          people={roster}
          caption={`${title} personnel`}
          highlighted={highlighted}
          onAdd={addPeople}
        />
      </section>
    </section>
  );
}
function leaderName(formation: FormationRow, data: Organization) {
  if (!formation.leaderId) return 'Unassigned';
  return data.people.find((p) => p.id === formation.leaderId)?.name ?? 'Record unavailable';
}
function FormationCard({
  formation: f,
  data,
  onSelect
}: {
  formation: FormationRow;
  data: Organization;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Open ${f.name}`}
      onClick={onSelect}
      className="group cursor-pointer rounded-lg border border-border border-t-2 border-t-primary bg-panel p-4 text-left transition-colors hover:border-primary hover:bg-selected focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="flex items-center justify-between gap-3">
        <Shield size={18} className="text-primary-highlight" aria-hidden="true" />
        <span className="flex-1 text-xs tracking-wide text-muted">
          {formationKindLabel(f.kind)}
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </span>
      <span className="mt-2 block text-base font-semibold">{f.name}</span>
      <span className="mt-3 block text-sm">
        {f.assigned} / {f.slots ?? 'Unknown'} personnel
      </span>
      <span className="mt-1 block text-sm text-muted">Leader: {leaderName(f, data)}</span>
      <span className="mt-1 block text-sm text-muted">{f.vacancies ?? 'Unknown'} vacancies</span>
      <span className="mt-4 block text-sm font-medium text-primary-highlight group-hover:underline">
        View formation
      </span>
    </button>
  );
}
