import type { InboxView } from '../../app/inbox-view';
import { InboxSummary } from '../../components/game/inbox/inbox-summary';

export function InboxPage({
  inbox,
  onOpenReport
}: {
  inbox: InboxView;
  onOpenReport: (id: string) => void;
}) {
  return (
    <InboxSummary
      reports={inbox.reports}
      intervalLabel={inbox.intervalLabel}
      onOpenReport={onOpenReport}
    />
  );
}
