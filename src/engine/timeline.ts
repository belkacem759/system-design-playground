import type {
  ComponentKey,
  GrowthChange,
  GrowthStage,
  Scenario,
} from '../types';
import { COMPONENTS, runEngine } from './index';

// ============================================================
//  GROWTH PATH
//  Holds every dimension fixed EXCEPT scale, sweeps it across
//  representative stages, runs the engine at each, and diffs the
//  picks stage-to-stage. The result is "what breaks first and what
//  to migrate to" as you grow from an MVP to millions of users.
// ============================================================

interface StageDef {
  id: string;
  label: string;
  scale: number;
  approxUsers: string;
}

const STAGES: StageDef[] = [
  { id: 'mvp', label: 'MVP', scale: 15, approxUsers: '< 10k users' },
  {
    id: 'early',
    label: 'Early traction',
    scale: 40,
    approxUsers: '~100k users',
  },
  { id: 'growth', label: 'Growth', scale: 65, approxUsers: '~1M users' },
  { id: 'large', label: 'Large', scale: 85, approxUsers: '~10M users' },
  { id: 'massive', label: 'Massive', scale: 97, approxUsers: '100M+ users' },
];

// Which component's change is most "headline-worthy" first.
const HEADLINE_PRIORITY: ComponentKey[] = [
  'database',
  'scaling',
  'messaging',
  'cache',
  'loadBalancing',
  'search',
  'apiLayer',
  'cdn',
];

export function buildGrowthPath(scenario: Scenario): GrowthStage[] {
  const stages: GrowthStage[] = [];
  let prevPicks: Record<ComponentKey, string> | null = null;

  for (const def of STAGES) {
    const arch = runEngine({ ...scenario, scale: def.scale });
    const picks = {} as Record<ComponentKey, string>;
    for (const comp of COMPONENTS) {
      picks[comp.key] = arch.recommendations[comp.key].pick;
    }

    const changes: GrowthChange[] = [];
    if (prevPicks) {
      for (const comp of COMPONENTS) {
        const from = prevPicks[comp.key];
        const to = picks[comp.key];
        if (from !== to) {
          changes.push({ component: comp.key, label: comp.label, from, to });
        }
      }
    }

    stages.push({
      id: def.id,
      label: def.label,
      scale: def.scale,
      approxUsers: def.approxUsers,
      changes,
      headline: headlineFor(def.label, changes, prevPicks === null),
    });

    prevPicks = picks;
  }

  return stages;
}

function headlineFor(
  label: string,
  changes: GrowthChange[],
  isFirst: boolean,
): string {
  if (isFirst) return `Starting point — keep it boring and simple.`;
  if (changes.length === 0)
    return `Architecture holds — no change needed at ${label.toLowerCase()} yet.`;

  const lead =
    HEADLINE_PRIORITY.map((k) => changes.find((c) => c.component === k)).find(
      Boolean,
    ) ?? changes[0]!;

  const others = changes.length - 1;
  const tail =
    others > 0 ? ` (and ${others} other change${others > 1 ? 's' : ''})` : '';
  return `${lead.label}: ${lead.from} → ${lead.to}${tail}.`;
}

export { STAGES as GROWTH_STAGES };
