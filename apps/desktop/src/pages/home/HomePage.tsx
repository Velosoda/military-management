import type { InboxView } from '../../app/inbox-view';
import { InboxSummary } from '../../components/game/inbox/inbox-summary';
import {
  MilitarySummary,
  type MilitaryMetric
} from '../../components/game/military/military-summary';

const unavailableMetrics: MilitaryMetric[] = ['Personnel', 'Equipment', 'Budget', 'Formations'].map(
  (label) => ({ id: label, label, value: 'Unavailable', detail: 'No campaign loaded' })
);

export function HomePage({
  inbox,
  onOpenReport
}: {
  inbox: InboxView;
  onOpenReport: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-8">
      <InboxSummary
        reports={inbox.reports}
        intervalLabel={inbox.intervalLabel}
        onOpenReport={onOpenReport}
      />
      <MilitarySummary
        metrics={unavailableMetrics}
        asOf="Load a campaign to view military totals."
      />
      <section aria-labelledby="home-work">
        <h2 id="home-work" className="text-lg">
          Ongoing work
        </h2>
        <p className="mt-2 text-muted">
          Orders, procurement, projects, and training will appear when a campaign is loaded.
        </p>
      </section>
      <section aria-labelledby="home-branches">
        <h2 id="home-branches" className="text-lg">
          Military branches
        </h2>
        <p className="mt-2 text-muted">
          Branch summaries are unavailable until a campaign is loaded.
        </p>
        <a href="#/military" className="mt-3 inline-block text-primary-highlight underline">
          Go to Military
        </a>
      </section>
    </div>
  );
}
