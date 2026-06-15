import { useMemo } from 'react';
import type { Architecture, Scenario, Severity } from '../types';
import { reviewArchitecture } from '../engine/review';

const SEV: Record<
  Severity,
  { border: string; text: string; icon: string; label: string }
> = {
  critical: {
    border: 'border-l-danger',
    text: 'text-danger',
    icon: '✕',
    label: 'critical',
  },
  warn: {
    border: 'border-l-accent2',
    text: 'text-accent2',
    icon: '▲',
    label: 'warning',
  },
  info: {
    border: 'border-l-accent3',
    text: 'text-accent3',
    icon: 'ℹ',
    label: 'note',
  },
};

export function ReviewPanel({
  scenario,
  arch,
}: {
  scenario: Scenario;
  arch: Architecture;
}) {
  const findings = useMemo(
    () => reviewArchitecture(scenario, arch),
    [scenario, arch],
  );

  return (
    <div>
      <div className="mb-3 font-mono text-[10.5px] uppercase tracking-[2px] text-dim">
        Architecture review — cross-component checks
      </div>
      <div className="flex flex-col gap-2.5">
        {findings.map((f, i) => {
          const sev = SEV[f.severity];
          return (
            <div
              key={i}
              className={`rounded-md border border-line ${sev.border} bg-panel2 p-3`}
              style={{ borderLeftWidth: 3 }}
            >
              <div className="mb-1 flex items-center gap-2">
                <span className={`font-mono text-xs ${sev.text}`} aria-hidden>
                  {sev.icon}
                </span>
                <span
                  className={`font-mono text-[9.5px] uppercase tracking-wider ${sev.text}`}
                >
                  {sev.label}
                </span>
                <span className="font-mono text-[13px] font-bold text-ink">
                  {f.title}
                </span>
              </div>
              <p className="mb-1.5 text-[12.5px] leading-relaxed text-dim">
                {f.detail}
              </p>
              <p className="text-[12.5px] leading-relaxed text-ink">
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-accent">
                  fix{' '}
                </span>
                {f.recommendation}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
