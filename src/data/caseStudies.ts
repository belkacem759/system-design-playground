import type { CapacityInputs, Scenario } from '../types';

// ============================================================
//  REFERENCE CASE STUDIES
//  Presets that pre-fill a scenario + capacity and narrate the
//  real-world design. The bridge from abstract sliders to named
//  systems — the fastest way for a learner to build intuition.
//  Values are illustrative, not the companies' actual figures.
// ============================================================

export interface CaseStudy {
  id: string;
  name: string;
  blurb: string;
  scenario: Partial<Scenario>;
  capacity: Partial<CapacityInputs>;
  /** Why the dimensions are set this way + the real-world design shape. */
  narrative: string;
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'url-shortener',
    name: 'URL shortener (bit.ly)',
    blurb: 'Tiny writes, massive reads, simple key lookup.',
    scenario: {
      dataShape: 'keyvalue',
      readWrite: 90,
      scale: 80,
      consistency: 30,
      latency: 80,
      burstiness: 40,
      durability: 80,
      budget: 40,
      teamMaturity: 50,
    },
    capacity: {
      dau: 50_000_000,
      requestsPerUserPerDay: 4,
      avgPayloadKB: 1,
      readWritePercent: 99,
      peakFactor: 4,
      retentionMonths: 120,
      replicationFactor: 3,
    },
    narrative:
      'A short code maps to a long URL — a pure key lookup, overwhelmingly reads (redirects) over writes (new links). Eventual consistency is fine (a new link being readable a second late is harmless), but the mapping must be durable. Classic design: a KV store (DynamoDB/Cassandra) behind a heavy cache and a CDN, with the short code generated from a counter/hash.',
  },
  {
    id: 'social-feed',
    name: 'Social feed (Twitter/X)',
    blurb: 'Read-heavy timelines, eventual consistency, huge fan-out.',
    scenario: {
      dataShape: 'keyvalue',
      readWrite: 85,
      scale: 95,
      consistency: 20,
      latency: 80,
      burstiness: 70,
      durability: 70,
      budget: 70,
      teamMaturity: 85,
    },
    capacity: {
      dau: 250_000_000,
      requestsPerUserPerDay: 80,
      avgPayloadKB: 3,
      readWritePercent: 90,
      peakFactor: 5,
      retentionMonths: 60,
      replicationFactor: 3,
    },
    narrative:
      'Timelines are read far more than they are written, and a slightly stale feed is acceptable (eventual consistency). The hard part is fan-out: a celebrity post must reach millions of followers. Real designs precompute timelines (fan-out on write) for most users, fall back to fan-out on read for huge accounts, and lean heavily on caching, a streaming log for the activity stream, and multi-region scale.',
  },
  {
    id: 'rideshare',
    name: 'Ride matching (Uber)',
    blurb:
      'Geospatial, write-heavy, low-latency, strongly consistent dispatch.',
    scenario: {
      dataShape: 'keyvalue',
      readWrite: 40,
      scale: 85,
      consistency: 80,
      latency: 90,
      burstiness: 75,
      durability: 90,
      budget: 75,
      teamMaturity: 85,
    },
    capacity: {
      dau: 20_000_000,
      requestsPerUserPerDay: 200,
      avgPayloadKB: 2,
      readWritePercent: 50,
      peakFactor: 6,
      retentionMonths: 36,
      replicationFactor: 3,
    },
    narrative:
      'Driver locations stream in constantly (write-heavy), and matching a rider to a driver must be fast and not double-book a driver (low latency + strong consistency on the dispatch). Designs use geospatial indexing (e.g. H3/QuadTree), a high-write store for location pings, a streaming backbone, and strong consistency only on the actual trip assignment.',
  },
  {
    id: 'chat',
    name: 'Chat / messaging (WhatsApp)',
    blurb: 'Write-heavy, durable, ordered delivery, fan-out to devices.',
    scenario: {
      dataShape: 'keyvalue',
      readWrite: 35,
      scale: 90,
      consistency: 60,
      latency: 85,
      burstiness: 60,
      durability: 95,
      budget: 60,
      teamMaturity: 80,
    },
    capacity: {
      dau: 400_000_000,
      requestsPerUserPerDay: 120,
      avgPayloadKB: 1,
      readWritePercent: 45,
      peakFactor: 4,
      retentionMonths: 12,
      replicationFactor: 3,
    },
    narrative:
      'Messages are writes that must never be lost and must arrive in order per conversation. Delivery fans out to multiple devices. Designs use a durable per-conversation log/queue, push via long-lived connections (WebSocket/MQTT), and a high-write store (often Cassandra-style) partitioned by conversation.',
  },
  {
    id: 'google-docs',
    name: 'Collaborative editing (Google Docs)',
    blurb:
      'Real-time concurrent edits, low latency, conflict-free convergence.',
    scenario: {
      dataShape: 'document',
      readWrite: 45,
      scale: 90,
      consistency: 60,
      latency: 90,
      burstiness: 40,
      durability: 95,
      budget: 75,
      teamMaturity: 90,
    },
    capacity: {
      dau: 100_000_000,
      requestsPerUserPerDay: 400,
      avgPayloadKB: 2,
      readWritePercent: 55,
      peakFactor: 3,
      retentionMonths: 120,
      replicationFactor: 3,
    },
    narrative:
      'Many people edit the same document at once, so a flood of tiny edit operations (often per keystroke) must merge without conflicts and reach every collaborator in near real time. The hard problem is concurrency control: Operational Transformation (OT) or CRDTs let concurrent edits converge to the same result — the goal is convergence, not strict global linearizability. Designs push edits over long-lived connections (WebSocket) for low latency, track presence/cursors, persist the document plus an append-only edit history (so nothing is lost and you can undo / time-travel), and store it in a document store. The "consistency" need is read-your-writes + eventual convergence, not the strong consistency of a bank ledger.',
  },
  {
    id: 'video',
    name: 'Video streaming (Netflix)',
    blurb: 'Massive read bandwidth, blob storage, CDN-first.',
    scenario: {
      dataShape: 'blob',
      readWrite: 95,
      scale: 95,
      consistency: 20,
      latency: 70,
      burstiness: 65,
      durability: 90,
      budget: 80,
      teamMaturity: 90,
    },
    capacity: {
      dau: 200_000_000,
      requestsPerUserPerDay: 6,
      avgPayloadKB: 2_000_000,
      readWritePercent: 99,
      peakFactor: 4,
      retentionMonths: 120,
      replicationFactor: 2,
    },
    narrative:
      'The bytes are huge video files served overwhelmingly as reads. Origin storage is object storage; the entire game is the CDN (often custom edge appliances inside ISPs) plus adaptive bitrate. The metadata/recommendations DB is a tiny fraction of the system next to the bandwidth.',
  },
  {
    id: 'ecommerce',
    name: 'E-commerce (Shopify-style)',
    blurb: 'Relational + transactions, read-leaning, search + cart.',
    scenario: {
      dataShape: 'relational',
      readWrite: 75,
      scale: 70,
      consistency: 85,
      latency: 60,
      burstiness: 80,
      durability: 95,
      budget: 55,
      teamMaturity: 60,
    },
    capacity: {
      dau: 5_000_000,
      requestsPerUserPerDay: 40,
      avgPayloadKB: 8,
      readWritePercent: 80,
      peakFactor: 10,
      retentionMonths: 84,
      replicationFactor: 3,
    },
    narrative:
      'Orders, inventory, and payments are relational and need transactions (strong consistency — you cannot oversell stock or double-charge). Browsing is read-heavy and spiky (flash sales → high peak factor). Designs pair a relational core (Postgres + read replicas), a search engine for the catalog, a cache for product pages, and a queue to level checkout spikes.',
  },
  {
    id: 'iot',
    name: 'IoT telemetry',
    blurb: 'Time-series, write-heavy ingest, downsampling.',
    scenario: {
      dataShape: 'timeseries',
      readWrite: 15,
      scale: 85,
      consistency: 30,
      latency: 40,
      burstiness: 40,
      durability: 70,
      budget: 45,
      teamMaturity: 55,
    },
    capacity: {
      dau: 2_000_000,
      requestsPerUserPerDay: 8640,
      avgPayloadKB: 1,
      readWritePercent: 20,
      peakFactor: 2,
      retentionMonths: 12,
      replicationFactor: 2,
    },
    narrative:
      'Sensors emit timestamped measurements constantly (very write-heavy). Queries are range scans over time windows. Designs use a time-series DB (or wide-column at extreme scale), a streaming ingest layer, and aggressive downsampling/retention policies so old high-resolution data rolls up.',
  },
  {
    id: 'rag',
    name: 'AI semantic search / RAG',
    blurb: 'Vector embeddings, similarity search, hybrid relevance.',
    scenario: {
      dataShape: 'vector',
      readWrite: 80,
      scale: 60,
      consistency: 30,
      latency: 70,
      burstiness: 50,
      durability: 70,
      budget: 60,
      teamMaturity: 65,
    },
    capacity: {
      dau: 500_000,
      requestsPerUserPerDay: 30,
      avgPayloadKB: 10,
      readWritePercent: 85,
      peakFactor: 3,
      retentionMonths: 24,
      replicationFactor: 2,
    },
    narrative:
      'Queries are similarity searches over embeddings, not keyword matches. At modest corpus size pgvector keeps vectors beside relational data; at scale a dedicated ANN store earns its keep. Hybrid (lexical + vector) retrieval and keeping embeddings in sync with the source are the recurring challenges.',
  },
];
