// ============================================================
//  SHARED TYPES
//  The engine is pure: Scenario in, Architecture out. No React here.
// ============================================================

export type DataShape =
  | 'relational'
  | 'document'
  | 'keyvalue'
  | 'timeseries'
  | 'graph'
  | 'blob'
  | 'vector';

export type Cloud = 'agnostic' | 'aws' | 'gcp' | 'azure';

export type Confidence = 'high' | 'medium' | 'low';

export interface Scenario {
  dataShape: DataShape;
  readWrite: number; // 0 write-heavy .. 100 read-heavy
  scale: number; // 0 small .. 100 massive
  consistency: number; // 0 eventual .. 100 strong
  latency: number; // 0 relaxed .. 100 ultra-low
  burstiness: number; // 0 steady .. 100 spiky
  durability: number; // 0 ephemeral-ok .. 100 cannot-lose-data
  budget: number; // 0 cost-sensitive .. 100 cost-no-object
  teamMaturity: number; // 0 small/junior .. 100 strong-ops-team
  cloud: Cloud;
}

/** The numeric slider dimensions (everything on Scenario except the enums). */
export type SliderDimension = Exclude<keyof Scenario, 'dataShape' | 'cloud'>;

/**
 * A single plain-English justification. `dimension` says which input drove it,
 * so the UI can show "chosen because: <dimension>" and the reasoning trace can
 * group by cause. 'interaction' = a combination of inputs; 'principle' = a
 * design maxim (e.g. don't over-engineer) rather than a specific slider.
 */
export interface Reason {
  dimension: keyof Scenario | 'interaction' | 'principle';
  text: string;
}

export interface CloudService {
  provider: 'AWS' | 'GCP' | 'Azure';
  service: string;
  /** The catch — the thing to watch out for with this specific service. */
  note: string;
}

export interface Recommendation {
  pick: string;
  why: string;
  tradeoffs: string;
  examples: string; // real-world systems that use this
  alternatives: string;
  reasons: Reason[]; // which scenario inputs drove this pick
  cloudServices?: CloudService[]; // populated when scenario.cloud !== 'agnostic'
  confidence: Confidence; // honest signal — 'low' on toss-ups / contradictions
  capabilities: CapabilityTag[]; // abstract tags — drives cloud + cost mapping
}

export type ComponentKey =
  | 'database'
  | 'cache'
  | 'messaging'
  | 'loadBalancing'
  | 'scaling'
  | 'apiLayer'
  | 'cdn'
  | 'search';

export interface ComponentMeta {
  key: ComponentKey;
  label: string;
  icon: string;
}

/** One line of the glass-box reasoning trace, tagged with its component. */
export interface TraceEntry {
  component: ComponentKey;
  label: string;
  reason: Reason;
}

export interface Architecture {
  recommendations: Record<ComponentKey, Recommendation>;
  trace: TraceEntry[];
}

// ------------------------------------------------------------
//  Capability tags: the abstraction layer between an (abstract)
//  recommendation and a (concrete) managed cloud service. A
//  recommender emits one or more capability tags; the cloud
//  resolver maps them to provider services. This keeps provider
//  churn isolated to one data file.
// ------------------------------------------------------------
export type CapabilityTag =
  | 'relational-managed'
  | 'newsql-global'
  | 'document-db'
  | 'keyvalue-db'
  | 'wide-column'
  | 'timeseries-db'
  | 'graph-db'
  | 'object-storage'
  | 'vector-db'
  | 'inmemory-cache'
  | 'cdn'
  | 'queue'
  | 'streaming'
  | 'pubsub'
  | 'l4-lb'
  | 'l7-lb'
  | 'api-gateway'
  | 'service-mesh'
  | 'search'
  | 'serverless'
  | 'container-orchestration';

/**
 * What a recommender returns internally. The engine turns this into a public
 * `Recommendation` by resolving `capabilities` against the active cloud.
 */
export interface RecommenderResult {
  pick: string;
  why: string;
  tradeoffs: string;
  examples: string;
  alternatives: string;
  reasons: Reason[];
  confidence: Confidence;
  capabilities: CapabilityTag[];
}

export type Recommender = (s: Scenario) => RecommenderResult;

// ------------------------------------------------------------
//  CAPACITY — quantitative back-of-envelope inputs + derived metrics.
//  Separate from the qualitative Scenario sliders: numbers make the
//  recommendation concrete (peak QPS, storage growth, bandwidth, $).
// ------------------------------------------------------------
export interface CapacityInputs {
  dau: number; // daily active users
  requestsPerUserPerDay: number; // avg requests each active user makes per day
  avgPayloadKB: number; // avg response/object size in KB
  readWritePercent: number; // % of requests that are reads (0..100)
  peakFactor: number; // peak QPS / average QPS (diurnal/burst multiplier)
  retentionMonths: number; // how long write data is retained
  replicationFactor: number; // copies kept (durability/HA) — multiplies stored bytes
}

export interface CapacityEstimate {
  avgQps: number;
  peakQps: number;
  readQps: number; // at peak
  writeQps: number; // at peak
  ingestBytesPerDay: number; // new data written per day (pre-replication)
  storageBytesYear1: number; // retained, replicated, after 1 year
  egressBytesPerDay: number; // read bandwidth served per day
  egressBytesPerMonth: number;
}

export interface CostLineItem {
  component: string;
  monthlyUsd: number;
  basis: string; // how this number was derived — always shown, never hidden
}

export interface CostEstimate {
  cloud: Cloud;
  lines: CostLineItem[];
  monthlyUsd: number;
  /** Rough order-of-magnitude band, since precise pricing is out of scope. */
  band: string;
}

// ------------------------------------------------------------
//  THRESHOLD HINTS — "you're close to a cliff." The engine's rules
//  use hard cutoffs; this surfaces when an input is near one so the
//  learner sees where the boundaries are.
// ------------------------------------------------------------
export interface ThresholdHint {
  dimension: SliderDimension;
  message: string;
  distance: number; // how far the slider is from the cutoff
  direction: 'increase' | 'decrease'; // which way crosses it
}

// ------------------------------------------------------------
//  ARCHITECTURE REVIEW — whole-system anti-pattern / smell detection
//  that reasons ACROSS components, not one at a time.
// ------------------------------------------------------------
export type Severity = 'info' | 'warn' | 'critical';

export interface ReviewFinding {
  severity: Severity;
  title: string;
  detail: string;
  recommendation: string;
}

// ------------------------------------------------------------
//  GROWTH PATH — how the architecture should evolve as scale grows,
//  and what breaks first at each stage.
// ------------------------------------------------------------
export interface GrowthChange {
  component: ComponentKey;
  label: string;
  from: string;
  to: string;
}

export interface GrowthStage {
  id: string;
  label: string; // e.g. "MVP", "1M users"
  scale: number; // the scale slider value this stage represents
  approxUsers: string;
  changes: GrowthChange[]; // what changed vs the previous stage
  headline: string; // the one-liner: what breaks / what to do
}

// ------------------------------------------------------------
//  COMPONENT INTERNALS — "look inside the box." Each top-level
//  component (API layer, CDN, database, …) expands into the
//  sub-pieces that actually run inside it, and WHICH pieces are
//  present depends on the scenario (e.g. a rate limiter only
//  appears when traffic is spiky / large). Pure, scenario-driven.
// ------------------------------------------------------------

/** Concrete product names for an internal piece, per cloud. */
export interface InternalProviders {
  agnostic: string; // an open-source / vendor-neutral example
  aws?: string;
  gcp?: string;
  azure?: string;
}

/** One sub-piece inside a component. */
export interface InternalStage {
  id: string;
  label: string; // e.g. "Rate limiter"
  role: string; // one-line: what it does in the request path
  detail: string; // 1–2 sentences of mechanism (glossary terms get linked)
  conceptId?: string; // optional link into the concept library
  providers?: InternalProviders; // concrete examples (resolved to active cloud)
  /** Why this piece is present in THIS scenario (omitted for always-on pieces). */
  when?: string;
}

/** The expanded inside-view of a single component. */
export interface InternalView {
  component: ComponentKey;
  title: string; // component label
  pick: string; // the recommended pick for the component
  summary: string; // what this box is, in one line, for this architecture
  stages: InternalStage[]; // ordered sub-pipeline
}
