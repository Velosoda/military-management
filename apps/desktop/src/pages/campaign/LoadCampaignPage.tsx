import { useEffect, useState } from 'react';
import type { CampaignUiService } from '../../app/campaign-ui-service';
import type { CampaignFileEntry } from '../../../../../packages/application/src/campaign-session';
import { Button } from '../../components/ui/button';
import { CampaignFrame } from './CampaignFrame';
import { campaignDate } from './campaign-date';

export function LoadCampaignPage({
  service,
  onLoad,
  onBack,
  busy,
  error
}: {
  service: CampaignUiService;
  onLoad: (fileName: string) => Promise<void>;
  onBack: () => void;
  busy: boolean;
  error: string;
}) {
  const [catalog, setCatalog] = useState<{
    entries: CampaignFileEntry[];
    error: string;
    loading: boolean;
  }>({ entries: [], error: '', loading: true });
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let current = true;
    setCatalog({ entries: [], error: '', loading: true });
    service
      .list()
      .then((entries) => {
        if (current) setCatalog({ entries, error: '', loading: false });
      })
      .catch((failure) => {
        if (current) setCatalog({ entries: [], error: String(failure), loading: false });
      });
    return () => {
      current = false;
    };
  }, [service, refresh]);
  return (
    <CampaignFrame title="Load Campaign" onBack={onBack} busy={busy}>
      <p className="mb-5 text-muted">Continue a campaign saved on this computer.</p>
      <Button
        variant="outline"
        disabled={busy || catalog.loading}
        onClick={() => setRefresh((value) => value + 1)}
      >
        Refresh saves
      </Button>
      {catalog.loading && (
        <p role="status" className="mt-5">
          Finding saved campaigns…
        </p>
      )}
      {catalog.error && (
        <p role="alert" className="mt-5 text-danger">
          {catalog.error}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 text-danger">
          {error}
        </p>
      )}
      {!catalog.loading && !catalog.error && catalog.entries.length === 0 && (
        <p className="mt-5">No saved campaigns yet. Return to the title screen to create one.</p>
      )}
      <div className="mt-5 grid gap-4">
        {catalog.entries.map((entry) => (
          <article
            key={entry.fileName}
            className="rounded-xl border border-border bg-background p-5"
            aria-label={entry.fileName}
          >
            {entry.status === 'available' ? (
              <>
                <h2 className="mb-2 text-xl">{entry.campaign.name}</h2>
                <p>{campaignDate(entry.campaign.gameTimeMinutes)}</p>
                <p className="mt-1 text-sm text-muted">Seed: {entry.campaign.seed.toString()}</p>
                <p className="mt-2 break-all text-xs text-muted">{entry.fileName}</p>
                <Button
                  className="mt-4"
                  disabled={busy}
                  onClick={() => void onLoad(entry.fileName)}
                >
                  Load {entry.campaign.name}
                </Button>
              </>
            ) : (
              <>
                <h2 className="mb-2 break-all text-base">{entry.fileName}</h2>
                <p className="text-danger">{entry.error}</p>
                <p className="mt-2 text-sm text-muted">This save cannot be loaded.</p>
              </>
            )}
          </article>
        ))}
      </div>
    </CampaignFrame>
  );
}
