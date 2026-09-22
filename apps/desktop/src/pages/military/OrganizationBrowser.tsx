import { useState } from 'react';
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
  onAdd
}: {
  data: Organization;
  query: string;
  onAdd: (person: PersonRow) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [awaiting, setAwaiting] = useState(false);
  const [highlighted, setHighlighted] = useState<string>();
  const formations = new Map(data.formations.map((f) => [f.id, f]));
  const current = selected ? formations.get(selected) : undefined;
  const waiting = data.people.filter((p) => p.formationId === null);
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
  const people = current ? formationPersonnel(data, current.id) : data.people;
  const roster = awaiting ? waiting : people;
  const matches = searchOrganization(data, query);
  const matchingFormations = data.formations.filter((f) =>
    f.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  );
  return (
    <section aria-label="Formation details" className="min-w-0 space-y-5">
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
          Everyone in this view, including subordinate formations. Select a name or row to inspect
          their record.
        </p>
        {highlighted && (
          <p role="status" className="mb-3">
            Located {roster.find((p) => p.id === highlighted)?.name} in {title}.
          </p>
        )}
        <SoldierTable
          people={roster}
          caption={`${title} personnel`}
          highlighted={highlighted}
          onAdd={awaiting ? onAdd : undefined}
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
