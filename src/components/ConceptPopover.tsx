import { useId, useState } from 'react';
import { CONCEPT_BY_ID } from '../data/concepts';

// An inline, dotted-underlined term that reveals a short definition on hover or
// keyboard focus. Accessible: it's a button with aria-describedby pointing at
// the popover, dismissible with Escape.
export function ConceptPopover({
  conceptId,
  children,
}: {
  conceptId: string;
  children: React.ReactNode;
}) {
  const concept = CONCEPT_BY_ID[conceptId];
  const [open, setOpen] = useState(false);
  const id = useId();

  if (!concept) return <>{children}</>;

  return (
    <span className="relative inline-block">
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
        className="cursor-help border-b border-dotted border-accent/60 text-inherit"
      >
        {children}
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full left-0 z-20 mb-1 block w-64 rounded-md border border-line bg-panel p-2.5 text-left shadow-lg"
        >
          <span className="mb-1 block font-mono text-[11px] font-bold text-accent">
            {concept.term}
          </span>
          <span className="block text-[12px] leading-snug text-dim">
            {concept.short}
          </span>
        </span>
      )}
    </span>
  );
}
