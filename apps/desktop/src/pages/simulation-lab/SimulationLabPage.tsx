import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type {
  SimulationLab,
  LabView
} from '../../../../../packages/application/src/simulation-lab';
import { Button } from '../../components/ui/button';
import { developmentLab } from '../../dev/simulation-lab-service';

export default function SimulationLabPage({
  service = developmentLab
}: {
  service?: SimulationLab;
}) {
  const scenarios = service.list();
  const [view, setView] = useState<LabView | null>(() => service.inspect());
  const [error, setError] = useState('');
  const { register, handleSubmit, getValues } = useForm({
    defaultValues: {
      scenarioId: view?.scenarioId ?? scenarios[0]?.id ?? '',
      seed: view?.seed ?? '',
      days: '1'
    }
  });
  function act(command: () => LabView) {
    try {
      setView(command());
      setError('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Scenario command failed.');
    }
  }
  const field = 'rounded border border-border bg-panel p-2 text-foreground';
  return (
    <section className="space-y-5" aria-label="Simulation Lab controls">
      <p className="text-muted">
        Development tools. EmptyWorld provides the baseline campaign fixture; the diagnostic
        scenario tests time controls. The campaign clock arrives in a later ticket.
      </p>
      {scenarios.length === 0 ? <p>No scenarios registered.</p> : null}
      <form
        className="flex flex-wrap items-end gap-4"
        onSubmit={handleSubmit(({ scenarioId, seed }) => act(() => service.load(scenarioId, seed)))}
      >
        <div className="grid gap-1">
          <label htmlFor="lab-scenario">Scenario</label>
          <select
            id="lab-scenario"
            className={field}
            {...register('scenarioId')}
            disabled={!scenarios.length}
          >
            {scenarios.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>
                {scenario.name}
              </option>
            ))}
          </select>
        </div>
        <label className="grid gap-1">
          Seed override
          <input
            className={field}
            inputMode="numeric"
            placeholder="Scenario default"
            {...register('seed')}
          />
        </label>
        <Button type="submit" disabled={!scenarios.length}>
          Load scenario
        </Button>
      </form>
      <div className="flex flex-wrap items-end gap-3">
        <Button disabled={!view} onClick={() => act(() => service.reset())}>
          Reset scenario
        </Button>
        <Button
          disabled={!view || Boolean(view.advanceUnavailableReason)}
          onClick={() => act(() => service.advanceDays(1))}
        >
          Advance 1 day
        </Button>
        <label className="grid gap-1">
          Days to advance
          <input className={field} type="number" min="1" max="365" step="1" {...register('days')} />
        </label>
        <Button
          disabled={!view || Boolean(view.advanceUnavailableReason)}
          onClick={() => act(() => service.advanceDays(Number(getValues('days'))))}
        >
          Advance N days
        </Button>
        <Button disabled={!view} onClick={() => act(() => service.checkInvariants())}>
          Check invariants
        </Button>
      </div>
      {view?.advanceUnavailableReason ? <p>{view.advanceUnavailableReason}</p> : null}
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      <div role="status" className="space-y-2 rounded-lg border border-border bg-panel p-4">
        {view ? (
          <>
            <p>
              Loaded scenario:{' '}
              {scenarios.find(({ id }) => id === view.scenarioId)?.name ?? view.scenarioId}
            </p>
            <p>Effective seed: {view.seed}</p>
            <p>Completed steps: {view.steps}</p>
            <p>{view.summary}</p>
            <p>Result: {view.reason}</p>
            <p>Invariants: {view.invariants.passed ? 'Passed' : 'Failed'}</p>
            <ul>
              {view.invariants.results.map((result) => (
                <li key={result.id}>
                  {result.description}: {result.status}
                  {result.status === 'failed'
                    ? ` — ${result.issues.map((issue) => issue.message).join('; ')}`
                    : result.status === 'error'
                      ? ` — ${result.message}`
                      : ''}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Load a scenario to begin.</p>
        )}
      </div>
    </section>
  );
}
