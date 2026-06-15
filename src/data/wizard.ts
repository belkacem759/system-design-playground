import type { DataShape, Scenario } from '../types';

// Each step sets one Scenario field. Numeric steps map a discrete choice to a
// representative slider value; the dataShape step sets the enum directly.

interface NumericStep {
  kind: 'numeric';
  key: Exclude<keyof Scenario, 'dataShape' | 'cloud'>;
  q: string;
  hint: string;
  options: { v: number; label: string; sub: string }[];
}
interface ShapeStep {
  kind: 'shape';
  key: 'dataShape';
  q: string;
  hint: string;
  options: { v: DataShape; label: string; sub: string }[];
}
export type WizardStep = NumericStep | ShapeStep;

export const WIZARD_STEPS: WizardStep[] = [
  {
    kind: 'shape',
    key: 'dataShape',
    q: 'What does your data fundamentally look like?',
    hint: 'The single biggest driver of database choice.',
    options: [
      {
        v: 'relational',
        label: 'Structured rows with relationships',
        sub: 'users, orders, payments — needs joins',
      },
      {
        v: 'document',
        label: 'Nested, flexible objects',
        sub: 'profiles, catalogs, evolving schemas',
      },
      {
        v: 'keyvalue',
        label: 'Lookup by a single key',
        sub: 'sessions, carts, counters',
      },
      {
        v: 'timeseries',
        label: 'Timestamped measurements',
        sub: 'metrics, IoT, financial ticks',
      },
      {
        v: 'graph',
        label: 'Relationships are the point',
        sub: 'social, fraud, recommendations',
      },
      {
        v: 'blob',
        label: 'Large files / binaries',
        sub: 'images, video, backups',
      },
      {
        v: 'vector',
        label: 'Embeddings / similarity',
        sub: 'RAG, semantic search',
      },
    ],
  },
  {
    kind: 'numeric',
    key: 'readWrite',
    q: 'Read-heavy or write-heavy?',
    hint: 'Reads scale with caching + replicas. Writes are harder — they drive sharding.',
    options: [
      { v: 85, label: 'Mostly reads', sub: '~90% reads — feeds, catalogs' },
      { v: 65, label: 'Read-leaning', sub: 'more reads than writes' },
      { v: 50, label: 'Balanced', sub: 'roughly even' },
      { v: 20, label: 'Write-heavy', sub: 'ingestion, logging, events' },
    ],
  },
  {
    kind: 'numeric',
    key: 'scale',
    q: 'What scale are you designing for?',
    hint: "Don't over-engineer. Design for the next 12–18 months, not hypothetical billions.",
    options: [
      { v: 20, label: 'Small', sub: '< 10k users, single region' },
      { v: 50, label: 'Growing', sub: '100k–1M users' },
      { v: 80, label: 'Large', sub: '10M+ users' },
      { v: 95, label: 'Massive / global', sub: '100M+ users, multi-region' },
    ],
  },
  {
    kind: 'numeric',
    key: 'consistency',
    q: 'How strict are your consistency needs?',
    hint: 'Strong consistency limits availability/scaling under partitions (CAP). Pay for it only where correctness demands.',
    options: [
      { v: 90, label: 'Strong required', sub: 'money, inventory, bookings' },
      {
        v: 50,
        label: 'Read-your-writes',
        sub: 'see your own changes immediately',
      },
      { v: 20, label: 'Eventual is fine', sub: 'likes, feeds, view counts' },
    ],
  },
  {
    kind: 'numeric',
    key: 'latency',
    q: 'How sensitive is this to latency?',
    hint: 'Ultra-low latency pushes you toward in-memory + edge caching and L4 balancing.',
    options: [
      { v: 90, label: 'Ultra-low (<50ms)', sub: 'gaming, trading, realtime' },
      { v: 50, label: 'Snappy', sub: 'typical web app responsiveness' },
      { v: 20, label: 'Relaxed', sub: 'batch, analytics, background' },
    ],
  },
  {
    kind: 'numeric',
    key: 'burstiness',
    q: 'How spiky is the traffic?',
    hint: 'Burstiness drives queues (buffering) and autoscaling decisions.',
    options: [
      { v: 80, label: 'Very spiky', sub: 'flash sales, viral, launches' },
      { v: 45, label: 'Some peaks', sub: 'daily/weekly cycles' },
      { v: 15, label: 'Steady', sub: 'predictable, flat load' },
    ],
  },
  {
    kind: 'numeric',
    key: 'durability',
    q: 'How catastrophic is data loss?',
    hint: 'High durability rules out treating an in-memory store as the source of truth, and favors persistent logs over fire-and-forget messaging.',
    options: [
      { v: 95, label: 'Cannot lose data', sub: 'payments, records, ledgers' },
      { v: 60, label: 'Should not lose data', sub: 'most app data' },
      {
        v: 15,
        label: 'Ephemeral is fine',
        sub: 'caches, derived data, sessions',
      },
    ],
  },
  {
    kind: 'numeric',
    key: 'budget',
    q: 'How cost-sensitive is this?',
    hint: 'Budget tilts spiky workloads between serverless (convenient) and self-managed autoscaling (cheaper at sustained load).',
    options: [
      {
        v: 15,
        label: 'Very cost-sensitive',
        sub: 'bootstrapped, watch every dollar',
      },
      {
        v: 50,
        label: 'Balanced',
        sub: 'reasonable spend for reasonable value',
      },
      { v: 85, label: 'Cost no object', sub: 'buy reliability/convenience' },
    ],
  },
  {
    kind: 'numeric',
    key: 'teamMaturity',
    q: 'How strong is your ops / platform team?',
    hint: 'Operational complexity (service mesh, self-run distributed DBs) is only worth it with a team to run it.',
    options: [
      { v: 15, label: 'Small / junior', sub: 'few engineers, prefer managed' },
      { v: 50, label: 'Capable', sub: 'can run standard infra' },
      {
        v: 85,
        label: 'Strong ops team',
        sub: 'SRE/platform org, runs k8s + mesh',
      },
    ],
  },
];
