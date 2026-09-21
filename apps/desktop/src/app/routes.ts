import {
  FlaskConical,
  History,
  House,
  Map,
  Shield,
  Target,
  Truck,
  type LucideIcon
} from 'lucide-react';

export type AppRoute = { id: string; title: string; description: string; icon?: LucideIcon };
export const coreRoutes: AppRoute[] = [
  { id: 'home', title: 'Home', description: 'Your command summary.', icon: House },
  {
    id: 'map',
    title: 'Strategic Map',
    description: 'Regions, routes, and known positions will appear here.',
    icon: Map
  },
  {
    id: 'operations',
    title: 'Operations',
    description: 'Operations, objectives, and military orders will appear here.',
    icon: Target
  },
  {
    id: 'military',
    title: 'Military Organization',
    description: 'Explore formations, staffing, and serving personnel.',
    icon: Shield
  },

  {
    id: 'logistics',
    title: 'Logistics / Procurement',
    description: 'Supplies, procurement, and deliveries will appear here.',
    icon: Truck
  },
  {
    id: 'history',
    title: 'History',
    description: 'Campaign events and service history will appear here.',
    icon: History
  }
];
export const navigationRoutes: AppRoute[] = [
  ...coreRoutes,
  ...(import.meta.env.DEV
    ? [
        {
          id: 'simulation-lab',
          title: 'Simulation Lab',
          description: 'Development scenario controls will appear here.',
          icon: FlaskConical
        }
      ]
    : [])
];
export const routes: AppRoute[] = [
  ...navigationRoutes,
  { id: 'personnel', title: 'Personnel records', description: 'Retained personnel records.' },
  { id: 'inbox', title: 'Inbox', description: 'Reports, requests, and alerts.' },
  { id: 'settings', title: 'Settings', description: 'Game preferences will be available here.' },
  {
    id: 'help',
    title: 'Help',
    description: 'Guides and reference material will be available here.'
  }
];

export function resolveRoute(hash: string, available: AppRoute[] = routes): AppRoute | undefined {
  if (hash.startsWith('#/personnel?') || hash.startsWith('#/personnel/')) {
    const personnel = available.find((route) => route.id === 'personnel');
    if (personnel)
      return hash.startsWith('#/personnel/') ? { ...personnel, title: 'Person record' } : personnel;
  }
  if (hash.startsWith('#/military?')) return available.find((route) => route.id === 'military');
  if (hash === '' || hash === '#' || hash === '#/')
    return available.find((route) => route.id === 'home');
  if (!hash.startsWith('#/')) return undefined;
  const id = hash.slice(2);
  return available.find((route) => route.id === id);
}
