import { useState } from 'react';
import type { Architecture, Scenario } from '../types';
import { architectureToMarkdown } from '../lib/exportMarkdown';
import { useScenarioStore } from '../store/scenarioStore';

export function ExportButton({
  scenario,
  arch,
}: {
  scenario: Scenario;
  arch: Architecture;
}) {
  const capacity = useScenarioStore((s) => s.capacity);
  const [copied, setCopied] = useState(false);

  async function copy() {
    const md = architectureToMarkdown(scenario, arch, capacity);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API can be blocked (insecure context / permissions) — fall
      // back to a textarea + execCommand so export still works locally.
      const ta = document.createElement('textarea');
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <button
      onClick={copy}
      className="rounded border border-line bg-panel2 px-3 py-1.5 font-mono text-xs text-ink transition-colors hover:border-accent hover:text-accent"
    >
      {copied ? '✓ copied markdown' : '⧉ export markdown'}
    </button>
  );
}
