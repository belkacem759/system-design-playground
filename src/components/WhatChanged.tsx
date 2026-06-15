import type { PickChange } from '../hooks/useWhatChanged';

// The key learning moment: surface which recommendation just flipped and to what.
export function WhatChanged({ changes }: { changes: PickChange[] }) {
  if (changes.length === 0) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-3.5 rounded-md border border-accent/40 bg-accent/5 p-3"
    >
      <div className="mb-1 font-mono text-[10px] uppercase tracking-[2px] text-accent">
        ⟳ What changed
      </div>
      <ul className="flex flex-col gap-1">
        {changes.map((c) => (
          <li key={c.component} className="text-[12.5px] leading-snug text-ink">
            <span className="font-bold">{c.label}:</span>{' '}
            <span className="text-dim line-through">{c.from}</span>{' '}
            <span aria-hidden className="text-accent">
              →
            </span>{' '}
            <span className="text-accent">{c.to}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
