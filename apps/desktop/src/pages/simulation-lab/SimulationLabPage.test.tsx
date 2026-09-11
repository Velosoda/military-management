// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithUser } from '../../test/render';
import { createDevelopmentLab } from '../../dev/simulation-lab-service';
import { createSimulationLab } from '../../../../../packages/application/src/simulation-lab';
import SimulationLabPage from './SimulationLabPage';

describe('ENV-06-T03 Simulation Lab controls', () => {
  it('loads, validates input, advances and resets through the real application service', async () => {
    const { user } = renderWithUser(<SimulationLabPage service={createDevelopmentLab()} />);
    expect(screen.getByRole('button', { name: 'Reset scenario' })).toBeDisabled();
    await user.type(screen.getByLabelText('Seed override'), '18446744073709551615');
    await user.click(screen.getByRole('button', { name: 'Load scenario' }));
    expect(screen.getByText('Effective seed: 18446744073709551615')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Advance 1 day' }));
    expect(screen.getByText('Completed steps: 1')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Days to advance'));
    await user.type(screen.getByLabelText('Days to advance'), '0');
    await user.click(screen.getByRole('button', { name: 'Advance N days' }));
    expect(screen.getByRole('alert')).toHaveTextContent('1 to 365');
    expect(screen.getByText('Completed steps: 1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reset scenario' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Completed steps: 0')).toBeInTheDocument();
  });

  it('shows an empty catalog without enabling commands', () => {
    renderWithUser(<SimulationLabPage service={createSimulationLab([])} />);
    expect(screen.getByText('No scenarios registered.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load scenario' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Check invariants' })).toBeDisabled();
  });

  it('shows invariant failures and application errors without losing recovery controls', async () => {
    const view = {
      scenarioId: 'failed',
      seed: '1',
      steps: 0,
      summary: 'Failed fixture',
      reason: 'invariant-failed',
      invariants: {
        passed: false,
        results: [
          {
            id: 'quantity',
            description: 'Valid stock',
            status: 'failed' as const,
            issues: [{ message: 'Negative stock' }]
          }
        ]
      }
    };
    const service = createSimulationLab([
      {
        id: 'failed',
        name: 'Failure probe',
        description: 'Test',
        seed: 1n,
        load: () => ({
          inspect: () => view,
          reset: () => view,
          advanceDays: () => {
            throw new Error('Step failed; reset required');
          },
          checkInvariants: () => view
        })
      }
    ]);
    const { user } = renderWithUser(<SimulationLabPage service={service} />);
    await user.click(screen.getByRole('button', { name: 'Load scenario' }));
    expect(screen.getByText(/Negative stock/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Advance 1 day' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Step failed');
    expect(screen.getByRole('button', { name: 'Reset scenario' })).toBeEnabled();
  });
});
