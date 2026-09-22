import { useLayoutEffect, useRef } from 'react';
import { DataTable } from '../../components/game/shared/data-table';
import { Button } from '../../components/ui/button';
import { personnelColumns } from '../personnel/personnel-columns';
import { type PersonRow } from './military-service';

export function SoldierTable({
  people,
  caption,
  onAdd,
  highlighted
}: {
  people: PersonRow[];
  caption: string;
  onAdd?: (person: PersonRow) => void;
  highlighted?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!highlighted) return;
    const row = container.current?.querySelector<HTMLTableRowElement>('tr[aria-current="true"]');
    row?.scrollIntoView?.({ block: 'nearest' });
    row?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
  }, [highlighted]);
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
    <div ref={container}>
      <DataTable
        highlightedRowId={highlighted}
        caption={caption}
        rows={people}
        columns={columns}
        getRowId={(person) => person.id}
        emptyMessage="No matching personnel."
        onRowClick={(person) => {
          window.location.hash = href(person.id);
        }}
      />
    </div>
  );
}
