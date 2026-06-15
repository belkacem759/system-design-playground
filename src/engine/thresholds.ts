import type { Scenario, SliderDimension, ThresholdHint } from '../types';

// ============================================================
//  THRESHOLD HINTS
//  The recommenders use hard cutoffs (see deriveSignals). Those same
//  cutoffs are mirrored here as data so we can tell the user when a
//  slider sits NEAR a boundary — "nudge this and the answer flips."
//  This is the learning moment between flips.
//
//  Keep these in sync with engine/helpers.ts deriveSignals().
// ============================================================

interface Cutoff {
  dimension: SliderDimension;
  at: number;
  /** What becomes true as the value crosses ABOVE this cutoff. */
  effectAbove: string;
}

const CUTOFFS: Cutoff[] = [
  {
    dimension: 'scale',
    at: 30,
    effectAbove: 'you leave "small" — a single box stops being enough',
  },
  {
    dimension: 'scale',
    at: 60,
    effectAbove: 'you hit "large" — read replicas / horizontal scaling kick in',
  },
  {
    dimension: 'scale',
    at: 80,
    effectAbove:
      'you hit "massive" — sharding / multi-region / NewSQL territory',
  },
  {
    dimension: 'readWrite',
    at: 40,
    effectAbove: 'load stops being write-heavy — read caches start paying off',
  },
  {
    dimension: 'readWrite',
    at: 65,
    effectAbove:
      'load becomes read-heavy — replicas + caching dominate the design',
  },
  {
    dimension: 'consistency',
    at: 70,
    effectAbove:
      'consistency becomes "strong" — write-through caches / NewSQL / CP tradeoffs',
  },
  {
    dimension: 'consistency',
    at: 35,
    effectAbove:
      'you leave "eventual ok" — native eventually-consistent stores get riskier',
  },
  {
    dimension: 'latency',
    at: 70,
    effectAbove: 'latency becomes "ultra-low" — edge caching + L4 balancing',
  },
  {
    dimension: 'burstiness',
    at: 60,
    effectAbove:
      'traffic becomes "spiky" — queues + autoscaling enter the picture',
  },
  {
    dimension: 'burstiness',
    at: 25,
    effectAbove: 'load stops being perfectly steady',
  },
  {
    dimension: 'durability',
    at: 70,
    effectAbove:
      'durability becomes critical — in-memory stores can no longer be the source of truth',
  },
  {
    dimension: 'budget',
    at: 30,
    effectAbove:
      'you leave "very cost-sensitive" — managed/serverless options open up',
  },
  {
    dimension: 'teamMaturity',
    at: 65,
    effectAbove:
      'team becomes "strong ops" — service mesh / self-run distributed systems become viable',
  },
];

/**
 * Hints for cutoffs the scenario sits within `window` points of.
 * Sorted nearest-first.
 */
export function nearbyThresholds(s: Scenario, window = 8): ThresholdHint[] {
  const hints: ThresholdHint[] = [];

  for (const c of CUTOFFS) {
    const value = s[c.dimension];
    const distance = Math.abs(value - c.at);
    if (distance > window) continue;

    const below = value < c.at;
    hints.push({
      dimension: c.dimension,
      distance,
      direction: below ? 'increase' : 'decrease',
      message: below
        ? `+${c.at - value} and ${c.effectAbove}.`
        : `−${value - c.at + 1} and you'd fall below the line where ${c.effectAbove}.`,
    });
  }

  return hints.sort((a, b) => a.distance - b.distance);
}
