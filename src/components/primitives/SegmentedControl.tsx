interface Option<T extends string> {
  id: T;
  label: string;
  sub?: string;
}

interface SegmentedControlProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  /** 'chips' wraps as small buttons; 'row' is a tight inline toggle. */
  variant?: 'chips' | 'row';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  variant = 'chips',
}: SegmentedControlProps<T>) {
  if (variant === 'row') {
    return (
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        className="inline-flex overflow-hidden rounded-md border border-line"
      >
        {options.map((o) => {
          const active = o.id === value;
          return (
            <button
              key={o.id}
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.id)}
              className={`px-3.5 py-1.5 font-mono text-xs font-bold transition-colors ${
                active
                  ? 'bg-accent text-bg'
                  : 'bg-transparent text-dim hover:text-ink'
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex flex-wrap gap-1.5"
    >
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={active}
            title={o.sub}
            onClick={() => onChange(o.id)}
            className={`rounded-md border px-2.5 py-1.5 font-mono text-[11.5px] transition-colors ${
              active
                ? 'border-accent bg-accent font-bold text-bg'
                : 'border-line bg-panel2 text-dim hover:border-dim hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
