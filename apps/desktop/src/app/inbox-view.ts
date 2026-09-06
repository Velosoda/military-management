import type { InboxReport } from '../components/game/inbox/inbox-summary';

export type InboxView = { reports: InboxReport[]; unreadCount: number; intervalLabel: string };
export const emptyInbox: InboxView = {
  reports: [],
  unreadCount: 0,
  intervalLabel: 'No campaign loaded — no time has advanced.'
};
