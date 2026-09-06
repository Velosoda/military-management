import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { coreRoutes, resolveRoute, routes } from './routes';
import { Topbar } from '../components/layout/Topbar';
import { HomePage } from '../pages/home/HomePage';
import { InboxPage } from '../pages/inbox/InboxPage';
import type { InboxView } from './inbox-view';

describe('ENV-02-T08 navigation contracts', () => {
  it('lands on Home and resolves every registered destination', () => {
    expect(resolveRoute('')?.id).toBe('home');
    for (const route of routes) expect(resolveRoute(`#/${route.id}`)).toBe(route);
  });
  it('does not resolve unregistered or malformed destinations', () => {
    expect(resolveRoute('#/simulation-lab', coreRoutes)).toBeUndefined();
    expect(resolveRoute('#/missing')).toBeUndefined();
    expect(resolveRoute('#/%invalid')).toBeUndefined();
  });
  it('keeps Inbox separate from core navigation and labels unread items', () => {
    expect(coreRoutes.some((route) => route.id === 'inbox')).toBe(false);
    expect(renderToStaticMarkup(<Topbar unreadCount={2} />)).toContain(
      'aria-label="Inbox, 2 unread"'
    );
    expect(renderToStaticMarkup(<Topbar unreadCount={0} />)).toContain('aria-label="Inbox"');
    expect(renderToStaticMarkup(<Topbar unreadCount={0} />)).not.toContain('0 unread');
  });
  it('shows the same inbox items on Home and Inbox without marking them handled', () => {
    const inbox: InboxView = {
      unreadCount: 1,
      intervalLabel: 'Day 4 to Day 5',
      reports: [
        {
          id: 'request',
          title: 'Supply request',
          summary: 'Fuel requested.',
          receivedAt: 'Day 5',
          priority: { label: 'Action requested', tone: 'warning' }
        }
      ]
    };
    for (const Page of [HomePage, InboxPage]) {
      const html = renderToStaticMarkup(<Page inbox={inbox} onOpenReport={() => {}} />);
      expect(html).toContain('Supply request');
      expect(html).toContain('Fuel requested.');
      expect(html).toContain('Day 4 to Day 5');
    }
    expect(inbox.unreadCount).toBe(1);
  });
});
