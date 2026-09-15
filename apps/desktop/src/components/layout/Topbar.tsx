import { CircleHelp, Inbox, Settings } from 'lucide-react';
import { Button, buttonVariants } from '../ui/button';

export function Topbar({
  activeId,
  unreadCount,
  onAdvance,
  busy = false
}: {
  activeId?: string;
  unreadCount: number;
  onAdvance?: () => void;
  busy?: boolean;
}) {
  return (
    <header className="topbar">
      <nav aria-label="Global controls" className="flex flex-wrap items-center justify-end gap-2">
        <a
          href="#/help"
          className={buttonVariants({ variant: 'ghost' })}
          aria-current={activeId === 'help' ? 'page' : undefined}
        >
          <CircleHelp size={16} aria-hidden="true" focusable="false" />
          Help
        </a>
        <a
          href="#/settings"
          className={buttonVariants({ variant: 'ghost' })}
          aria-current={activeId === 'settings' ? 'page' : undefined}
        >
          <Settings size={16} aria-hidden="true" focusable="false" />
          Settings
        </a>
        <a
          href="#/inbox"
          className={buttonVariants({ variant: 'outline' })}
          aria-current={activeId === 'inbox' ? 'page' : undefined}
          aria-label={unreadCount > 0 ? `Inbox, ${unreadCount} unread` : 'Inbox'}
        >
          <Inbox size={16} aria-hidden="true" focusable="false" />
          Inbox
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="rounded-full bg-primary px-1.5 text-xs text-on-primary"
            >
              {unreadCount}
            </span>
          )}
        </a>
        <Button disabled={busy || !onAdvance} onClick={onAdvance}>
          Advance Time
        </Button>
      </nav>
    </header>
  );
}
