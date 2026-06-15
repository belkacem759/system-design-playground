import { useState } from 'react';
import { WIZARD_STEPS } from '../data/wizard';
import { defaultScenario } from '../data/scenario';
import { useScenarioStore } from '../store/scenarioStore';
import type { Scenario } from '../types';

// Guided, step-by-step path that builds a Scenario and commits it to the shared
// store on completion (preserving the cloud chosen via the toggle).
export function Wizard({ onComplete }: { onComplete: () => void }) {
  const currentCloud = useScenarioStore((s) => s.scenario.cloud);
  const applyScenario = useScenarioStore((s) => s.applyScenario);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<Scenario>>({});

  const s = WIZARD_STEPS[step]!;

  function choose(value: number | string) {
    const next = { ...answers, [s.key]: value };
    setAnswers(next);
    if (step + 1 < WIZARD_STEPS.length) {
      setStep(step + 1);
    } else {
      applyScenario({
        ...defaultScenario,
        ...next,
        cloud: currentCloud,
      } as Scenario);
      onComplete();
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex gap-1.5" aria-hidden>
        {WIZARD_STEPS.map((_, i) => (
          <div
            key={i}
            className={`h-[3px] flex-1 rounded ${i <= step ? 'bg-accent' : 'bg-line'}`}
          />
        ))}
      </div>

      <div className="mb-3 font-mono text-[11px] tracking-[2px] text-dim">
        STEP {step + 1} / {WIZARD_STEPS.length}
      </div>
      <h2 className="mb-2.5 font-mono text-xl font-bold leading-snug">{s.q}</h2>
      <p className="mb-6 border-l-2 border-accent pl-3 text-[13px] leading-relaxed text-dim">
        {s.hint}
      </p>

      <div className="flex flex-col gap-2.5">
        {s.options.map((o) => (
          <button
            key={String(o.v)}
            onClick={() => choose(o.v)}
            className="rounded-lg border border-line bg-panel p-3.5 text-left transition-colors hover:border-accent hover:bg-panel2"
          >
            <div className="mb-0.5 font-mono text-[14.5px] font-semibold text-ink">
              {o.label}
            </div>
            <div className="text-[12.5px] text-dim">{o.sub}</div>
          </button>
        ))}
      </div>

      {step > 0 && (
        <button
          onClick={() => setStep(step - 1)}
          className="mt-4 font-mono text-[12.5px] text-dim hover:text-ink"
        >
          ← back
        </button>
      )}
    </div>
  );
}
