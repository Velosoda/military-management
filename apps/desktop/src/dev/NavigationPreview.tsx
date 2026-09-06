import App from '../App';
import { sampleReports } from './command-overview-sample';

// Development-only fixture proving Home, Inbox, and the global badge share data.
const inbox = {
  reports: sampleReports,
  unreadCount: sampleReports.length,
  intervalLabel: 'Sample queue — last advance: Day 11 → Day 12'
};
export default function NavigationPreview() {
  return <App inbox={inbox} />;
}
