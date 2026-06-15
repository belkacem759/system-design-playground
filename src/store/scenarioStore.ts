import { create } from 'zustand';
import type {
  CapacityInputs,
  Cloud,
  DataShape,
  Scenario,
  SliderDimension,
} from '../types';
import { defaultScenario } from '../data/scenario';
import { defaultCapacity } from '../data/capacity';
import { readStateFromSearch } from '../lib/shareUrl';

interface ScenarioState {
  scenario: Scenario;
  capacity: CapacityInputs;
  setSlider: (key: SliderDimension, value: number) => void;
  setDataShape: (shape: DataShape) => void;
  setCloud: (cloud: Cloud) => void;
  setCapacity: (key: keyof CapacityInputs, value: number) => void;
  /** Replace the whole scenario (used by the wizard on completion). */
  applyScenario: (next: Scenario) => void;
  /** Apply a case-study preset (partials merged onto the current cloud). */
  applyPreset: (
    scenario: Partial<Scenario>,
    capacity: Partial<CapacityInputs>,
  ) => void;
  applyShared: (scenario: Scenario, capacity: CapacityInputs) => void;
  reset: () => void;
}

// Hydrate from a ?d=... share link if present, else defaults.
function initialState(): { scenario: Scenario; capacity: CapacityInputs } {
  if (typeof window !== 'undefined') {
    const shared = readStateFromSearch(window.location.search);
    if (shared) return shared;
  }
  return { scenario: defaultScenario, capacity: defaultCapacity };
}

export const useScenarioStore = create<ScenarioState>((set) => ({
  ...initialState(),
  setSlider: (key, value) =>
    set((s) => ({ scenario: { ...s.scenario, [key]: value } })),
  setDataShape: (shape) =>
    set((s) => ({ scenario: { ...s.scenario, dataShape: shape } })),
  setCloud: (cloud) => set((s) => ({ scenario: { ...s.scenario, cloud } })),
  setCapacity: (key, value) =>
    set((s) => ({ capacity: { ...s.capacity, [key]: value } })),
  applyScenario: (next) => set({ scenario: next }),
  applyPreset: (scenario, capacity) =>
    set((s) => ({
      scenario: { ...defaultScenario, ...scenario, cloud: s.scenario.cloud },
      capacity: { ...defaultCapacity, ...capacity },
    })),
  applyShared: (scenario, capacity) => set({ scenario, capacity }),
  reset: () => set({ scenario: defaultScenario, capacity: defaultCapacity }),
}));
