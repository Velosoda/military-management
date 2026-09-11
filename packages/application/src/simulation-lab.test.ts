import { describe, expect, it, vi } from 'vitest';
import { createSimulationLab, type LabScenario } from './simulation-lab';

function fixture() {
  const view = {
    scenarioId: 'probe',
    seed: '42',
    steps: 0,
    summary: 'Probe',
    reason: 'Loaded',
    invariants: { passed: true, results: [] }
  };
  const session = {
    inspect: () => view,
    reset: vi.fn(() => view),
    advanceDays: vi.fn(() => view),
    checkInvariants: vi.fn(() => view)
  };
  const scenario: LabScenario = {
    id: 'probe',
    name: 'Probe',
    description: 'Test',
    seed: 42n,
    load: vi.fn(() => session)
  };
  return { scenario, session, service: createSimulationLab([scenario]) };
}

describe('ENV-06-T03 application boundary', () => {
  it('validates inputs and dispatches explicit commands to the active adapter', () => {
    const { service, scenario, session } = fixture();
    expect(service.inspect()).toBeNull();
    expect(() => service.reset()).toThrow('Load');
    expect(() => service.advanceDays(1)).toThrow('Load');
    expect(() => service.checkInvariants()).toThrow('Load');
    expect(service.list()[0].seed).toBe('42');
    service.load('probe', '');
    expect(scenario.load).toHaveBeenCalledWith(42n);
    service.load('probe', '18446744073709551615');
    expect(scenario.load).toHaveBeenLastCalledWith(0xffffffffffffffffn);
    service.load('probe', '0');
    expect(scenario.load).toHaveBeenLastCalledWith(0n);
    for (const seed of ['-1', '1.5', '1e3', '18446744073709551616'])
      expect(() => service.load('probe', seed)).toThrow('unsigned');
    expect(() => service.load('missing', '')).toThrow('available');
    for (const days of [0, -1, 1.5, 366, NaN, Infinity])
      expect(() => service.advanceDays(days)).toThrow('1 to 365');
    expect(session.advanceDays).not.toHaveBeenCalled();
    service.advanceDays(365);
    service.reset();
    service.checkInvariants();
    expect(session.advanceDays).toHaveBeenCalledWith(365);
    expect(session.reset).toHaveBeenCalledOnce();
    expect(session.checkInvariants).toHaveBeenCalledOnce();
  });

  it('preserves the existing session when loading another scenario fails', () => {
    const { scenario } = fixture();
    const service = createSimulationLab([
      scenario,
      {
        ...scenario,
        id: 'broken',
        load: () => {
          throw new Error('Build failed');
        }
      }
    ]);
    const initial = service.load('probe', '');
    expect(() => service.load('broken', '')).toThrow('Build failed');
    expect(service.inspect()).toEqual(initial);
    expect(() => createSimulationLab([scenario, scenario])).toThrow('Duplicate');
  });
});
