import { useScenarioStore } from '../store/scenarioStore';
import { DATA_SHAPES, SLIDERS } from '../data/scenario';
import { Slider } from './primitives/Slider';
import { SegmentedControl } from './primitives/SegmentedControl';
import type { DataShape } from '../types';

export function ScenarioControls() {
  const scenario = useScenarioStore((s) => s.scenario);
  const setSlider = useScenarioStore((s) => s.setSlider);
  const setDataShape = useScenarioStore((s) => s.setDataShape);

  return (
    <div className="rounded-lg border border-line bg-panel p-5">
      <div className="mb-4 font-mono text-[11px] tracking-[2px] text-dim">
        REQUIREMENTS
      </div>

      <div className="mb-5">
        <div className="mb-2 font-mono text-[13px]">Data shape</div>
        <SegmentedControl<DataShape>
          ariaLabel="Data shape"
          options={DATA_SHAPES.map((d) => ({
            id: d.id,
            label: d.label,
            sub: d.sub,
          }))}
          value={scenario.dataShape}
          onChange={setDataShape}
        />
      </div>

      {SLIDERS.map((s) => (
        <Slider
          key={s.key}
          label={s.label}
          value={scenario[s.key]}
          onChange={(v) => setSlider(s.key, v)}
          left={s.left}
          right={s.right}
          colorClass={`text-${s.color}`}
          accentVar={`rgb(var(--color-${s.color}))`}
        />
      ))}
    </div>
  );
}
