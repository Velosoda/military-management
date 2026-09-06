import { useId, useState } from 'react';
import { DataTable, type GameColumnDef } from '../shared/data-table';
import { StatusBadge, type StatusTone } from '../shared/status-badge';

export type OngoingWork = {
  id: string;
  title: string;
  category: string;
  owner: string;
  status: { label: string; tone: StatusTone };
  timing: string;
};

const columns: GameColumnDef<OngoingWork>[] = [
  { accessorKey: 'title', header: 'Activity' },
  { accessorKey: 'category', header: 'Type' },
  { accessorKey: 'owner', header: 'Responsible' },
  { id: 'status', header: 'Status', cell: ({ row }) => <StatusBadge {...row.original.status} /> },
  { accessorKey: 'timing', header: 'Timing', enableSorting: false }
];
const getRowId = (row: OngoingWork) => row.id;

export function WorkQueue({ items }: { items: OngoingWork[] }) {
  const filterId = useId();
  const [selectedCategory, setSelectedCategory] = useState('');
  const categories = [...new Set(items.map((item) => item.category))];
  const category = categories.includes(selectedCategory) ? selectedCategory : '';
  const visible = category ? items.filter((item) => item.category === category) : items;
  return (
    <section aria-label="Ongoing work" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg">Ongoing work</h2>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor={filterId}>Activity type</label>
          <select
            id={filterId}
            value={category}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className="rounded border border-border bg-panel-raised p-2 text-foreground"
          >
            <option value="">All activity</option>
            {categories.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>
      <DataTable
        caption={`${visible.length} of ${items.length} ongoing activities`}
        rows={visible}
        columns={columns}
        getRowId={getRowId}
        emptyMessage="No ongoing work."
      />
    </section>
  );
}
