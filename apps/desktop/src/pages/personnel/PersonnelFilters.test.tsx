// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithUser } from '../../test/render';
import { PersonnelFilters } from './PersonnelFilters';
import { defaultRosterQuery } from './personnel-service';
describe('Personnel filter input', () => {
  it('creates category alternatives and clears even unapplied input', async () => {
    const apply = vi.fn();
    const { user } = renderWithUser(
      <PersonnelFilters query={defaultRosterQuery} onApply={apply} />
    );
    await user.type(screen.getByLabelText('Name contains'), 'Alex');
    await user.click(screen.getByRole('button', { name: 'Add filter' }));
    await user.selectOptions(screen.getByLabelText('Field'), 'status');
    await user.click(screen.getByRole('checkbox', { name: 'available' }));
    await user.click(screen.getByRole('checkbox', { name: 'retired' }));
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(apply).toHaveBeenLastCalledWith([
      { kind: 'nameContains', value: 'Alex' },
      { kind: 'in', field: 'status', values: ['available', 'retired'] }
    ]);
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(apply).toHaveBeenLastCalledWith([]);
    expect(screen.getByLabelText('Name contains')).toHaveValue('');
    expect(screen.queryByLabelText('Field')).not.toBeInTheDocument();
  });
  it('includes the whole selected end day for service dates and only the day for birthdays', async () => {
    const apply = vi.fn();
    const { user } = renderWithUser(
      <PersonnelFilters query={defaultRosterQuery} onApply={apply} />
    );
    await user.click(screen.getByRole('button', { name: 'Add filter' }));
    await user.selectOptions(screen.getByLabelText('Field'), 'joined_at');
    await user.type(screen.getByLabelText('Minimum'), '2005-01-01');
    await user.type(screen.getByLabelText('Maximum'), '2005-01-02');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(apply).toHaveBeenLastCalledWith([
      { kind: 'range', field: 'joined_at', min: 18408960, max: 18411839 }
    ]);
    await user.selectOptions(screen.getByLabelText('Field'), 'birth_day');
    expect(screen.getByLabelText('Minimum')).toHaveValue('');
    await user.type(screen.getByLabelText('Minimum'), '2005-01-01');
    await user.type(screen.getByLabelText('Maximum'), '2005-01-02');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(apply).toHaveBeenLastCalledWith([
      { kind: 'range', field: 'birth_day', min: 12784, max: 12785 }
    ]);
  });
  it('rejects empty or reversed ranges and supports no-active-wound without a value', async () => {
    const apply = vi.fn();
    const { user } = renderWithUser(
      <PersonnelFilters query={defaultRosterQuery} onApply={apply} />
    );
    await user.click(screen.getByRole('button', { name: 'Add filter' }));
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('valid range');
    expect(apply).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Minimum'), '60');
    await user.type(screen.getByLabelText('Maximum'), '40');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(apply).not.toHaveBeenCalled();
    await user.selectOptions(screen.getByLabelText('Field'), 'noActiveWound');
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(apply).toHaveBeenLastCalledWith([{ kind: 'noActiveWound' }]);
    await user.click(screen.getByRole('button', { name: 'Remove filter 1' }));
    expect(screen.queryByLabelText('Field')).not.toBeInTheDocument();
  });
});

it('restricts attributes to whole numbers from zero to one hundred', async () => {
  const apply = vi.fn();
  const { user } = renderWithUser(<PersonnelFilters query={defaultRosterQuery} onApply={apply} />);
  await user.click(screen.getByRole('button', { name: 'Add filter' }));
  const minimum = screen.getByLabelText('Minimum');
  for (const value of ['101', '-1', '1.5']) {
    await user.clear(minimum);
    await user.type(minimum, value);
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    expect(minimum).toBeInvalid();
    expect(apply).not.toHaveBeenCalled();
  }
  await user.clear(minimum);
  await user.type(minimum, '0');
  await user.type(screen.getByLabelText('Maximum'), '100');
  await user.click(screen.getByRole('button', { name: 'Apply filters' }));
  expect(apply).toHaveBeenCalledWith([{ kind: 'range', field: 'leadership', min: 0, max: 100 }]);
});
it('uses country names and clears stale values when the field changes', async () => {
  const apply = vi.fn();
  const { user } = renderWithUser(
    <PersonnelFilters
      query={defaultRosterQuery}
      countries={{ home: 'Home country' }}
      onApply={apply}
    />
  );
  await user.click(screen.getByRole('button', { name: 'Add filter' }));
  await user.selectOptions(screen.getByLabelText('Field'), 'citizenship_country_id');
  await user.click(screen.getByRole('checkbox', { name: 'Home country' }));
  await user.click(screen.getByRole('button', { name: 'Apply filters' }));
  expect(apply).toHaveBeenLastCalledWith([
    { kind: 'in', field: 'citizenship_country_id', values: ['home'] }
  ]);
  apply.mockClear();
  await user.selectOptions(screen.getByLabelText('Field'), 'status');
  await user.click(screen.getByRole('button', { name: 'Apply filters' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Status needs a value');
  expect(apply).not.toHaveBeenCalled();
});
