import type { InboxView } from '../../app/inbox-view';
import type { SavedCampaign } from '../../../../../packages/application/src/create-campaign';
import { campaignDate } from '../campaign/campaign-date';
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
  onOpenReport,
  saved
}: {
  inbox: InboxView;
  onOpenReport: (id: string) => void;
  saved?: SavedCampaign;
}) {
  return (
    <div className="flex flex-col gap-8">
      <InboxSummary
        reports={inbox.reports}
        intervalLabel={inbox.intervalLabel}
        onOpenReport={onOpenReport}
      />
      <MilitarySummary
        metrics={
          saved
            ? unavailableMetrics.map((metric) => ({
                ...metric,
                detail: 'No military records available'
              }))
            : unavailableMetrics
        }
        asOf={
          saved
            ? campaignDate(saved.campaign.gameTimeMinutes)
            : 'Load a campaign to view military totals.'
        }
      />
      <section aria-labelledby="home-work">
        <h2 id="home-work" className="text-lg">
          Ongoing work
        </h2>
        <p className="mt-2 text-muted">
          {saved
            ? 'No ongoing work to display.'
            : 'Orders, procurement, projects, and training will appear when a campaign is loaded.'}
        </p>
      </section>
      <section aria-labelledby="home-branches">
        <h2 id="home-branches" className="text-lg">
          Military branches
        </h2>
        <p className="mt-2 text-muted">
          {saved
            ? 'No military branches to display.'
            : 'Branch summaries are unavailable until a campaign is loaded.'}
        </p>
        <a href="#/military" className="mt-3 inline-block text-primary-highlight underline">
          Go to Military
        </a>
      </section>
    </div>
  );
}
