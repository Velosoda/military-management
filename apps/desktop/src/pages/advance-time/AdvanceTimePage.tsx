import { useEffect, useRef } from 'react';
import { Button } from '../../components/ui/button';
import { campaignDate } from '../campaign/campaign-date';
import type { Campaign } from '../../../../../packages/domain/src/index';

export function AdvanceTimePage({
  campaign,
  ticks,
  running,
  stopping,
  error,
  onStop,
  onContinue
}: {
  campaign: Campaign;
  ticks: number;
  running: boolean;
  stopping: boolean;
  error: string;
  onStop: () => void;
  onContinue: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    document.title = 'Advance Time — Military Management';
  }, []);
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 p-6 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 ref={heading} tabIndex={-1} className="text-3xl outline-none">
          Advance Time
        </h1>
        <Button variant="outline" onClick={onStop} disabled={stopping}>
          {stopping ? 'Stopping…' : running ? 'Stop' : 'Return Home'}
        </Button>
      </div>
      <p role="status">
        {stopping
          ? 'Finishing the current step before returning Home.'
          : running
            ? 'Time is advancing.'
            : error
              ? 'Advancement stopped.'
              : 'Advancement complete.'}
      </p>
      {error && (
        <p role="alert" className="rounded-lg border border-danger p-4 text-danger">
          {error}
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <section
          aria-labelledby="clock-heading"
          className="rounded-xl border border-border bg-panel p-6"
        >
          <h2 id="clock-heading" className="text-xl">
            Last confirmed campaign time
          </h2>
          <p className="my-4 text-2xl" data-testid="campaign-time">
            {campaignDate(campaign.gameTimeMinutes)}
          </p>
          <progress aria-label="Advancement progress" className="w-full" value={ticks} max={96} />
          <p className="mt-2 text-muted">{ticks * 15} minutes advanced</p>
        </section>
        <section
          aria-labelledby="overview-heading"
          className="rounded-xl border border-border bg-panel p-6"
        >
          <h2 id="overview-heading" className="text-xl">
            Campaign overview
          </h2>
          <p className="mt-4">{campaign.name}</p>
          <p className="mt-2 text-muted">No activity reports are available yet.</p>
        </section>
      </div>
      {!running && !error && (
        <Button className="self-start" onClick={onContinue}>
          Continue advancing
        </Button>
      )}
      {error && (
        <p className="text-muted">
          Return Home and reload the campaign before continuing if the saved time could not be
          confirmed.
        </p>
      )}
    </main>
  );
}
