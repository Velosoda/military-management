import { expect, it } from 'vitest';
import { createDevelopmentLab } from './simulation-lab-service';

it('ENV-06-T04 loads EmptyWorld through the application boundary and prevents fake time advancement', () => {
  const service = createDevelopmentLab();
  const initial = service.load('empty-world', '99');
  expect(initial).toMatchObject({
    scenarioId: 'empty-world',
    seed: '99',
    steps: 0,
    invariants: { passed: true }
  });
  expect(initial.summary).toContain('people: 0');
  expect(() => service.advanceDays(1)).toThrow('campaign clock');
  expect(service.inspect()).toEqual(initial);
  expect(service.checkInvariants().invariants.passed).toBe(true);
  expect(service.reset()).toMatchObject({ ...initial, reason: 'Reset' });
  service.load('lab-controls-diagnostic', '99');
  expect(service.advanceDays(1).steps).toBe(1);
});
