import { Button } from '../../ui/button';
import { StatusBadge, type StatusTone } from '../shared/status-badge';

export type InboxReport = {
  id: string;
  title: string;
  summary: string;
  receivedAt: string;
  priority: { label: string; tone: StatusTone };
};

// Reports are scoped to the last resolved interval by the application read model.
export function InboxSummary({
  intervalLabel,
  reports,
  onOpenReport
}: {
  intervalLabel: string;
  reports: InboxReport[];
  onOpenReport?: (reportId: string) => void;
}) {
  return (
    <section aria-label="Inbox from last advance" className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg">Inbox &amp; alerts</h2>
        <p className="text-sm text-muted">{intervalLabel}</p>
      </div>
      {reports.length === 0 ? (
        <p className="rounded-lg border border-border bg-panel p-4 text-muted">
          No reports from this advance.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {reports.map((report) => (
            <li
              key={report.id}
              className="flex flex-col items-start gap-2 rounded-lg border border-border bg-panel p-4"
            >
              <StatusBadge {...report.priority} />
              <h3 className="text-base">{report.title}</h3>
              <p className="text-sm">{report.summary}</p>
              <p className="text-xs text-muted">Received {report.receivedAt}</p>
              <Button
                variant="outline"
                size="sm"
                disabled={!onOpenReport}
                onClick={() => onOpenReport?.(report.id)}
                aria-label={`Open report: ${report.title}`}
              >
                Open report
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
