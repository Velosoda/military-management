import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { emptyInbox, type InboxView } from './app/inbox-view';
import { resolveRoute } from './app/routes';
import { useRouteHash } from './app/use-route';
import { PlayerCard } from './components/layout/PlayerCard';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './components/ui/dialog';
import { HomePage } from './pages/home/HomePage';
import { InboxPage } from './pages/inbox/InboxPage';
import { PlaceholderPage } from './pages/shared/PlaceholderPage';

const SimulationLabPage = import.meta.env.DEV
  ? lazy(() => import('./pages/simulation-lab/SimulationLabPage'))
  : null;

export default function App({ inbox = emptyInbox }: { inbox?: InboxView }) {
  const hash = useRouteHash();
  const route = resolveRoute(hash);
  const heading = useRef<HTMLHeadingElement>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const report = inbox.reports.find((item) => item.id === reportId);
  useEffect(() => {
    document.title = `${route?.title ?? 'Page not found'} — Military Management`;
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: 'start' });
  }, [hash, route?.title]);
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
      <PlayerCard />
      <Topbar activeId={route?.id} unreadCount={inbox.unreadCount} />
      <Sidebar activeId={route?.id} />
      <main id="main-content" className="main-panel">
        <h1 ref={heading} tabIndex={-1} className="mb-6 text-2xl outline-none">
          {route?.title ?? 'Page not found'}
        </h1>
        {route?.id === 'home' ? (
          <HomePage inbox={inbox} onOpenReport={setReportId} />
        ) : route?.id === 'inbox' ? (
          <InboxPage inbox={inbox} onOpenReport={setReportId} />
        ) : route?.id === 'simulation-lab' && SimulationLabPage ? (
          <Suspense fallback={<p role="status">Loading Simulation Lab…</p>}>
            <SimulationLabPage />
          </Suspense>
        ) : route ? (
          <PlaceholderPage description={route.description} />
        ) : (
          <div>
            <p>This destination is unavailable.</p>
            <a className="text-primary-highlight underline" href="#/home">
              Return Home
            </a>
          </div>
        )}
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
