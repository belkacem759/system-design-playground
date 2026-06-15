import type { Theme } from '../hooks/useTheme';

export function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="flex items-center gap-1.5 rounded-md border border-line bg-panel2 px-2.5 py-1.5 font-mono text-[11px] text-dim transition-colors hover:border-accent hover:text-accent"
    >
      <span aria-hidden className="text-[13px] leading-none">
        {theme === 'dark' ? '☾' : '☀'}
      </span>
      <span className="uppercase tracking-wider">{theme}</span>
    </button>
  );
}
