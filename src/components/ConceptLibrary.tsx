import { useMemo, useState } from 'react';
import { CONCEPTS, CONCEPT_BY_ID } from '../data/concepts';
import { ResourceLinks } from './ResourceLinks';

// Browsable reference for every concept the engine reasons about. Backs the
// inline popovers with the full explanation, related concepts, and resources.
export function ConceptLibrary() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CONCEPTS;
    return CONCEPTS.filter(
      (c) =>
        c.term.toLowerCase().includes(q) ||
        c.short.toLowerCase().includes(q) ||
        c.long.toLowerCase().includes(q) ||
        c.aliases.some((a) => a.toLowerCase().includes(q)),
    );
  }, [query]);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-1 font-mono text-[11px] tracking-[2px] text-dim">
        CONCEPT LIBRARY
      </div>
      <p className="mb-4 text-[13px] leading-relaxed text-dim">
        The vocabulary behind every recommendation. These terms are also
        clickable inline wherever they appear in the app.
      </p>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search concepts…"
        aria-label="Search concepts"
        className="mb-5 w-full rounded-md border border-line bg-panel2 px-3 py-2 font-mono text-[13px] text-ink focus:border-accent"
      />

      <div className="flex flex-col gap-3">
        {filtered.map((c) => (
          <div
            key={c.id}
            id={`concept-${c.id}`}
            className="rounded-md border border-line bg-panel2 p-4"
          >
            <h3 className="mb-1.5 font-mono text-[15px] font-bold text-accent">
              {c.term}
            </h3>
            <p className="mb-2 text-[13px] leading-relaxed text-ink">
              {c.long}
            </p>

            {c.related.length > 0 && (
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-dim">
                  related
                </span>
                {c.related.map((rid) => {
                  const r = CONCEPT_BY_ID[rid];
                  if (!r) return null;
                  return (
                    <a
                      key={rid}
                      href={`#concept-${rid}`}
                      className="rounded bg-panel px-1.5 py-0.5 font-mono text-[10px] text-accent3 hover:text-accent"
                    >
                      {r.term}
                    </a>
                  );
                })}
              </div>
            )}

            <ResourceLinks resources={c.resources} />
          </div>
        ))}

        {filtered.length === 0 && (
          <p className="text-[13px] text-dim">No concepts match “{query}”.</p>
        )}
      </div>
    </div>
  );
}
