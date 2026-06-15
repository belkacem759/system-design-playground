import { useState } from 'react';
import { useScenarioStore } from '../store/scenarioStore';
import { CAPACITY_FIELDS } from '../data/capacity';
import { formatCount } from '../engine/capacity';

// Quantitative inputs that drive the back-of-envelope math. Collapsible so the
// sidebar stays calm for users who only want the qualitative sliders.
export function CapacityControls() {
  const capacity = useScenarioStore((s) => s.capacity);
  const setCapacity = useScenarioStore((s) => s.setCapacity);
  const [open, setOpen] = useState(true);

  return (
    <div className="mt-5 border-t border-line pt-4">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mb-3 flex w-full items-center justify-between font-mono text-[11px] tracking-[2px] text-dim hover:text-ink"
      >
        <span>CAPACITY (back-of-envelope)</span>
        <span aria-hidden>{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="flex flex-col gap-3">
          {CAPACITY_FIELDS.map((f) => {
            const id = `cap-${f.key}`;
            const value = capacity[f.key];
            return (
              <div key={f.key}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor={id}
                    className="font-mono text-[12px] text-ink"
                  >
                    {f.label}
                  </label>
                  <span className="font-mono text-[10px] text-dim">
                    {f.hint}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    id={id}
                    type="number"
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    value={value}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isFinite(n))
                        setCapacity(f.key, Math.min(f.max, Math.max(f.min, n)));
                    }}
                    className="w-full rounded border border-line bg-panel2 px-2 py-1 font-mono text-[12px] text-ink focus:border-accent"
                  />
                  {f.suffix && (
                    <span className="font-mono text-[11px] text-dim">
                      {f.suffix}
                    </span>
                  )}
                </div>
                {f.key === 'dau' && (
                  <div className="mt-0.5 text-right font-mono text-[10px] text-accent3">
                    {formatCount(value)} users
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
