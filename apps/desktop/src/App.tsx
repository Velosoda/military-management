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
          <button className="nav-item active">Inbox</button>
          <button className="nav-item">Strategic Map</button>
          <button className="nav-item">Operations</button>
          <button className="nav-item">Military</button>
          <button className="nav-item">Personnel</button>
          <button className="nav-item">Logistics</button>
          <button className="nav-item">History</button>
        </nav>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div>
            <p className="eyebrow">Campaign</p>
            <h2>Command Phase</h2>
          </div>
          <button className="primary-button">Advance Day</button>
        </header>

        <section className="hero">
          <div>
            <p className="eyebrow">Current objective</p>
            <h3>Restore Arden control over Damos</h3>
          </div>
          <div className="status-pill">Urgency: Critical</div>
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
