import { useState } from 'react';
import { CircleHelp, Settings } from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '../components/ui/dialog';
import { DataTable, type GameColumnDef } from '../components/game/shared/data-table';
import { InboxSummary } from '../components/game/inbox/inbox-summary';
import { MilitarySummary } from '../components/game/military/military-summary';
import { ReadinessIndicator } from '../components/game/military/readiness-indicator';
import { IntelConfidence } from '../components/game/shared/intel-confidence';
import { WorkQueue } from '../components/game/activity/work-queue';
import {
  sampleBranches,
  sampleFormations,
  sampleMetrics,
  sampleReports,
  sampleWork,
  type SampleFormation
} from './command-overview-sample';

const columns: GameColumnDef<SampleFormation>[] = [
  { accessorKey: 'name', header: 'Formation' },
  { accessorKey: 'personnel', header: 'Personnel' },
  { accessorKey: 'equipment', header: 'Equipment' },
  {
    id: 'readiness',
    header: 'Readiness',
    cell: ({ row }) => <ReadinessIndicator {...row.original.readiness} />
  },
  {
    id: 'intelligence',
    header: 'Information',
    cell: ({ row }) => <IntelConfidence {...row.original.intelligence} />
  }
];
const getRowId = (row: SampleFormation) => row.id;

export default function CommandOverviewPreview() {
  const [branchId, setBranchId] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const selectedBranch = sampleBranches.find((branch) => branch.id === branchId);
  const formations = selectedBranch
    ? sampleFormations.filter((formation) => formation.branchId === branchId)
    : sampleFormations;
  const report = sampleReports.find((item) => item.id === reportId);
  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-8 p-4 md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted">
            Component preview · Sample data
          </p>
          <h1 className="text-2xl">Command overview</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled>
            <Settings size={16} aria-hidden="true" />
            Settings
          </Button>
          <Button variant="outline" disabled>
            <CircleHelp size={16} aria-hidden="true" />
            Help
          </Button>
          <Button disabled>Advance day</Button>
        </div>
      </header>
      <nav
        aria-label="Overview sections"
        className="flex flex-wrap gap-4 text-sm text-primary-highlight"
      >
        <a href="#recent-inbox" className="underline underline-offset-4">
          Inbox &amp; alerts
        </a>
        <a href="#military-state" className="underline underline-offset-4">
          Military totals
        </a>
        <a href="#ongoing-work" className="underline underline-offset-4">
          Ongoing work
        </a>
        <a href="#branches" className="underline underline-offset-4">
          Branches
        </a>
      </nav>
      <div id="recent-inbox">
        <InboxSummary
          intervalLabel="Last advance: Day 11 → Day 12"
          reports={sampleReports}
          onOpenReport={setReportId}
        />
      </div>
      <div id="military-state">
        <MilitarySummary metrics={sampleMetrics} asOf="Reported state as of Day 12" />
      </div>
      <div id="ongoing-work">
        <WorkQueue items={sampleWork} />
      </div>
      <section id="branches" aria-label="Military branches" className="flex min-w-0 flex-col gap-3">
        <h2 className="text-lg">Military by branch</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sampleBranches.map((branch) => {
            const branchFormations = sampleFormations.filter(
              (formation) => formation.branchId === branch.id
            );
            return (
              <Button
                key={branch.id}
                variant={branch.id === branchId ? 'secondary' : 'outline'}
                className="h-auto flex-col items-start whitespace-normal p-4"
                aria-label={`View ${branch.name}`}
                aria-pressed={branch.id === branchId}
                onClick={() => setBranchId(branch.id)}
              >
                <span>{branch.name}</span>
                <span className="text-xs text-muted">
                  {branchFormations.length} formation ·{' '}
                  {branchFormations
                    .reduce((total, formation) => total + formation.personnel, 0)
                    .toLocaleString('en-US')}{' '}
                  personnel
                </span>
              </Button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base">{selectedBranch?.name ?? 'All branches'}</h3>
          {selectedBranch && (
            <Button variant="ghost" onClick={() => setBranchId(null)}>
              Show all branches
            </Button>
          )}
        </div>
        <DataTable
          caption={`${selectedBranch?.name ?? 'All branches'} — formation overview`}
          rows={formations}
          columns={columns}
          getRowId={getRowId}
          emptyMessage="No formations in this branch."
        />
      </section>
      <Dialog
        open={Boolean(report)}
        onOpenChange={(open) => {
          if (!open) setReportId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{report?.title ?? 'Report'}</DialogTitle>
            <DialogDescription>{report?.summary ?? ''}</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted">Received {report?.receivedAt}</p>
        </DialogContent>
      </Dialog>
    </main>
  );
}
