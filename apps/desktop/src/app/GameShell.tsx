import { MilitaryPage } from '../pages/military/MilitaryPage';
import { defaultRosterQuery, rosterHash } from '../pages/personnel/personnel-service';
import { PersonnelPage } from '../pages/personnel/PersonnelPage';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { emptyInbox, type InboxView } from './inbox-view';
import { resolveRoute } from './routes';
import { useRouteHash } from './use-route';
import { PlayerCard } from '../components/layout/PlayerCard';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../components/ui/dialog';
import { HomePage } from '../pages/home/HomePage';
import { InboxPage } from '../pages/inbox/InboxPage';
import { PlaceholderPage } from '../pages/shared/PlaceholderPage';
import type { SavedCampaign } from '../../../../packages/application/src/create-campaign';
import { SettingsPage } from '../pages/settings/SettingsPage';

const SimulationLabPage = import.meta.env.DEV
  ? lazy(() => import('../pages/simulation-lab/SimulationLabPage'))
  : null;

export function GameShell({
  inbox = emptyInbox,
  saved,
  onSave,
  onAdvance,
  onTitle,
  busy,
  message,
  error
}: {
  inbox?: InboxView;
  saved?: SavedCampaign;
  onSave?: () => void;
  onAdvance?: () => void;
  onTitle: () => void;
  busy: boolean;
  message: string;
  error: string;
}) {
  const hash = useRouteHash();
  const route = resolveRoute(hash);
  const routePath = hash.split('?')[0];
  const heading = useRef<HTMLHeadingElement>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const report = inbox.reports.find((item) => item.id === reportId);
  useEffect(() => {
    document.title = `${route?.title ?? 'Page not found'} — Military Management`;
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: 'start' });
  }, [routePath, route?.title]);
  function renderPage() {
    switch (route?.id) {
      case 'home':
        return <HomePage inbox={inbox} onOpenReport={setReportId} saved={saved} />;
      case 'settings':
        return (
          <SettingsPage
            onTitle={onTitle}
            busy={busy}
            saved={saved}
            onSave={onSave}
            message={message}
            error={error}
          />
        );
      case 'military':
        if (!saved) return <p>Load a campaign to view your military.</p>;
        return <MilitaryPage key={saved.fileName} saved={saved} hash={hash} />;
      case 'personnel':
        if (!saved) return <p>Load a campaign to view personnel.</p>;
        return <PersonnelPage saved={saved} hash={hash} />;
      case 'history':
        return (
          <div>
            <p>Service history and former personnel.</p>
            <a
              className="text-primary-highlight underline"
              href={rosterHash({
                ...defaultRosterQuery,
                filters: [{ kind: 'in', field: 'service_state', values: ['former'] }]
              })}
            >
              Former personnel
            </a>
          </div>
        );
      case 'inbox':
        return <InboxPage inbox={inbox} onOpenReport={setReportId} />;
      case 'simulation-lab':
        if (SimulationLabPage)
          return (
            <Suspense fallback={<p role="status">Loading Simulation Lab…</p>}>
              <SimulationLabPage />
            </Suspense>
          );
        break;
      default:
        if (route) return <PlaceholderPage description={route.description} />;
    }
    return (
      <div>
        <p>This destination is unavailable.</p>
        <a className="text-primary-highlight underline" href="#/home">
          Return Home
        </a>
      </div>
    );
  }
  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          heading.current?.focus();
        }}
      >
        Skip to page content
      </a>
      <PlayerCard campaignName={saved?.campaign.name} />
      <Topbar
        activeId={route?.id}
        unreadCount={inbox.unreadCount}
        onAdvance={onAdvance}
        busy={busy}
      />
      <Sidebar activeId={route?.id} />
      <main id="main-content" className="main-panel">
        <h1 ref={heading} tabIndex={-1} className="mb-6 text-2xl outline-none">
          {route?.title ?? 'Page not found'}
        </h1>
        {renderPage()}
      </main>
      <Dialog
        open={Boolean(report)}
        onOpenChange={(open) => {
          if (!open) setReportId(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{report?.title ?? 'Report'}</DialogTitle>
          <DialogDescription>{report?.summary ?? ''}</DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  );
}
