import type { Architecture } from '../types';
import { COMPONENTS } from '../engine';

// Glass-box view: every rule that fired, in plain English, grouped by component.
export function ReasoningTrace({ arch }: { arch: Architecture }) {
  return (
    <div className="rounded-md border border-line bg-panel2 p-4">
      <div className="mb-3 font-mono text-[10.5px] uppercase tracking-[2px] text-dim">
        Reasoning trace — rules that fired
      </div>
      <div className="flex flex-col gap-3">
        {COMPONENTS.map((comp) => {
          const entries = arch.trace.filter((t) => t.component === comp.key);
          if (entries.length === 0) return null;
          return (
            <div key={comp.key}>
              <div className="mb-1 flex items-center gap-2">
                <span aria-hidden className="text-dim">
                  {comp.icon}
                </span>
                <span className="font-mono text-[11px] font-bold text-ink">
                  {comp.label}
                </span>
                <span className="font-mono text-[11px] text-dim">
                  → {arch.recommendations[comp.key].pick}
                </span>
              </div>
              <ul className="ml-5 flex flex-col gap-1 border-l border-line pl-3">
                {entries.map((e, i) => (
                  <li
                    key={i}
                    className="flex gap-2 text-[12px] leading-snug text-dim"
                  >
                    <span className="mt-[2px] inline-block shrink-0 rounded bg-panel px-1 py-px font-mono text-[9px] uppercase tracking-wide text-accent2">
                      {e.reason.dimension}
                    </span>
                    <span>{e.reason.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
