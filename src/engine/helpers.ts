import type { Reason, Scenario } from '../types';

/** Reason factory — keeps recommender code terse. */
export const r = (dimension: Reason['dimension'], text: string): Reason => ({
  dimension,
  text,
});

/**
 * Named, qualitative signals derived from the raw 0–100 sliders. Centralizing
 * the thresholds here (rather than scattering `> 70` across recommenders) keeps
 * the band definitions consistent and auditable in one place.
 *
 * Bands are intentionally NOT a clean partition (e.g. `growing` and `large`
 * overlap at the edges) — recommenders read the specific signal they care about.
 */
export interface Signals {
  small: boolean; // scale < 30
  growing: boolean; // 30..65
  large: boolean; // > 60
  massive: boolean; // > 80

  writeHeavy: boolean; // readWrite < 40
  readHeavy: boolean; // readWrite > 65
  balanced: boolean; // 40..65

  strongConsistency: boolean; // consistency > 70
  eventualOk: boolean; // consistency < 35

  ultraLowLatency: boolean; // latency > 70
  relaxedLatency: boolean; // latency < 35

  spiky: boolean; // burstiness > 60
  steady: boolean; // burstiness < 25

  highDurability: boolean; // durability > 70
  ephemeralOk: boolean; // durability < 30

  lowBudget: boolean; // budget < 30
  budgetFlexible: boolean; // budget > 65

  strongTeam: boolean; // teamMaturity > 65
  weakTeam: boolean; // teamMaturity < 35
}

export function deriveSignals(s: Scenario): Signals {
  return {
    small: s.scale < 30,
    growing: s.scale >= 30 && s.scale <= 65,
    large: s.scale > 60,
    massive: s.scale > 80,

    writeHeavy: s.readWrite < 40,
    readHeavy: s.readWrite > 65,
    balanced: s.readWrite >= 40 && s.readWrite <= 65,

    strongConsistency: s.consistency > 70,
    eventualOk: s.consistency < 35,

    ultraLowLatency: s.latency > 70,
    relaxedLatency: s.latency < 35,

    spiky: s.burstiness > 60,
    steady: s.burstiness < 25,

    highDurability: s.durability > 70,
    ephemeralOk: s.durability < 30,

    lowBudget: s.budget < 30,
    budgetFlexible: s.budget > 65,

    strongTeam: s.teamMaturity > 65,
    weakTeam: s.teamMaturity < 35,
  };
}
