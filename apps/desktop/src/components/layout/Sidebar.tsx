import { navigationRoutes } from '../../app/routes';

export function Sidebar({ activeId }: { activeId?: string }) {
  return (
    <nav className="sidebar" aria-label="Core game screens">
      {navigationRoutes.map(({ id, title, icon: Icon }) => (
        <a
          key={id}
          href={`#/${id}`}
          className="nav-item"
          aria-current={activeId === id ? 'page' : undefined}
        >
          {Icon && <Icon size={16} aria-hidden="true" focusable="false" className="shrink-0" />}
          <span>{title}</span>
        </a>
      ))}
    </nav>
  );
}
