import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { Info, Plus } from 'lucide-react';
import { DataTable } from '../../components/game/shared/data-table';
import { Button } from '../../components/ui/button';
import { personnelColumns } from '../personnel/personnel-columns';
import { type PersonRow } from './military-service';

const SelectionContext = createContext<ReadonlySet<string> | undefined>(undefined);
const AssignmentContext = createContext<((person: PersonRow) => void) | undefined>(undefined);
function assignmentUnavailable(person: PersonRow): string | undefined {
  if (person.career !== 'enlisted') return 'Officer appointments are not supported by this action.';
  if (person.healthStatus !== 'healthy') return 'Only healthy personnel can be assigned.';
  if (person.formationId !== null)
    return 'Already assigned. Select this soldier to transfer them to another battalion.';
  return undefined;
}
function AssignButton({ person }: { person: PersonRow }) {
  const onAdd = useContext(AssignmentContext);
  const selected = useContext(SelectionContext);
  let unavailable: string | undefined;
  if (!onAdd) unavailable = 'Assignments are unavailable in this view.';
  else if (!selected?.size) unavailable = assignmentUnavailable(person);
  const actionDescription = selected?.size
    ? `Assign ${selected.size} selected personnel to a battalion`
    : `Assign ${person.name} to a battalion`;
  const description = unavailable ?? actionDescription;
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="size-9 p-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
      aria-label={`Add ${person.name}`}
      aria-description={description}
      aria-disabled={Boolean(unavailable)}
      title={description}
      data-add-person={person.id}
      onClick={() => {
        if (!unavailable) onAdd?.(person);
      }}
    >
      <Plus size={18} aria-hidden="true" />
    </Button>
  );
}
const personHref = (id: string) => `#/military?person=${encodeURIComponent(id)}`;

function SelectionCheckbox({
  person,
  onToggle
}: {
  person: PersonRow;
  onToggle: (id: string) => void;
}) {
  const selected = useContext(SelectionContext);
  return (
    <input
      type="checkbox"
      className="size-5 cursor-pointer accent-primary disabled:cursor-not-allowed"
      aria-label={`Select ${person.name}`}
      disabled={person.career !== 'enlisted'}
      checked={selected?.has(person.id) ?? false}
      onChange={() => onToggle(person.id)}
    />
  );
}

export function SoldierTable({
  people,
  caption,
  onAdd,
  highlighted,
  selected,
  onToggle
}: {
  people: PersonRow[];
  caption: string;
  onAdd?: (person: PersonRow) => void;
  highlighted?: string;
  selected?: ReadonlySet<string>;
  onToggle?: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!highlighted) return;
    const row = container.current?.querySelector<HTMLTableRowElement>('tr[aria-current="true"]');
    row?.scrollIntoView?.({ block: 'nearest' });
    row?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
  }, [highlighted]);
  // FlexRender treats cell functions as component types. Keep their identities stable
  // across selection changes so controls retain focus instead of being remounted.
  const columns = useMemo(() => {
    const columns = personnelColumns<PersonRow>(
      (person) => ({ ...person, status: person.healthStatus }),
      personHref
    );
    const nameColumn = columns.find((column) => column.id === 'name');
    if (nameColumn) nameColumn.cell = ({ row }) => row.original.name;
    const healthColumn = columns.find((column) => column.id === 'status');
    if (healthColumn) {
      healthColumn.header = 'Health';
      healthColumn.cell = ({ row }) => militaryHealthLabel(row.original.healthStatus);
    }
    if (onToggle)
      columns.unshift({
        id: 'selection',
        header: 'Select',
        enableSorting: false,
        cell: ({ row }) => <SelectionCheckbox person={row.original} onToggle={onToggle} />
      });
    columns.push({
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <AssignButton person={row.original} />
          <a
            href={personHref(row.original.id)}
            aria-label={`View details for ${row.original.name}`}
            title={`View details for ${row.original.name}`}
            className="inline-flex size-9 items-center justify-center rounded border border-border text-primary-highlight transition-colors hover:bg-selected focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Info size={18} aria-hidden="true" />
          </a>
        </div>
      )
    });
    return columns;
  }, [onToggle]);
  return (
    <SelectionContext.Provider value={selected}>
      <AssignmentContext.Provider value={onAdd}>
        <div ref={container}>
          <DataTable
            highlightedRowId={highlighted}
            selectedRowIds={selected}
            caption={caption}
            rows={people}
            columns={columns}
            getRowId={(person) => person.id}
            emptyMessage="No matching personnel."
            onRowClick={(person) => {
              if (person.career === 'enlisted') onToggle?.(person.id);
            }}
          />
        </div>
      </AssignmentContext.Provider>
    </SelectionContext.Provider>
  );
}

function militaryHealthLabel(status: PersonRow['healthStatus']): string {
  switch (status) {
    case 'healthy':
      return 'Healthy';
    case 'wounded':
      return 'Wounded';
    case 'recovering':
      return 'Recovering';
    case 'unknown':
      return 'Unknown';
  }
}
