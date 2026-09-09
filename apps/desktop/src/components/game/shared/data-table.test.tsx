// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithUser } from '@/test/render';
import { DataTable, type GameColumnDef } from './data-table';

type Equipment = { id: string; name: string; quantity: number };
const columns: GameColumnDef<Equipment>[] = [
  { accessorKey: 'name', header: 'Equipment' },
  { accessorKey: 'quantity', header: 'Quantity', enableSorting: false }
];
const rows = [
  { id: 'radio', name: 'Radio', quantity: 10 },
  { id: 'ambulance', name: 'Ambulance', quantity: 2 }
];

describe('ENV-04-T02 table interaction', () => {
  it('sorts rows in both directions and exposes the sort state accessibly', async () => {
    const { user } = renderWithUser(
      <DataTable
        caption="Equipment totals"
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        emptyMessage="No equipment."
      />
    );
    const table = screen.getByRole('table', { name: 'Equipment totals' });
    const names = () =>
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0].textContent);
    const sort = screen.getByRole('button', { name: 'Equipment' });
    await user.click(sort);
    expect(names()).toEqual(['Ambulance', 'Radio']);
    expect(screen.getByRole('columnheader', { name: 'Equipment' })).toHaveAttribute(
      'aria-sort',
      'ascending'
    );
    await user.keyboard('{Enter}');
    expect(names()).toEqual(['Radio', 'Ambulance']);
    expect(screen.getByRole('columnheader', { name: 'Equipment' })).toHaveAttribute(
      'aria-sort',
      'descending'
    );
    expect(screen.queryByRole('button', { name: 'Quantity' })).not.toBeInTheDocument();
  });
});
