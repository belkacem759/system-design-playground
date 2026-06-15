import { useEffect, useRef, useState } from 'react';
import type { Architecture, ComponentKey } from '../types';
import { COMPONENTS } from '../engine';

export interface PickChange {
  component: ComponentKey;
  label: string;
  from: string;
  to: string;
}

/**
 * Detects when a recommendation's `pick` flips between scenario states — the
 * key learning moment. Returns the most recent batch of changes and the set of
 * currently-highlighted components (auto-clears after `holdMs`).
 */
export function useWhatChanged(arch: Architecture, holdMs = 2600) {
  const prevPicks = useRef<Record<string, string> | null>(null);
  const [changes, setChanges] = useState<PickChange[]>([]);
  const [highlighted, setHighlighted] = useState<Set<ComponentKey>>(new Set());

  useEffect(() => {
    const current: Record<string, string> = {};
    for (const comp of COMPONENTS) {
      current[comp.key] = arch.recommendations[comp.key].pick;
    }

    if (prevPicks.current) {
      const diffs: PickChange[] = [];
      for (const comp of COMPONENTS) {
        const from = prevPicks.current[comp.key];
        const to = current[comp.key] ?? '';
        if (from !== undefined && from !== to) {
          diffs.push({ component: comp.key, label: comp.label, from, to });
        }
      }
      if (diffs.length > 0) {
        setChanges(diffs);
        setHighlighted(new Set(diffs.map((d) => d.component)));
      }
    }

    prevPicks.current = current;
  }, [arch]);

  useEffect(() => {
    if (highlighted.size === 0) return;
    const t = setTimeout(() => setHighlighted(new Set()), holdMs);
    return () => clearTimeout(t);
  }, [highlighted, holdMs]);

  return { changes, highlighted };
}
