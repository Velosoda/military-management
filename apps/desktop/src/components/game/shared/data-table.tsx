import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import {
  createSortedRowModel,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData
} from '@tanstack/react-table';
import { Button } from '../../ui/button';

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns
});
export type GameColumnDef<T extends RowData> = ColumnDef<typeof features, T>;

type DataTableProps<T extends RowData> = {
  highlightedRowId?: string;
  selectedRowIds?: ReadonlySet<string>;
  caption: string;
  rows: T[];
  columns: GameColumnDef<T>[];
  getRowId: (row: T) => string;
  emptyMessage: string;
  onRowClick?: (row: T) => void;
  remoteSort?: {
    column: string;
    descending: boolean;
    onChange: (column: string, descending: boolean) => void;
  };
};

// A small headless-table adapter. Filtering/actions belong to its consumers.
export function DataTable<T extends RowData>({
  highlightedRowId,
  selectedRowIds,
  caption,
  rows,
  columns,
  getRowId,
  emptyMessage,
  onRowClick,
  remoteSort
}: DataTableProps<T>) {
  const table = useTable({ features, data: rows, columns, getRowId, manualSorting: !!remoteSort });
  return (
    <div className="max-w-full overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <caption className="p-3 text-left text-muted">{caption}</caption>
        <thead className="bg-panel-raised">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const canSort = remoteSort
                  ? header.column.columnDef.enableSorting !== false
                  : header.column.getCanSort();
                const sorted = remoteSort
                  ? remoteSort.column === header.column.id
                    ? remoteSort.descending
                      ? 'desc'
                      : 'asc'
                    : false
                  : header.column.getIsSorted();
                const SortIcon =
                  sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown;
                return (
                  <th
                    key={header.id}
                    scope="col"
                    className="px-3 py-2 text-left"
                    aria-sort={
                      canSort
                        ? sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : 'none'
                        : undefined
                    }
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-start border-0 px-0 text-left"
                        onClick={
                          remoteSort
                            ? () => remoteSort.onChange(header.column.id, sorted === 'asc')
                            : header.column.getToggleSortingHandler()
                        }
                      >
                        <table.FlexRender header={header} />
                        <SortIcon size={16} aria-hidden="true" focusable="false" />
                      </Button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              data-selected={selectedRowIds?.has(row.id) || undefined}
              aria-current={row.id === highlightedRowId ? 'true' : undefined}
              className={`border-t border-border aria-current:bg-selected data-[selected=true]:bg-selected ${onRowClick ? 'cursor-pointer hover:bg-panel-raised' : ''}`}
              onClick={(event) => {
                if (
                  !(event.target instanceof Element) ||
                  !event.target.closest('a, button, input, select')
                )
                  onRowClick?.(row.original);
              }}
            >
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-3 py-3 text-left align-top">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="p-4 text-muted">
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
