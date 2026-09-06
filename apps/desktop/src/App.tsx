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
          <button className="nav-item active" disabled>
            Inbox
          </button>
          <button className="nav-item" disabled>
            Strategic Map
          </button>
          <button className="nav-item" disabled>
            Operations
          </button>
          <button className="nav-item" disabled>
            Military
          </button>
          <button className="nav-item" disabled>
            Personnel
          </button>
          <button className="nav-item" disabled>
            Logistics
          </button>
          <button className="nav-item" disabled>
            History
          </button>
        </nav>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div>
            <p className="eyebrow">Military Management</p>
            <h2>Application preview</h2>
          </div>
          <button className="primary-button" disabled>
            Advance Day
          </button>
        </header>

        <section className="hero">
          <div>
            <p className="eyebrow">No campaign loaded</p>
            <h3>Campaign creation and daily turns are coming soon.</h3>
          </div>
          <div className="status-pill bg-panel-raised text-muted">Preview</div>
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
