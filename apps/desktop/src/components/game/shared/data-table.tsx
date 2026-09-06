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
  caption: string;
  rows: T[];
  columns: GameColumnDef<T>[];
  getRowId: (row: T) => string;
  emptyMessage: string;
};

// A small headless-table adapter. Filtering/actions belong to its consumers.
export function DataTable<T extends RowData>({
  caption,
  rows,
  columns,
  getRowId,
  emptyMessage
}: DataTableProps<T>) {
  const table = useTable({ features, data: rows, columns, getRowId });
  return (
    <div className="max-w-full overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <caption className="p-3 text-left text-muted">{caption}</caption>
        <thead className="bg-panel-raised">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const SortIcon =
                  sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown;
                return (
                  <th
                    key={header.id}
                    scope="col"
                    className="px-3 py-2"
                    aria-sort={
                      header.column.getCanSort()
                        ? sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : 'none'
                        : undefined
                    }
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={header.column.getToggleSortingHandler()}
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
            <tr key={row.id} className="border-t border-border">
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-3 py-3 align-top">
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
