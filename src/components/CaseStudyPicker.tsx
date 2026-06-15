import type { CaseStudy } from '../data/caseStudies';
import { CASE_STUDIES } from '../data/caseStudies';
import { useScenarioStore } from '../store/scenarioStore';

// Presets that pre-fill a real-world workload. Native <select> keeps it
// keyboard-accessible and compact in the header.
export function CaseStudyPicker({
  selectedId,
  onPick,
}: {
  selectedId: string;
  onPick: (study: CaseStudy | null) => void;
}) {
  const applyPreset = useScenarioStore((s) => s.applyPreset);

  return (
    <label className="flex items-center gap-2">
      <span className="font-mono text-[10.5px] uppercase tracking-wider text-dim">
        case study
      </span>
      <select
        value={selectedId}
        onChange={(e) => {
          const study =
            CASE_STUDIES.find((c) => c.id === e.target.value) ?? null;
          if (study) applyPreset(study.scenario, study.capacity);
          onPick(study);
        }}
        className="rounded border border-line bg-panel2 px-2.5 py-1.5 font-mono text-xs text-ink focus:border-accent"
      >
        <option value="">Custom…</option>
        {CASE_STUDIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}
