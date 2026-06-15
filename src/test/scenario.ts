import { defaultScenario } from '../data/scenario';
import type { Scenario } from '../types';

/** Build a Scenario from partial overrides on top of the default. */
export function scn(overrides: Partial<Scenario> = {}): Scenario {
  return { ...defaultScenario, ...overrides };
}
