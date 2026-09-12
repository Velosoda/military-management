import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { CreateCampaignInput } from '../../../../../packages/application/src/create-campaign';
import { Button } from '../../components/ui/button';
import { CampaignFrame } from './CampaignFrame';

const seedSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === '' || (/^\d{1,20}$/.test(value) && BigInt(value) <= 0xffffffffffffffffn),
    'Enter a whole-number seed from 0 to 18446744073709551615, or leave it blank.'
  );

export function NewCampaignPage({
  onCreate,
  onBack,
  busy,
  error
}: {
  onCreate: (input: CreateCampaignInput) => Promise<void>;
  onBack: () => void;
  busy: boolean;
  error: string;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ defaultValues: { name: '', seed: '' } });
  const field =
    'w-full rounded-lg border border-border bg-background p-3 text-foreground focus-visible:outline-2 focus-visible:outline-primary-highlight';
  return (
    <CampaignFrame title="New Campaign" onBack={onBack} busy={busy}>
      <p className="mb-6 text-muted">Your campaign begins on 1 January 2005 at 00:00.</p>
      <form onSubmit={handleSubmit(onCreate)} noValidate>
        <fieldset disabled={busy} className="grid gap-5">
          <div className="grid gap-2">
            <label htmlFor="campaign-name">Campaign name (optional)</label>
            <input
              id="campaign-name"
              className={field}
              placeholder="New Campaign"
              {...register('name')}
              aria-describedby="campaign-name-help"
            />
            <p id="campaign-name-help" className="text-sm text-muted">
              Leave blank to use New Campaign.
            </p>
          </div>
          <div className="grid gap-2">
            <label htmlFor="campaign-seed">Seed (optional)</label>
            <input
              id="campaign-seed"
              className={field}
              inputMode="numeric"
              autoComplete="off"
              {...register('seed', {
                validate: (value) => {
                  const parsed = seedSchema.safeParse(value);
                  return parsed.success || parsed.error.issues[0].message;
                }
              })}
              aria-invalid={Boolean(errors.seed)}
              aria-describedby="campaign-seed-help campaign-seed-error"
            />
            <p id="campaign-seed-help" className="text-sm text-muted">
              Leave blank to generate a seed, or enter one for a reproducible starting setup.
            </p>
            <p
              id="campaign-seed-error"
              role={errors.seed ? 'alert' : undefined}
              className="text-sm text-danger"
            >
              {errors.seed?.message}
            </p>
          </div>
          <Button type="submit" className="justify-self-start" disabled={busy}>
            {busy ? 'Creating…' : 'Create campaign'}
          </Button>
        </fieldset>
      </form>
      {error && (
        <p role="alert" className="mt-5 text-danger">
          {error}
        </p>
      )}
    </CampaignFrame>
  );
}
