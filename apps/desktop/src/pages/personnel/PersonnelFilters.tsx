import { useFieldArray, useForm } from 'react-hook-form';
import { Button } from '../../components/ui/button';
import type { PersonnelFilter, RosterQuery } from './personnel-service';
const categoryChoices: Record<string, string[]> = {
  status: ['available', 'wounded', 'recovering', 'retired', 'discharged', 'killed'],
  career_track: ['enlisted', 'officer'],
  training_stage: ['recruit', 'qualified'],
  wound_severity: ['minor', 'major', 'severe']
};
function numericMaximum(field: string) {
  return field === 'age' ? 600000 : field === 'experience' ? Number.MAX_SAFE_INTEGER : 100;
}
const fields: Record<string, { label: string; type: 'category' | 'number' | 'date' }> = {
  id: { label: 'Person ID', type: 'category' },
  status: { label: 'Status', type: 'category' },
  career_track: { label: 'Career track', type: 'category' },
  rank_id: { label: 'Rank', type: 'category' },
  training_stage: { label: 'Training stage', type: 'category' },
  country_id: { label: 'Serving country', type: 'category' },
  citizenship_country_id: { label: 'Citizenship country', type: 'category' },
  wound_severity: { label: 'Wound severity', type: 'category' },
  age: { label: 'Age', type: 'number' },
  experience: { label: 'Experience', type: 'number' },
  marksmanship: { label: 'Marksmanship', type: 'number' },
  fieldcraft: { label: 'Fieldcraft', type: 'number' },
  fitness: { label: 'Fitness', type: 'number' },
  discipline: { label: 'Discipline', type: 'number' },
  technical: { label: 'Technical', type: 'number' },
  leadership: { label: 'Leadership', type: 'number' },
  birth_day: { label: 'Birth date', type: 'date' },
  joined_at: { label: 'Joined service', type: 'date' },
  created_at: { label: 'Record created', type: 'date' },
  updated_at: { label: 'Record updated', type: 'date' }
};
type FilterInput = { field: string; value: string; min: string; max: string };
function displayBound(field: string, value: number | null) {
  if (value === null) return '';
  return fields[field]?.type === 'date'
    ? new Date(value * (field === 'birth_day' ? 86400000 : 60000)).toISOString().slice(0, 10)
    : String(value);
}
function toInput(f: PersonnelFilter): FilterInput[] {
  if (f.kind === 'in') return [{ field: f.field, value: f.values.join(', '), min: '', max: '' }];
  if (f.kind === 'range')
    return [
      {
        field: f.field,
        value: '',
        min: displayBound(f.field, f.min),
        max: displayBound(f.field, f.max)
      }
    ];
  if (f.kind === 'noActiveWound') return [{ field: 'noActiveWound', value: '', min: '', max: '' }];
  return [];
}
export function PersonnelFilters({
  query,
  countries = {},
  onApply
}: {
  query: RosterQuery;
  countries?: Record<string, string>;
  onApply: (filters: PersonnelFilter[]) => void;
}) {
  const {
    register,
    control,
    watch,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: {
      name: query.filters.find((f) => f.kind === 'nameContains')?.value ?? '',
      filters: query.filters.flatMap(toInput)
    }
  });
  const { fields: rows, append, remove } = useFieldArray({ control, name: 'filters' });
  const current = watch('filters');
  const choicesFor = (field: string) =>
    field === 'country_id' || field === 'citizenship_country_id'
      ? Object.keys(countries)
      : categoryChoices[field];
  const input = 'rounded border border-border bg-background p-2 text-foreground';
  return (
    <form
      className="grid gap-3 rounded-lg border border-border p-4"
      onSubmit={handleSubmit((data) => {
        try {
          const validText = (value: string) =>
            !value.includes('\0') && new TextEncoder().encode(value).length <= 1024;
          if (!validText(data.name))
            throw new Error('Name must be at most 1024 bytes without NUL.');
          const filters: PersonnelFilter[] = data.name.trim()
            ? [{ kind: 'nameContains', value: data.name.trim() }]
            : [];
          for (const row of data.filters) {
            if (row.field === 'noActiveWound') {
              filters.push({ kind: 'noActiveWound' });
              continue;
            }
            const field = fields[row.field];
            if (!field) throw new Error('Choose a supported field.');
            if (field.type === 'category') {
              const values = row.value
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean);
              if (!values.length) throw new Error(`${field.label} needs a value.`);
              const choices = choicesFor(row.field);
              if (
                values.length > 32 ||
                values.some((v) => !validText(v) || (choices && !choices.includes(v)))
              )
                throw new Error(`${field.label} needs valid choices (at most 32).`);
              filters.push({ kind: 'in', field: row.field, values: [...new Set(values)] });
            } else {
              const bound = (text: string, upper: boolean) => {
                if (!text) return null;
                const n =
                  field.type === 'date'
                    ? Date.parse(`${text}T00:00:00Z`) /
                        (row.field === 'birth_day' ? 86400000 : 60000) +
                      (upper && row.field !== 'birth_day' ? 1439 : 0)
                    : Number(text);
                if (!Number.isSafeInteger(n))
                  throw new Error(`${field.label} needs a valid value.`);
                if (field.type === 'number' && (n < 0 || n > numericMaximum(row.field)))
                  throw new Error(
                    `${field.label} must be between 0 and ${numericMaximum(row.field)}.`
                  );
                return n;
              };
              const min = bound(row.min, false),
                max = bound(row.max, true);
              if ((min === null && max === null) || (min !== null && max !== null && min > max))
                throw new Error(`${field.label} needs a valid range.`);
              filters.push({ kind: 'range', field: row.field, min, max });
            }
          }
          onApply(filters);
        } catch (e) {
          setError('root', { message: String(e) });
        }
      })}
    >
      <label className="grid gap-1">
        Name contains
        <input className={input} maxLength={1024} {...register('name')} />
      </label>
      {rows.map((row, i) => (
        <fieldset key={row.id} className="flex flex-wrap items-end gap-3">
          <legend className="sr-only">Filter {i + 1}</legend>
          <label className="grid gap-1">
            Field
            <select
              className={input}
              {...register(`filters.${i}.field`, {
                onChange: () => {
                  setValue(`filters.${i}.value`, '');
                  setValue(`filters.${i}.min`, '');
                  setValue(`filters.${i}.max`, '');
                }
              })}
            >
              {Object.entries(fields).map(([id, f]) => (
                <option key={id} value={id}>
                  {f.label}
                </option>
              ))}
              <option value="noActiveWound">No active wound</option>
            </select>
          </label>
          {current[i]?.field !== 'noActiveWound' &&
            (fields[current[i]?.field]?.type === 'category' ? (
              choicesFor(current[i].field) ? (
                <fieldset className="flex flex-wrap gap-3">
                  <legend className="mb-1 text-sm">
                    Choose {fields[current[i].field].label.toLowerCase()} (one or more)
                  </legend>
                  {choicesFor(current[i].field)?.map((value) => (
                    <label key={value} className="flex items-center gap-1 capitalize">
                      <input
                        type="checkbox"
                        checked={current[i].value
                          .split(',')
                          .map((v) => v.trim())
                          .includes(value)}
                        onChange={(event) => {
                          const selected = current[i].value
                            .split(',')
                            .map((v) => v.trim())
                            .filter(Boolean);
                          setValue(
                            `filters.${i}.value`,
                            (event.target.checked
                              ? [...selected, value]
                              : selected.filter((v) => v !== value)
                            ).join(',')
                          );
                        }}
                      />
                      {countries[value] ?? value}
                    </label>
                  ))}
                  {choicesFor(current[i].field)?.length === 0 && (
                    <p>No country choices available yet.</p>
                  )}
                </fieldset>
              ) : (
                <label className="grid gap-1">
                  Exact IDs (comma separated)
                  <input className={input} maxLength={1024} {...register(`filters.${i}.value`)} />
                </label>
              )
            ) : (
              <>
                <label className="grid gap-1">
                  Minimum
                  <input
                    className={input}
                    type={fields[current[i]?.field]?.type === 'date' ? 'date' : 'number'}
                    min={fields[current[i]?.field]?.type === 'number' ? 0 : undefined}
                    max={
                      fields[current[i]?.field]?.type === 'number'
                        ? numericMaximum(current[i].field)
                        : undefined
                    }
                    step={1}
                    {...register(`filters.${i}.min`)}
                  />
                </label>
                <label className="grid gap-1">
                  Maximum
                  <input
                    className={input}
                    type={fields[current[i]?.field]?.type === 'date' ? 'date' : 'number'}
                    min={fields[current[i]?.field]?.type === 'number' ? 0 : undefined}
                    max={
                      fields[current[i]?.field]?.type === 'number'
                        ? numericMaximum(current[i].field)
                        : undefined
                    }
                    step={1}
                    {...register(`filters.${i}.max`)}
                  />
                </label>
              </>
            ))}
          <Button
            variant="outline"
            type="button"
            aria-label={`Remove filter ${i + 1}`}
            onClick={() => remove(i)}
          >
            Remove
          </Button>
        </fieldset>
      ))}
      <p className="text-sm text-muted">
        All filters must match. Multiple choices within a filter match any selected value. Ranges
        include both ends; leave one end blank for an open range. Attributes use whole numbers from
        0 to 100.
      </p>
      {errors.root && <p role="alert">{errors.root.message}</p>}
      <div className="flex gap-2">
        <Button
          variant="outline"
          type="button"
          disabled={rows.length >= 15}
          onClick={() => append({ field: 'leadership', value: '', min: '', max: '' })}
        >
          Add filter
        </Button>
        <Button type="submit">Apply filters</Button>
        <Button
          variant="outline"
          type="button"
          onClick={() => {
            reset({ name: '', filters: [] });
            onApply([]);
          }}
        >
          Clear filters
        </Button>
      </div>
    </form>
  );
}
