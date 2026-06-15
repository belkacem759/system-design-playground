import { useState } from 'react';
import type {
  Architecture,
  CapacityInputs,
  ComponentKey,
  Scenario,
} from '../types';
import { COMPONENTS } from '../engine';
import { RecCard } from './RecCard';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { ReasoningTrace } from './ReasoningTrace';
import { WhatChanged } from './WhatChanged';
import { ThresholdHints } from './ThresholdHints';
import { CapacityPanel } from './CapacityPanel';
import { ReviewPanel } from './ReviewPanel';
import { GrowthTimeline } from './GrowthTimeline';
import { ExportButton } from './ExportButton';
import { SegmentedControl } from './primitives/SegmentedControl';
import type { PickChange } from '../hooks/useWhatChanged';

type View = 'cards' | 'diagram' | 'capacity' | 'review' | 'growth' | 'trace';

// border-left accent per component, cycling the palette.
const ACCENT_BORDER = [
  'border-l-accent',
  'border-l-accent3',
  'border-l-accent2',
  'border-l-danger',
];

export function ResultsPanel({
  scenario,
  arch,
  capacity,
  changes,
  highlighted,
}: {
  scenario: Scenario;
  arch: Architecture;
  capacity: CapacityInputs;
  changes: PickChange[];
  highlighted: Set<ComponentKey>;
}) {
  const [view, setView] = useState<View>('cards');

  return (
    <div>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono text-[11px] tracking-[2px] text-dim">
          RECOMMENDED ARCHITECTURE
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl<View>
            ariaLabel="Result view"
            variant="row"
            options={[
              { id: 'cards', label: '▤ Cards' },
              { id: 'diagram', label: '◫ Diagram' },
              { id: 'capacity', label: '∑ Capacity' },
              { id: 'review', label: '✓ Review' },
              { id: 'growth', label: '↗ Growth' },
              { id: 'trace', label: '⌗ Trace' },
            ]}
            value={view}
            onChange={setView}
          />
          <ExportButton scenario={scenario} arch={arch} />
        </div>
      </div>

      <WhatChanged changes={changes} />
      <ThresholdHints scenario={scenario} />

      {view === 'cards' &&
        COMPONENTS.map((comp, i) => (
          <RecCard
            key={comp.key}
            meta={comp}
            rec={arch.recommendations[comp.key]}
            accentClass={
              ACCENT_BORDER[i % ACCENT_BORDER.length] ?? 'border-l-accent'
            }
            highlighted={highlighted.has(comp.key)}
          />
        ))}

      {view === 'diagram' && (
        <div className="rounded-md border border-line bg-panel2 p-4">
          <ArchitectureDiagram
            scenario={scenario}
            arch={arch}
            highlighted={highlighted}
          />
          <p className="mt-2 text-center text-[11px] text-dim">
            Client → edge → load balancer → API → app, fanning out to backing
            services.{' '}
            <span className="text-accent">Click any box to look inside</span> —
            it expands into the sub-pieces that run there for this workload.
          </p>
        </div>
      )}

      {view === 'capacity' && (
        <CapacityPanel arch={arch} capacity={capacity} cloud={scenario.cloud} />
      )}

      {view === 'review' && <ReviewPanel scenario={scenario} arch={arch} />}

      {view === 'growth' && <GrowthTimeline scenario={scenario} />}

      {view === 'trace' && <ReasoningTrace arch={arch} />}
    </div>
  );
}
