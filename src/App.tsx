import { useState } from 'react';
import { useScenarioStore } from './store/scenarioStore';
import { useArchitecture } from './hooks/useArchitecture';
import { useWhatChanged } from './hooks/useWhatChanged';
import { ScenarioControls } from './components/ScenarioControls';
import { CapacityControls } from './components/CapacityControls';
import { ResultsPanel } from './components/ResultsPanel';
import { Wizard } from './components/Wizard';
import { LearnView } from './components/LearnView';
import { CaseStudyPicker } from './components/CaseStudyPicker';
import { ShareButton } from './components/ShareButton';
import { ThemeToggle } from './components/ThemeToggle';
import { useTheme } from './hooks/useTheme';
import { SegmentedControl } from './components/primitives/SegmentedControl';
import { CLOUD_OPTIONS } from './data/scenario';
import type { CaseStudy } from './data/caseStudies';
import type { Cloud } from './types';

type Mode = 'sandbox' | 'wizard' | 'learn';

export default function App() {
  const scenario = useScenarioStore((s) => s.scenario);
  const capacity = useScenarioStore((s) => s.capacity);
  const setCloud = useScenarioStore((s) => s.setCloud);
  const reset = useScenarioStore((s) => s.reset);

  const arch = useArchitecture(scenario);
  const { changes, highlighted } = useWhatChanged(arch);
  const { theme, toggle: toggleTheme } = useTheme();

  const [mode, setMode] = useState<Mode>('sandbox');
  const [wizardDone, setWizardDone] = useState(false);
  const [caseStudy, setCaseStudy] = useState<CaseStudy | null>(null);

  function switchMode(m: Mode) {
    setMode(m);
    if (m === 'wizard') setWizardDone(false);
  }

  return (
    <div className="theme-transition min-h-screen bg-bg pb-16 text-ink">
      <header className="border-b border-line bg-gradient-to-b from-panel2 to-bg px-7 py-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] tracking-[3px] text-accent">
              ◆ SYSTEM DESIGN DECISION PLAYGROUND
            </span>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
          <h1 className="mb-2 font-mono text-[25px] font-bold leading-tight">
            Tune the requirements. See the architecture change.
          </h1>
          <p className="max-w-2xl text-[13.5px] leading-relaxed text-dim">
            Adjust a system's characteristics and watch the recommended
            components update — with the{' '}
            <span className="text-accent">why</span>, the{' '}
            <span className="text-danger">tradeoffs</span>, the{' '}
            <span className="text-accent3">real-world uses</span>, concrete{' '}
            <span className="text-accent2">cloud services</span>, and{' '}
            <span className="text-accent">back-of-envelope numbers</span>. The
            reasoning is the product.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <SegmentedControl<Mode>
              ariaLabel="Mode"
              variant="row"
              options={[
                { id: 'sandbox', label: '◇ Slider Sandbox' },
                { id: 'wizard', label: '→ Guided Wizard' },
                { id: 'learn', label: '📖 Learn' },
              ]}
              value={mode}
              onChange={switchMode}
            />
            <div className="ml-auto flex flex-wrap items-center gap-3">
              {mode === 'sandbox' && (
                <CaseStudyPicker
                  selectedId={caseStudy?.id ?? ''}
                  onPick={setCaseStudy}
                />
              )}
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-dim">
                  cloud
                </span>
                <SegmentedControl<Cloud>
                  ariaLabel="Cloud provider"
                  variant="row"
                  options={CLOUD_OPTIONS.map((c) => ({
                    id: c.id,
                    label: c.label,
                  }))}
                  value={scenario.cloud}
                  onChange={setCloud}
                />
              </div>
              <ShareButton />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-7 pt-7">
        {mode === 'sandbox' ? (
          <>
            {caseStudy && (
              <div className="mb-5 rounded-md border border-accent3/30 bg-accent3/5 p-3.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-bold text-accent3">
                    {caseStudy.name}
                  </span>
                  <button
                    onClick={() => setCaseStudy(null)}
                    className="font-mono text-[11px] text-dim hover:text-ink"
                    aria-label="Dismiss case study notes"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-[12.5px] leading-relaxed text-dim">
                  {caseStudy.narrative}
                </p>
              </div>
            )}
            <div className="grid items-start gap-7 md:grid-cols-[minmax(260px,320px)_1fr]">
              <div className="md:sticky md:top-4 md:max-h-[calc(100vh-2rem)] md:overflow-y-auto md:pr-1">
                <ScenarioControls />
                <CapacityControls />
              </div>
              <ResultsPanel
                scenario={scenario}
                arch={arch}
                capacity={capacity}
                changes={changes}
                highlighted={highlighted}
              />
            </div>
          </>
        ) : mode === 'learn' ? (
          <LearnView />
        ) : !wizardDone ? (
          <Wizard onComplete={() => setWizardDone(true)} />
        ) : (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="font-mono text-[11px] tracking-[2px] text-dim">
                YOUR ARCHITECTURE
              </div>
              <button
                onClick={() => {
                  reset();
                  setWizardDone(false);
                }}
                className="rounded border border-line bg-panel2 px-3.5 py-1.5 font-mono text-xs text-ink hover:border-accent"
              >
                ↺ start over
              </button>
            </div>
            <ResultsPanel
              scenario={scenario}
              arch={arch}
              capacity={capacity}
              changes={changes}
              highlighted={highlighted}
            />
          </div>
        )}

        <footer className="mt-8 border-t border-line pt-4 text-[11.5px] leading-relaxed text-dim">
          <span className="font-mono text-accent2">Interview tip:</span> the
          slider relationships ARE the talking points. "It depends" is the right
          instinct — these controls show what it depends <em>on</em>. State your
          assumptions for each dimension before you pick a tool.
        </footer>
      </main>
    </div>
  );
}
