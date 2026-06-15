import type { Confidence } from '../../types';

const STYLES: Record<
  Confidence,
  { cls: string; label: string; title: string }
> = {
  high: {
    cls: 'border-accent/40 text-accent',
    label: 'high confidence',
    title: 'Inputs point clearly to this choice.',
  },
  medium: {
    cls: 'border-accent2/40 text-accent2',
    label: 'medium confidence',
    title: 'Reasonable default, but neighboring inputs could shift it.',
  },
  low: {
    cls: 'border-danger/50 text-danger',
    label: 'low confidence',
    title: 'Inputs are contradictory or a genuine toss-up — read the reasons.',
  },
};

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  const s = STYLES[confidence];
  return (
    <span
      title={s.title}
      className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider ${s.cls}`}
    >
      {s.label}
    </span>
  );
}
