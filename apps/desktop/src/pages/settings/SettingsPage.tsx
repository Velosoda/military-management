import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { campaignDate } from '../campaign/campaign-date';
import { Button } from '../../components/ui/button';

export function SettingsPage({
  onTitle,
  busy,
  saved,
  onSave,
  message,
  error
}: {
  onTitle: () => void;
  busy: boolean;
  saved?: SavedCampaign;
  onSave?: () => void;
  message: string;
  error: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      {saved && (
        <section
          aria-label="Current campaign"
          className="rounded-xl border border-border bg-panel p-5"
        >
          <h2 className="mb-2 text-xl">{saved.campaign.name}</h2>
          <p>{campaignDate(saved.campaign.gameTimeMinutes)}</p>
          <p className="mt-1 text-sm text-muted">Seed: {saved.campaign.seed.toString()}</p>
          <p className="mt-2 break-all text-xs text-muted">{saved.fileName}</p>
          <Button className="mt-4" disabled={busy || !onSave} onClick={onSave}>
            {busy ? 'Saving…' : 'Save'}
          </Button>
          {message && (
            <p role="status" className="mt-3 text-success">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-danger">
              {error}
            </p>
          )}
        </section>
      )}
      <section className="rounded-lg border border-border bg-panel p-6">
        <p className="mb-4 text-sm text-muted">
          Return to the title screen to load another campaign or exit the application.
        </p>
        <Button variant="outline" disabled={busy} onClick={onTitle}>
          Quit to title screen
        </Button>
      </section>
    </div>
  );
}
