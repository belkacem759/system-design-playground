import { useMemo } from 'react';
import type { Scenario } from '../types';
import { nearbyThresholds } from '../engine/thresholds';

// "You're near a cliff." Surfaces sliders sitting close to a rule boundary so
// the learner sees where the decisions flip — the moment between flips.
export function ThresholdHints({ scenario }: { scenario: Scenario }) {
  const hints = useMemo(() => nearbyThresholds(scenario), [scenario]);
  if (hints.length === 0) return null;

  return (
    <div className="mb-3.5 rounded-md border border-accent2/30 bg-accent2/5 p-2.5">
      <div className="mb-1 font-mono text-[9.5px] uppercase tracking-[2px] text-accent2">
        ◷ near a threshold
      </div>
      <ul className="flex flex-col gap-0.5">
        {hints.slice(0, 3).map((h, i) => (
          <li key={i} className="text-[11.5px] leading-snug text-dim">
            <span className="font-mono text-[10px] uppercase tracking-wide text-accent2">
              {h.dimension}
            </span>{' '}
            {h.message}
          </li>
        ))}
      </ul>
    </div>
  );
}
