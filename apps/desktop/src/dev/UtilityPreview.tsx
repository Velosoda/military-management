import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  createSortedRowModel,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef
} from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import {
  previewLabelSchema,
  sampleRows,
  usePreviewPreferences,
  type PreviewLabel,
  type SampleRow
} from './utility-fixture';

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns
});
const columns: ColumnDef<typeof features, SampleRow>[] = [
  { accessorKey: 'label', header: 'Label' },
  { accessorKey: 'value', header: 'Value' }
];

function DensityControl() {
  const compact = usePreviewPreferences((state) => state.compact);
  const setCompact = usePreviewPreferences((state) => state.setCompact);
  return (
    <Button variant="outline" aria-pressed={compact} onClick={() => setCompact(!compact)}>
      Compact rows
    </Button>
  );
}

function SampleTable() {
  const compact = usePreviewPreferences((state) => state.compact);
  const table = useTable({ features, columns, data: sampleRows, getRowId: (row) => row.id });
  return (
    <table className="w-full text-left text-sm" data-density={compact ? 'compact' : 'comfortable'}>
      <caption className="pb-2 text-left text-muted">
        Synthetic values — {compact ? 'compact' : 'comfortable'} rows
      </caption>
      <thead>
        {table.getHeaderGroups().map((group) => (
          <tr key={group.id}>
            {group.headers.map((header) => (
              <th
                key={header.id}
                scope="col"
                aria-sort={
                  header.column.getIsSorted() === 'asc'
                    ? 'ascending'
                    : header.column.getIsSorted() === 'desc'
                      ? 'descending'
                      : 'none'
                }
              >
                <Button variant="ghost" onClick={header.column.getToggleSortingHandler()}>
                  <table.FlexRender header={header} />
                  {header.column.getIsSorted() === 'asc'
                    ? ' ↑'
                    : header.column.getIsSorted() === 'desc'
                      ? ' ↓'
                      : ''}
                </Button>
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id} className="border-t border-border">
            {row.getAllCells().map((cell) => (
              <td key={cell.id} className={compact ? 'px-3 py-1' : 'px-3 py-3'}>
                <table.FlexRender cell={cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function UtilityPreview() {
  const [submittedLabel, setSubmittedLabel] = useState('None');
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors }
  } = useForm<PreviewLabel>({ defaultValues: { label: '' } });
  const submit = handleSubmit((values) => {
    const result = previewLabelSchema.safeParse(values);
    if (!result.success) {
      setError(
        'label',
        { type: 'validate', message: result.error.issues[0].message },
        { shouldFocus: true }
      );
      return;
    }
    setSubmittedLabel(result.data.label);
  });
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <h1 className="text-2xl">Frontend utility preview</h1>
      <form onSubmit={submit} noValidate className="flex flex-col items-start gap-2">
        <label htmlFor="preview-label">Preview label</label>
        <input
          id="preview-label"
          {...register('label')}
          aria-invalid={Boolean(errors.label)}
          aria-describedby={errors.label ? 'label-error' : undefined}
          className="w-full rounded-md border border-border bg-panel p-2 text-foreground focus-visible:outline-primary-highlight"
        />
        {errors.label && (
          <p id="label-error" role="alert" className="text-danger">
            {errors.label.message}
          </p>
        )}
        <Button type="submit">Validate label</Button>
        <output aria-live="polite">Accepted label: {submittedLabel}</output>
      </form>
      <section aria-label="Shared UI preference" className="flex flex-col items-start gap-3">
        <DensityControl />
        <SampleTable />
      </section>
      <figure>
        <figcaption className="mb-2 text-sm text-muted">
          Synthetic values chart — the same values are available in the table above.
        </figcaption>
        <LineChart
          responsive
          style={{ width: '100%', height: 240 }}
          data={sampleRows}
          accessibilityLayer
          title="Synthetic values"
          desc="Alpha 30, Bravo 10, Charlie 20."
        >
          <XAxis dataKey="label" stroke="var(--muted)" />
          <YAxis stroke="var(--muted)" width={40} />
          <Line
            dataKey="value"
            stroke="var(--primary-highlight)"
            strokeWidth={2}
            isAnimationActive={false}
          />
        </LineChart>
      </figure>
    </main>
  );
}
