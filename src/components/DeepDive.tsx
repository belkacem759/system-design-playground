import { useState } from 'react';
import type { CapabilityTag } from '../types';
import { CAPABILITY_CONCEPTS, CONCEPT_BY_ID } from '../data/concepts';
import { ResourceLinks } from './ResourceLinks';

// Maps a recommendation's capabilities to the underlying concepts and shows the
// mechanism-level "why it works" + resources. This is the bridge from "what to
// pick" to "understand it deeply enough to defend it."
export function DeepDive({ capabilities }: { capabilities: CapabilityTag[] }) {
  const [open, setOpen] = useState(false);

  const conceptIds: string[] = [];
  for (const cap of capabilities) {
    for (const id of CAPABILITY_CONCEPTS[cap] ?? []) {
      if (!conceptIds.includes(id)) conceptIds.push(id);
    }
  }
  if (conceptIds.length === 0) return null;

  return (
    <div className="mt-3 border-t border-line pt-2.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-accent hover:text-ink"
      >
        <span aria-hidden>{open ? '▾' : '▸'}</span>
        go deeper — how it works
      </button>

      {open && (
        <div className="mt-2 flex flex-col gap-2.5">
          {conceptIds.map((id) => {
            const c = CONCEPT_BY_ID[id];
            if (!c) return null;
            return (
              <div
                key={id}
                className="rounded border border-line bg-panel p-2.5"
              >
                <div className="mb-1 font-mono text-[11px] font-bold text-accent">
                  {c.term}
                </div>
                <p className="text-[12px] leading-relaxed text-dim">{c.long}</p>
                <ResourceLinks resources={c.resources} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
