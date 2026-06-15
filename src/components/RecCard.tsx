import type { ComponentMeta, Recommendation } from '../types';
import { ConfidenceBadge } from './primitives/ConfidenceBadge';
import { Glossarized } from './Glossarized';
import { DeepDive } from './DeepDive';

interface RowProps {
  tag: string;
  colorClass: string;
  children: React.ReactNode;
}
function Row({ tag, colorClass, children }: RowProps) {
  return (
    <div className="mb-1.5 flex gap-2.5">
      <span
        className={`min-w-[64px] pt-0.5 font-mono text-[9.5px] font-bold tracking-wide ${colorClass}`}
      >
        {tag}
      </span>
      <span className="text-[13px] leading-relaxed text-dim">{children}</span>
    </div>
  );
}

interface RecCardProps {
  meta: ComponentMeta;
  rec: Recommendation;
  accentClass: string; // border-left color class
  highlighted?: boolean;
}

export function RecCard({ meta, rec, accentClass, highlighted }: RecCardProps) {
  return (
    <article
      className={`mb-3.5 rounded-md border border-line bg-panel2 p-4 transition-shadow ${accentClass} ${
        highlighted ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''
      }`}
      style={{ borderLeftWidth: 3 }}
      aria-label={`${meta.label} recommendation`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span aria-hidden className="text-[15px] text-dim">
            {meta.icon}
          </span>
          <span className="font-mono text-[10.5px] uppercase tracking-[2px] text-dim">
            {meta.label}
          </span>
        </div>
        <ConfidenceBadge confidence={rec.confidence} />
      </div>

      <h3 className="mb-2.5 font-mono text-base font-bold leading-tight text-ink">
        {rec.pick}
      </h3>

      <Row tag="WHY" colorClass="text-accent">
        <Glossarized text={rec.why} />
      </Row>
      <Row tag="TRADEOFFS" colorClass="text-danger">
        <Glossarized text={rec.tradeoffs} />
      </Row>
      <Row tag="USED IN" colorClass="text-accent3">
        {rec.examples}
      </Row>
      <Row tag="ALT" colorClass="text-accent2">
        {rec.alternatives}
      </Row>

      {rec.reasons.length > 0 && (
        <div className="mt-3 border-t border-line pt-2.5">
          <div className="mb-1.5 font-mono text-[9.5px] uppercase tracking-wider text-dim">
            chosen because
          </div>
          <ul className="flex flex-col gap-1">
            {rec.reasons.map((r, i) => (
              <li
                key={i}
                className="flex gap-2 text-[12px] leading-snug text-dim"
              >
                <span
                  className="mt-[3px] inline-block shrink-0 rounded bg-panel px-1 py-px font-mono text-[9px] uppercase tracking-wide text-accent"
                  aria-hidden
                >
                  {r.dimension}
                </span>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {rec.cloudServices && rec.cloudServices.length > 0 && (
        <div className="mt-3 rounded border border-line bg-panel p-2.5">
          <div className="mb-1.5 font-mono text-[9.5px] uppercase tracking-wider text-accent3">
            {rec.cloudServices[0]?.provider} services
          </div>
          <ul className="flex flex-col gap-1.5">
            {rec.cloudServices.map((svc, i) => (
              <li key={i} className="text-[12px] leading-snug">
                <span className="font-semibold text-ink">{svc.service}</span>
                <span className="text-dim"> — {svc.note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <DeepDive capabilities={rec.capabilities} />
    </article>
  );
}
