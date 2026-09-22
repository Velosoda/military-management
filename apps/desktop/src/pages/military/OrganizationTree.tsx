import { DataTable } from '../../components/game/shared/data-table';
import { Button } from '../../components/ui/button';
import { personnelColumns } from '../personnel/personnel-columns';
import {
  searchOrganization,
  type FormationRow,
  type Organization,
  type PersonRow
} from './military-service';

export function OrganizationTree({
  data,
  query,
  open,
  toggle,
  onAdd
}: {
  data: Organization;
  query: string;
  open: (id: string) => boolean;
  toggle: (id: string) => void;
  onAdd: (person: PersonRow) => void;
}) {
  const result = searchOrganization(data, query);
  const children = new Map<string | null, FormationRow[]>();
  for (const f of data.formations) {
    if (!result.visible.has(f.id)) continue;
    const list = children.get(f.parentId) ?? [];
    list.push(f);
    children.set(f.parentId, list);
  }
  const personnel = new Map<string | null, PersonRow[]>();
  for (const person of result.people) {
    const list = personnel.get(person.formationId) ?? [];
    list.push(person);
    personnel.set(person.formationId, list);
  }
  const names = new Map(data.people.map((person) => [person.id, person.name]));
  function row(f: FormationRow) {
    const expanded = open('formation:' + f.id);
    const leader = f.leaderId ? (names.get(f.leaderId) ?? 'Record unavailable') : 'Unassigned';
    return (
      <li key={f.id} className="my-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => toggle('formation:' + f.id)}
          className="flex w-full flex-wrap gap-x-5 gap-y-1 rounded border border-border p-3 text-left hover:bg-surface-raised focus-visible:outline-2"
        >
          <span>
            {expanded ? '▾' : '▸'} {f.name}
          </span>
          <span>Leader: {leader}</span>
          <span>
            {f.assigned} / {f.slots ?? 'Unknown'} personnel
          </span>
          <span>{f.vacancies ?? 'Unknown'} vacancies</span>
        </button>
        {expanded && (
          <ul className="ml-4 border-l border-border pl-3" aria-label={`${f.name} members`}>
            {!!personnel.get(f.id)?.length && (
              <li>
                <SoldierTable people={personnel.get(f.id) ?? []} caption={`${f.name} personnel`} />
              </li>
            )}
            {(children.get(f.id) ?? []).map(row)}
            {!personnel.get(f.id)?.length && !children.get(f.id)?.length && (
              <li className="p-3 text-muted">No matching personnel or subordinate formations.</li>
            )}
          </ul>
        )}
      </li>
    );
  }
  const waiting = personnel.get(null) ?? [];
  const waitingTotal = data.people.filter((person) => person.formationId === null).length;
  return (
    <>
      {!result.visible.size && !waiting.length && (
        <p role="status">No matching formations or personnel.</p>
      )}
      <ul aria-label="Formation hierarchy">{(children.get(null) ?? []).map(row)}</ul>
      <section className="mt-4" aria-label="Awaiting Assignment">
        <h2>
          <button
            type="button"
            aria-expanded={open('group:awaiting')}
            onClick={() => toggle('group:awaiting')}
            className="w-full rounded border border-border p-3 text-left"
          >
            {open('group:awaiting') ? '▾' : '▸'} Awaiting Assignment — {waitingTotal} people
          </button>
        </h2>
        {open('group:awaiting') && (
          <ul className="pl-4">
            <li>
              <SoldierTable
                people={waiting}
                caption="Awaiting Assignment personnel"
                onAdd={onAdd}
              />
            </li>
            {!waiting.length && <li>No matching personnel awaiting assignment.</li>}
          </ul>
        )}
      </section>
    </>
  );
}
function SoldierTable({
  people,
  caption,
  onAdd
}: {
  people: PersonRow[];
  caption: string;
  onAdd?: (person: PersonRow) => void;
}) {
  const href = (id: string) => `#/military?person=${encodeURIComponent(id)}`;
  const columns = personnelColumns<PersonRow>((person) => person, href);
  if (onAdd)
    columns.push({
      id: 'actions',
      header: 'Assignment',
      enableSorting: false,
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label={`Add ${row.original.name}`}
          data-add-person={row.original.id}
          onClick={() => onAdd(row.original)}
        >
          Add
        </Button>
      )
    });
  return (
    <DataTable
      caption={caption}
      rows={people}
      columns={columns}
      getRowId={(person) => person.id}
      emptyMessage="No matching personnel."
      onRowClick={(person) => {
        window.location.hash = href(person.id);
      }}
    />
  );
}
