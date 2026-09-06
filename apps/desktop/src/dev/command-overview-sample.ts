import type { InboxReport } from '../components/game/inbox/inbox-summary';
import type { OngoingWork } from '../components/game/activity/work-queue';
import type { IntelAssessment } from '../components/game/shared/intel-confidence';
import type { ReadinessAssessment } from '../components/game/military/readiness-indicator';
import type { MilitaryMetric } from '../components/game/military/military-summary';

// Synthetic presentation data only. These are not domain enums or game rules.
export const sampleBranches = [
  { id: 'army', name: 'Army' },
  { id: 'navy', name: 'Navy' },
  { id: 'air-force', name: 'Air Force' },
  { id: 'coast-guard', name: 'Coast Guard' }
];

export type SampleFormation = {
  id: string;
  branchId: string;
  name: string;
  personnel: number;
  equipment: number;
  readiness: ReadinessAssessment;
  intelligence: IntelAssessment;
};

export const sampleFormations: SampleFormation[] = [
  {
    id: 'brigade-1',
    branchId: 'army',
    name: '1st Brigade',
    personnel: 1200,
    equipment: 180,
    readiness: { percent: 78, explanation: 'Vehicle maintenance limits availability.' },
    intelligence: { confidence: 'confirmed', asOf: 'Day 12' }
  },
  {
    id: 'fleet-1',
    branchId: 'navy',
    name: 'Coastal Fleet',
    personnel: 400,
    equipment: 12,
    readiness: { percent: 86, explanation: 'Two vessels awaiting repairs.' },
    intelligence: { confidence: 'reported', asOf: 'Day 11' }
  },
  {
    id: 'wing-1',
    branchId: 'air-force',
    name: '1st Air Wing',
    personnel: 180,
    equipment: 25,
    readiness: { percent: 72, explanation: 'Aircraft inspections in progress.' },
    intelligence: { confidence: 'confirmed', asOf: 'Day 12' }
  },
  {
    id: 'patrol-1',
    branchId: 'coast-guard',
    name: 'Harbor Patrol',
    personnel: 30,
    equipment: 6,
    readiness: { percent: null, explanation: 'Awaiting the latest readiness report.' },
    intelligence: { confidence: 'unknown', asOf: null }
  }
];

export const sampleReports: InboxReport[] = [
  {
    id: 'report-supply',
    title: '1st Brigade requests fuel',
    summary: 'The commander reports a shortage and requests a resupply order.',
    receivedAt: 'Day 12',
    priority: { label: 'Action requested', tone: 'warning' }
  },
  {
    id: 'report-delivery',
    title: 'Procurement delivery received',
    summary:
      'The depot received the first vehicle shipment. The remaining delivery is still in progress.',
    receivedAt: 'Day 12',
    priority: { label: 'Update', tone: 'neutral' }
  }
];

export const sampleWork: OngoingWork[] = [
  {
    id: 'procurement-1',
    title: 'Utility vehicle procurement',
    category: 'Procurement',
    owner: 'Central depot',
    status: { label: 'Partially delivered', tone: 'neutral' },
    timing: 'Next shipment: Day 16'
  },
  {
    id: 'order-1',
    title: 'Move to North Sector',
    category: 'Military order',
    owner: '1st Brigade',
    status: { label: 'In progress', tone: 'neutral' },
    timing: 'Arrival estimate: Day 13'
  },
  {
    id: 'project-1',
    title: 'Repair West Bridge',
    category: 'Project',
    owner: 'Engineer detachment',
    status: { label: 'Blocked: materials', tone: 'warning' },
    timing: 'Completion estimate unavailable'
  },
  {
    id: 'training-1',
    title: 'Basic training intake',
    category: 'Training',
    owner: 'Training command',
    status: { label: 'In progress', tone: 'neutral' },
    timing: 'Expected completion: Day 18'
  },
  {
    id: 'maintenance-1',
    title: 'Aircraft inspections',
    category: 'Maintenance',
    owner: '1st Air Wing',
    status: { label: 'In progress', tone: 'neutral' },
    timing: 'Expected completion: Day 14'
  }
];

export const sampleMetrics: MilitaryMetric[] = [
  {
    id: 'personnel',
    label: 'Personnel',
    value: sampleFormations
      .reduce((total, formation) => total + formation.personnel, 0)
      .toLocaleString('en-US'),
    detail: 'Across all branches'
  },
  {
    id: 'equipment',
    label: 'Major equipment',
    value: sampleFormations
      .reduce((total, formation) => total + formation.equipment, 0)
      .toLocaleString('en-US'),
    detail: '180 vehicles · 18 vessels · 25 aircraft'
  },
  {
    id: 'budget',
    label: 'Budget balance',
    value: '12.4m credits',
    detail: 'Available balance as of Day 12'
  },
  {
    id: 'formations',
    label: 'Formations',
    value: String(sampleFormations.length),
    detail: 'Across 4 branches'
  }
];
