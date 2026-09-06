import { Button } from '@/components/ui/button';
import { History, Inbox, Info, Map, Shield, Target, Truck, Users } from 'lucide-react';

const navigation = [
  { label: 'Inbox', icon: Inbox },
  { label: 'Strategic Map', icon: Map },
  { label: 'Operations', icon: Target },
  { label: 'Military', icon: Shield },
  { label: 'Personnel', icon: Users },
  { label: 'Logistics', icon: Truck },
  { label: 'History', icon: History }
];

const panels = [
  { title: 'Inbox', detail: 'Reports, requests, and warnings' },
  { title: 'Strategic Map', detail: 'Regions, sectors, routes, and control' },
  { title: 'Operations', detail: 'Objectives, commanders, and current orders' },
  { title: 'Military', detail: 'Formations, readiness, and command structure' }
];

export default function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">MM</div>
          <div>
            <p className="eyebrow">Command</p>
            <h1>Military Management</h1>
          </div>
        </div>

        <nav className="nav" aria-label="Main navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item${label === 'Inbox' ? ' active' : ''}`}
              disabled
            >
              <Icon
                size={16}
                strokeWidth={2}
                className="shrink-0"
                aria-hidden="true"
                focusable="false"
              />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div>
            <p className="eyebrow">Military Management</p>
            <h2>Application preview</h2>
          </div>
          <Button disabled>Advance Day</Button>
        </header>

        <section className="hero">
          <div>
            <p className="eyebrow">No campaign loaded</p>
            <h3>Campaign creation and daily turns are coming soon.</h3>
          </div>
          <div className="status-pill inline-flex items-center gap-2 bg-panel-raised text-muted">
            <Info
              size={16}
              strokeWidth={2}
              className="shrink-0"
              aria-hidden="true"
              focusable="false"
            />
            Preview
          </div>
        </section>

        <section className="panel-grid" aria-label="Overview panels">
          {panels.map((panel) => (
            <article key={panel.title} className="panel-card">
              <p className="eyebrow">{panel.title}</p>
              <h4>{panel.detail}</h4>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
