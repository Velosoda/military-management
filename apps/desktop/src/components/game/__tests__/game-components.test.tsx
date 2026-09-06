import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DataTable, type GameColumnDef } from '../shared/data-table';
import { InboxSummary } from '../inbox/inbox-summary';
import { IntelConfidence } from '../shared/intel-confidence';
import { MilitarySummary } from '../military/military-summary';
import { ReadinessIndicator } from '../military/readiness-indicator';
import { StatusBadge } from '../shared/status-badge';
import { WorkQueue } from '../activity/work-queue';

describe('ENV-02-T07 game presentation contracts', () => {
  it('keeps the supplied status meaning visible rather than relying on color', () => {
    expect(
      renderToStaticMarkup(<StatusBadge label="Blocked: materials" tone="warning" />)
    ).toContain('Blocked: materials');
  });

  it('distinguishes unavailable readiness from a known zero', () => {
    const unavailable = renderToStaticMarkup(
      <ReadinessIndicator percent={null} explanation="Awaiting report." />
    );
    expect(unavailable).toContain('Readiness unavailable');
    expect(unavailable).toContain('Awaiting report.');
    expect(unavailable).not.toContain('role="meter"');
    const zero = renderToStaticMarkup(
      <ReadinessIndicator percent={0} explanation="No available equipment." />
    );
    expect(zero).toContain('0% readiness');
    expect(zero).toContain('aria-valuenow="0"');
    expect(zero).toContain('No available equipment.');
  });

  it.each([-1, 101, NaN, Infinity])(
    'does not present invalid readiness %s as a valid assessment',
    (percent) => {
      const html = renderToStaticMarkup(
        <ReadinessIndicator percent={percent} explanation="Assessment unavailable." />
      );
      expect(html).toContain('Readiness unavailable');
      expect(html).not.toContain('role="meter"');
    }
  );

  it('preserves report confidence and timestamp without promoting it to confirmed', () => {
    const html = renderToStaticMarkup(<IntelConfidence confidence="reported" asOf="Day 11" />);
    expect(html).toContain('Reported');
    expect(html).toContain('As of Day 11');
    expect(html).not.toContain('Confirmed');
    expect(renderToStaticMarkup(<IntelConfidence confidence="unknown" asOf={null} />)).toContain(
      'Update time unknown'
    );
  });

  it('states which advance the inbox covers, including an empty interval', () => {
    const html = renderToStaticMarkup(
      <InboxSummary intervalLabel="Day 11 to Day 12" reports={[]} />
    );
    expect(html).toContain('Day 11 to Day 12');
    expect(html).toContain('No reports from this advance.');
  });

  it('gives each report action an accessible name and preserves its request', () => {
    const html = renderToStaticMarkup(
      <InboxSummary
        intervalLabel="Day 12"
        onOpenReport={() => {}}
        reports={[
          {
            id: 'r1',
            title: 'Fuel requested',
            summary: 'Request for resupply.',
            receivedAt: 'Day 12',
            priority: { label: 'Action requested', tone: 'warning' }
          }
        ]}
      />
    );
    expect(html).toContain('aria-label="Open report: Fuel requested"');
    expect(html).toContain('Request for resupply.');
    expect(html).toContain('Action requested');
  });

  it('includes caller-supplied activity categories and blocked work', () => {
    const html = renderToStaticMarkup(
      <WorkQueue
        items={[
          {
            id: 'w1',
            title: 'Research vessel refit',
            category: 'Custom program',
            owner: 'Naval command',
            status: { label: 'Blocked: materials', tone: 'warning' },
            timing: 'Estimate unavailable'
          }
        ]}
      />
    );
    expect(html).toContain('Custom program');
    expect(html).toContain('Research vessel refit');
    expect(html).toContain('Blocked: materials');
    expect(html).toContain('1 of 1 ongoing activities');
  });

  it('renders a useful empty table instead of fabricating rows', () => {
    const columns: GameColumnDef<{ id: string; name: string }>[] = [
      { accessorKey: 'name', header: 'Formation' }
    ];
    const html = renderToStaticMarkup(
      <DataTable
        caption="Branch formations"
        rows={[]}
        columns={columns}
        getRowId={(row) => row.id}
        emptyMessage="No formations in this branch."
      />
    );
    expect(html).toContain('Branch formations');
    expect(html).toContain('No formations in this branch.');
  });

  it('preserves caller-supplied metric units and missing-data text', () => {
    const html = renderToStaticMarkup(
      <MilitarySummary
        asOf="Day 12"
        metrics={[
          {
            id: 'budget',
            label: 'Budget balance',
            value: 'Not reported',
            detail: 'Awaiting finance report.'
          }
        ]}
      />
    );
    expect(html).toContain('Budget balance');
    expect(html).toContain('Not reported');
    expect(html).toContain('Awaiting finance report.');
    expect(html).not.toContain('0 credits');
  });
});
