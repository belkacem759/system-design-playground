import { useMemo } from 'react';
import type { Scenario } from '../types';
import { buildGrowthPath } from '../engine/timeline';

// Holds every dimension fixed except scale and shows how the architecture should
// evolve from MVP to millions of users — what breaks first, what to migrate to.
export function GrowthTimeline({ scenario }: { scenario: Scenario }) {
  const stages = useMemo(() => buildGrowthPath(scenario), [scenario]);

  return (
    <div>
      <div className="mb-1 font-mono text-[10.5px] uppercase tracking-[2px] text-dim">
        Growth path — same workload, scaled up
      </div>
      <p className="mb-4 text-[11.5px] leading-relaxed text-dim">
        Every dimension held fixed except{' '}
        <span className="text-accent3">scale</span>. This is how the design
        should evolve as you grow.
      </p>

      <ol className="relative ml-2 border-l border-line">
        {stages.map((stage) => (
          <li key={stage.id} className="mb-5 ml-5">
            <span className="absolute -left-[6.5px] mt-1 h-3 w-3 rounded-full border-2 border-bg bg-accent" />
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-sm font-bold text-ink">
                {stage.label}
              </span>
              <span className="font-mono text-[11px] text-dim">
                {stage.approxUsers}
              </span>
              <span className="font-mono text-[10px] text-accent3">
                scale {stage.scale}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] leading-snug text-accent2">
              {stage.headline}
            </p>
            {stage.changes.length > 0 && (
              <ul className="mt-1.5 flex flex-col gap-1">
                {stage.changes.map((c) => (
                  <li
                    key={c.component}
                    className="text-[11.5px] leading-snug text-dim"
                  >
                    <span className="font-semibold text-ink">{c.label}:</span>{' '}
                    <span className="line-through">{c.from}</span>{' '}
                    <span aria-hidden className="text-accent">
                      →
                    </span>{' '}
                    <span className="text-accent">{c.to}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
