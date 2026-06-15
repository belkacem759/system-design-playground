import type { Architecture, CapacityInputs, Scenario } from '../types';
import { COMPONENTS } from '../engine';
import { computeCapacity, formatBytes, formatQps } from '../engine/capacity';
import { estimateCost } from '../engine/cost';
import { SLIDERS } from '../data/scenario';

// Pure: turn the current scenario + architecture into copy-pasteable Markdown
// (good for interview notes / design docs). Kept out of components so it's unit-testable.

export function architectureToMarkdown(
  scenario: Scenario,
  arch: Architecture,
  capacity?: CapacityInputs,
): string {
  const lines: string[] = [];

  lines.push('# System Design — Recommended Architecture');
  lines.push('');
  lines.push('## Scenario');
  lines.push('');
  lines.push(`- **Data shape:** ${scenario.dataShape}`);
  for (const s of SLIDERS) {
    lines.push(
      `- **${s.label}:** ${scenario[s.key]}/100 (${s.left} → ${s.right})`,
    );
  }
  lines.push(`- **Cloud:** ${scenario.cloud}`);
  lines.push('');

  if (capacity) {
    const cap = computeCapacity(capacity);
    const cost = estimateCost(arch, cap, scenario.cloud);
    lines.push('## Capacity (back-of-envelope)');
    lines.push('');
    lines.push(
      `- **Peak QPS:** ${formatQps(cap.peakQps)} (avg ${formatQps(cap.avgQps)})`,
    );
    lines.push(
      `- **Read / Write QPS (peak):** ${formatQps(cap.readQps)} / ${formatQps(cap.writeQps)}`,
    );
    lines.push(`- **Ingest/day:** ${formatBytes(cap.ingestBytesPerDay)}`);
    lines.push(`- **Storage (year 1):** ${formatBytes(cap.storageBytesYear1)}`);
    lines.push(`- **Egress/month:** ${formatBytes(cap.egressBytesPerMonth)}`);
    lines.push(
      `- **Rough cost:** ≈ $${Math.round(cost.monthlyUsd).toLocaleString()}/mo (${cost.band}, order-of-magnitude)`,
    );
    lines.push('');
  }

  lines.push('## Components');
  lines.push('');
  for (const comp of COMPONENTS) {
    const rec = arch.recommendations[comp.key];
    lines.push(`### ${comp.label} — ${rec.pick}`);
    lines.push(`*confidence: ${rec.confidence}*`);
    lines.push('');
    lines.push(`- **Why:** ${rec.why}`);
    lines.push(`- **Tradeoffs:** ${rec.tradeoffs}`);
    lines.push(`- **Used in:** ${rec.examples}`);
    lines.push(`- **Alternatives:** ${rec.alternatives}`);
    if (rec.reasons.length > 0) {
      lines.push(
        `- **Chosen because:** ${rec.reasons.map((r) => r.text).join(' ')}`,
      );
    }
    if (rec.cloudServices && rec.cloudServices.length > 0) {
      lines.push(`- **${rec.cloudServices[0]?.provider} services:**`);
      for (const svc of rec.cloudServices) {
        lines.push(`  - ${svc.service} — ${svc.note}`);
      }
    }
    lines.push('');
  }

  lines.push('## Reasoning trace');
  lines.push('');
  for (const entry of arch.trace) {
    lines.push(`- **[${entry.label}]** ${entry.reason.text}`);
  }
  lines.push('');
  lines.push('---');
  lines.push('_Generated with the System Design Decision Playground._');

  return lines.join('\n');
}
