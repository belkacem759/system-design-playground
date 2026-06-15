import type {
  Architecture,
  CapabilityTag,
  ReviewFinding,
  Scenario,
} from '../types';
import { deriveSignals } from './helpers';

// ============================================================
//  ARCHITECTURE REVIEW
//  Reasons ACROSS components — the value an experienced reviewer
//  adds over a per-component recommender. Catches mismatches and
//  over/under-engineering that no single recommender can see.
// ============================================================

function has(arch: Architecture, tag: CapabilityTag): boolean {
  return Object.values(arch.recommendations).some((r) =>
    r.capabilities.includes(tag),
  );
}

export function reviewArchitecture(
  s: Scenario,
  arch: Architecture,
): ReviewFinding[] {
  const sig = deriveSignals(s);
  const findings: ReviewFinding[] = [];

  // --- Over-engineering at low scale ---
  const heavyTags: CapabilityTag[] = [
    'streaming',
    'service-mesh',
    'newsql-global',
  ];
  const present = heavyTags.filter((t) => has(arch, t));
  if (sig.small && present.length > 0) {
    findings.push({
      severity: 'warn',
      title: 'Heavyweight infra at small scale',
      detail: `At this scale you're reaching for ${present.join(', ')}. These earn their keep at scale but add real operational cost now.`,
      recommendation:
        'Prefer the boring option until a concrete bottleneck forces the upgrade. Premature distribution is the classic over-engineering trap.',
    });
  }

  // --- The CAP/PACELC trilemma ---
  if (sig.strongConsistency && sig.ultraLowLatency && sig.massive) {
    findings.push({
      severity: 'critical',
      title: 'Strong consistency + ultra-low latency + massive scale',
      detail:
        'This is the hardest corner of CAP/PACELC: cross-node consensus for strong consistency costs round-trips, which fights an ultra-low latency budget at massive scale.',
      recommendation:
        'Relax one axis: scope strong consistency to the few operations that truly need it, accept slightly higher latency there, or pin those writes to a home region.',
    });
  }

  // --- Multi-region writes + strong consistency ---
  if (sig.massive && sig.strongConsistency && !sig.ultraLowLatency) {
    findings.push({
      severity: 'warn',
      title: 'Globally-consistent writes are expensive',
      detail:
        'Strong consistency across regions means every write waits on cross-region consensus — a real latency tax.',
      recommendation:
        'Keep a single write region (home-region writes, read replicas elsewhere) unless the use case genuinely needs global linearizability.',
    });
  }

  // --- Read-heavy at scale without a cache ---
  if (sig.readHeavy && sig.large && !has(arch, 'inmemory-cache')) {
    findings.push({
      severity: 'warn',
      title: 'Read-heavy at scale with no cache layer',
      detail:
        'A read-heavy workload at this scale will hammer the database directly.',
      recommendation:
        'Add a cache (cache-aside Redis) before scaling replicas further — it is usually the cheapest large win.',
    });
  }

  // --- Spiky traffic without a buffer ---
  const hasBuffer = has(arch, 'queue') || has(arch, 'streaming');
  if (sig.spiky && !hasBuffer) {
    findings.push({
      severity: 'warn',
      title: 'Spiky traffic with no buffering layer',
      detail:
        'Bursts will hit synchronous services directly and can cascade into failures.',
      recommendation:
        'Put a queue (or log) in front of burst-sensitive work so spikes fill a buffer instead of overwhelming downstream.',
    });
  }

  // --- Strong consistency behind a cache ---
  if (sig.strongConsistency && has(arch, 'inmemory-cache')) {
    findings.push({
      severity: 'info',
      title: 'Caching under a strong-consistency requirement',
      detail:
        'A read cache fundamentally trades freshness for speed, which is in tension with strong consistency.',
      recommendation:
        'Use write-through (or very short TTLs) and scope the cache to fields where brief staleness is acceptable; never cache the strongly-consistent fields blindly.',
    });
  }

  // --- Blob + read-heavy without CDN ---
  if (s.dataShape === 'blob' && sig.readHeavy && !has(arch, 'cdn')) {
    findings.push({
      severity: 'warn',
      title: 'Serving large public files without a CDN',
      detail:
        'Read-heavy blob delivery from origin wastes bandwidth and adds latency for distant users.',
      recommendation:
        'Front the object store with a CDN and use content-hashed URLs.',
    });
  }

  // --- Tight budget but expensive component mix ---
  const pricey: CapabilityTag[] = [
    'newsql-global',
    'service-mesh',
    'search',
    'streaming',
  ];
  const priceyPresent = pricey.filter((t) => has(arch, t));
  if (sig.lowBudget && priceyPresent.length >= 2) {
    findings.push({
      severity: 'warn',
      title: 'Cost-sensitive, but several premium components',
      detail: `On a tight budget you're running ${priceyPresent.join(', ')} — each carries meaningful fixed cost.`,
      recommendation:
        'Collapse where you can: Postgres FTS instead of a search cluster, a queue instead of a streaming log, no mesh until the service count demands it.',
    });
  }

  // --- Weak team operating high-complexity infra ---
  if (sig.weakTeam && (has(arch, 'service-mesh') || has(arch, 'streaming'))) {
    findings.push({
      severity: 'warn',
      title: 'High operational complexity for a small/junior team',
      detail:
        'Service meshes and self-run streaming logs are powerful but operationally demanding (control planes, sidecars, offset management, on-call).',
      recommendation:
        'Lean on managed equivalents (managed Kafka/Kinesis, library-based resilience instead of a mesh) until the team has the ops depth.',
    });
  }

  // --- Healthy design: nothing flagged ---
  if (findings.length === 0) {
    findings.push({
      severity: 'info',
      title: 'No obvious anti-patterns',
      detail:
        'The component choices are internally consistent for this workload — no glaring mismatch or over-engineering detected.',
      recommendation:
        'Still pressure-test failure modes, backups/DR, and observability — this review only covers structural fit.',
    });
  }

  return findings;
}
