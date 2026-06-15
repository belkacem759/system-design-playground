import { useState } from 'react';
import { useScenarioStore } from '../store/scenarioStore';
import { buildShareUrl } from '../lib/shareUrl';

// Encodes the full scenario + capacity into a ?d=... link and copies it. A
// design becomes a shareable URL (good for sending a starting point to someone).
export function ShareButton() {
  const scenario = useScenarioStore((s) => s.scenario);
  const capacity = useScenarioStore((s) => s.capacity);
  const [copied, setCopied] = useState(false);

  async function copy() {
    const base =
      typeof window !== 'undefined'
        ? window.location.href.split('?')[0]!
        : 'https://example.com/';
    const url = buildShareUrl(base, scenario, capacity);

    // Reflect the link in the address bar too, without reloading.
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', url);
    }

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      onClick={copy}
      className="rounded border border-line bg-panel2 px-3 py-1.5 font-mono text-xs text-ink transition-colors hover:border-accent hover:text-accent"
    >
      {copied ? '✓ link copied' : '🔗 share link'}
    </button>
  );
}
