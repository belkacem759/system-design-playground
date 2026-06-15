import type {
  Architecture,
  ComponentKey,
  ComponentMeta,
  Recommendation,
  Recommender,
  Scenario,
  TraceEntry,
} from '../types';
import { resolveCloudServices } from './cloud';
import { recommendDatabase } from './recommenders/database';
import { recommendCache } from './recommenders/cache';
import { recommendMessaging } from './recommenders/messaging';
import { recommendLoadBalancing } from './recommenders/loadBalancing';
import { recommendScaling } from './recommenders/scaling';
import { recommendApiLayer } from './recommenders/apiLayer';
import { recommendCdn } from './recommenders/cdn';
import { recommendSearch } from './recommenders/search';

// ============================================================
//  ENGINE ENTRY POINT
//  runEngine(scenario) -> Architecture. Pure, no React.
//  The registry order is also the diagram/render order.
// ============================================================

interface RegistryItem extends ComponentMeta {
  fn: Recommender;
}

export const COMPONENTS: RegistryItem[] = [
  { key: 'database', label: 'Database', icon: '▤', fn: recommendDatabase },
  { key: 'cache', label: 'Caching', icon: '◈', fn: recommendCache },
  { key: 'messaging', label: 'Messaging', icon: '⇄', fn: recommendMessaging },
  {
    key: 'loadBalancing',
    label: 'Load Balancing',
    icon: '⊟',
    fn: recommendLoadBalancing,
  },
  { key: 'scaling', label: 'Scaling', icon: '△', fn: recommendScaling },
  {
    key: 'apiLayer',
    label: 'API / Proxy Layer',
    icon: '⊞',
    fn: recommendApiLayer,
  },
  { key: 'cdn', label: 'CDN / Edge', icon: '◰', fn: recommendCdn },
  { key: 'search', label: 'Search', icon: '⌕', fn: recommendSearch },
];

export const COMPONENT_META: Record<ComponentKey, ComponentMeta> =
  Object.fromEntries(
    COMPONENTS.map(({ key, label, icon }) => [key, { key, label, icon }]),
  ) as Record<ComponentKey, ComponentMeta>;

export function runEngine(scenario: Scenario): Architecture {
  const recommendations = {} as Record<ComponentKey, Recommendation>;
  const trace: TraceEntry[] = [];

  for (const comp of COMPONENTS) {
    const raw = comp.fn(scenario);

    const recommendation: Recommendation = {
      ...raw,
      cloudServices: resolveCloudServices(raw.capabilities, scenario.cloud),
    };
    recommendations[comp.key] = recommendation;

    for (const reason of raw.reasons) {
      trace.push({ component: comp.key, label: comp.label, reason });
    }
  }

  return { recommendations, trace };
}

// Re-export for convenience.
export { resolveCloudServices } from './cloud';
