import { useEffect, useState } from 'react';
import type { Cloud, InternalStage, InternalView } from '../types';
import { Glossarized } from './Glossarized';

const CLOUD_LABEL: Record<Exclude<Cloud, 'agnostic'>, string> = {
  aws: 'AWS',
  gcp: 'GCP',
  azure: 'Azure',
};

/** Resolve a stage's provider example to the active cloud (fallback: agnostic). */
function providerFor(
  stage: InternalStage,
  cloud: Cloud,
): { tag: string; name: string } | null {
  if (!stage.providers) return null;
  if (cloud === 'agnostic')
    return { tag: 'e.g.', name: stage.providers.agnostic };
  const name = stage.providers[cloud] ?? stage.providers.agnostic;
  return { tag: CLOUD_LABEL[cloud], name };
}

// The zoomed-in "inside the box" view. Animates in from the clicked box's
// position (transform-origin set by the caller) and shows the component's
// scenario-driven sub-pipeline.
export function ComponentDetail({
  view,
  cloud,
  originPct,
  closing,
  onClose,
}: {
  view: InternalView;
  cloud: Cloud;
  originPct: { x: number; y: number };
  closing: boolean;
  onClose: () => void;
}) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setEntered(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const open = entered && !closing;

  return (
    <div className="absolute inset-0 z-30">
      {/* backdrop */}
      <button
        type="button"
        aria-label="Close component detail"
        onClick={onClose}
        className={`absolute inset-0 cursor-zoom-out bg-bg/70 backdrop-blur-[2px] transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        tabIndex={-1}
      />

      {/* zooming panel */}
      <div
        role="dialog"
        aria-label={`Inside ${view.title}`}
        style={{ transformOrigin: `${originPct.x}% ${originPct.y}%` }}
        className={`absolute inset-0 flex flex-col overflow-hidden rounded-md border border-accent/40 bg-panel shadow-2xl transition-all duration-200 ease-out ${
          open ? 'scale-100 opacity-100' : 'scale-[0.35] opacity-0'
        }`}
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3 border-b border-line bg-panel2 px-4 py-3">
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[2px] text-dim">
              inside · {view.title}
            </div>
            <div className="mt-0.5 truncate font-mono text-sm font-bold text-ink">
              {view.pick}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded border border-line bg-panel px-2.5 py-1 font-mono text-[11px] text-dim transition-colors hover:border-accent hover:text-accent"
          >
            ← back
          </button>
        </div>

        {/* body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
          <p className="mb-4 text-[12.5px] leading-relaxed text-dim">
            <Glossarized text={view.summary} />
          </p>

          <ol className="relative">
            {view.stages.map((st, i) => {
              const prov = providerFor(st, cloud);
              const last = i === view.stages.length - 1;
              return (
                <li key={st.id} className="relative pb-3 pl-7 last:pb-0">
                  {/* connector rail */}
                  {!last && (
                    <span
                      aria-hidden
                      className="absolute left-[10px] top-6 bottom-0 w-px bg-line"
                    />
                  )}
                  <span
                    aria-hidden
                    className="absolute left-0 top-1 flex h-[21px] w-[21px] items-center justify-center rounded-full border border-accent/50 bg-panel2 font-mono text-[10px] text-accent"
                  >
                    {i + 1}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[13px] font-bold text-ink">
                      {st.label}
                    </span>
                    {prov && (
                      <span className="rounded bg-panel2 px-1.5 py-0.5 font-mono text-[10px] text-accent3">
                        {prov.tag} {prov.name}
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 text-[12.5px] font-medium text-ink/90">
                    {st.role}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-dim">
                    <Glossarized text={st.detail} />
                  </p>
                  {st.when && (
                    <p className="mt-1 font-mono text-[10.5px] text-accent2">
                      ▸ present because {st.when}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
