interface SliderProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  left: string;
  right: string;
  colorClass: string; // tailwind text color token e.g. 'text-accent'
  accentVar: string; // css color for accent-color, e.g. '#7dd3a8'
}

export function Slider({
  label,
  value,
  onChange,
  left,
  right,
  colorClass,
  accentVar,
}: SliderProps) {
  const id = `slider-${label.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <label
          htmlFor={id}
          className="font-mono text-[13px] tracking-wide text-ink"
        >
          {label}
        </label>
        <span className={`font-mono text-xs font-bold ${colorClass}`}>
          {value}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ accentColor: accentVar }}
        aria-valuetext={`${value} of 100, ${left} to ${right}`}
        className="h-1 w-full cursor-pointer"
      />
      <div className="mt-1 flex justify-between text-[10.5px] text-dim">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}
