import { useMemo } from 'react';
import { runEngine } from '../engine';
import type { Scenario } from '../types';

/** Memoized engine run for a given scenario. The UI is just a renderer over this. */
export function useArchitecture(scenario: Scenario) {
  return useMemo(() => runEngine(scenario), [scenario]);
}
