import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  DATABASE RECOMMENDER
//  dataShape is the primary driver; within a shape, the numeric
//  dimensions INTERACT. The headline interaction: strong
//  consistency + massive scale + relational => NewSQL, named
//  against CAP/PACELC explicitly.
// ============================================================

export function recommendDatabase(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  // --- Non-relational shapes branch first; their shape dominates the choice. ---

  if (s.dataShape === 'timeseries') {
    const massiveWrites = sig.massive && sig.writeHeavy;
    return {
      pick: massiveWrites
        ? 'Wide-column store for metrics (Cassandra / Bigtable) or a scaled TSDB'
        : 'Time-Series DB (TimescaleDB / InfluxDB)',
      why: massiveWrites
        ? 'Append-heavy, timestamped data at massive write scale: a wide-column store partitions by time+series and absorbs huge ingest. A clustered TimescaleDB also works if you want SQL.'
        : 'Timestamped, append-heavy data with range queries over time windows is exactly what TSDBs optimize for — automatic time partitioning and columnar compression.',
      tradeoffs:
        'Rigid schema around the time dimension; not for general relational joins. Downsampling/retention policies become an operational concern.',
      examples:
        'Monitoring (Prometheus/Grafana), IoT sensor fleets, financial ticks, APM metrics.',
      alternatives:
        'TimescaleDB (Postgres extension) keeps you in SQL; ClickHouse if analytics/aggregation dominate.',
      reasons: [
        r(
          'dataShape',
          'Data is timestamped measurements → a time-series engine, not a general-purpose DB.',
        ),
        ...(massiveWrites
          ? [
              r(
                'interaction',
                'Massive scale + write-heavy → favor a partition-by-time wide-column store over a single-node TSDB.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: massiveWrites
        ? ['wide-column', 'timeseries-db']
        : ['timeseries-db'],
    };
  }

  if (s.dataShape === 'graph') {
    const shallow = sig.small && !sig.massive;
    return {
      pick: 'Graph DB (Neo4j / Amazon Neptune)',
      why: 'When relationships ARE the data — multi-hop traversals (friends-of-friends, fraud rings) — native graph engines beat recursive SQL joins by orders of magnitude.',
      tradeoffs:
        'Harder to shard horizontally; smaller ecosystem; overkill if you only ever do 1–2 hops.',
      examples:
        'Social graphs, recommendation engines, fraud detection, knowledge graphs.',
      alternatives: shallow
        ? 'At your scale, Postgres with recursive CTEs likely covers shallow relationship queries without a new datastore.'
        : 'Postgres recursive CTEs for shallow/low-scale graphs; a graph layer on your existing DB if migration cost is high.',
      reasons: [
        r(
          'dataShape',
          'Relationships are the primary access pattern → a graph engine.',
        ),
        ...(shallow
          ? [
              r(
                'principle',
                'Low scale: consider Postgres recursive CTEs before adopting a dedicated graph DB (don’t over-engineer).',
              ),
            ]
          : []),
      ],
      confidence: shallow ? 'medium' : 'high',
      capabilities: ['graph-db'],
    };
  }

  if (s.dataShape === 'blob') {
    return {
      pick: 'Object Storage (S3 / GCS / Blob) + metadata DB',
      why: 'Large binaries (images, video, backups) do not belong in a row store. Keep bytes in object storage; keep searchable metadata in a real database.',
      tradeoffs:
        'Listing can be eventually consistent; no transactions across objects; you own the metadata-vs-bytes consistency.',
      examples: 'Dropbox, YouTube source files, user uploads, data lakes.',
      alternatives:
        'Put a CDN in front for read-heavy public assets; keep the metadata DB whatever your relational/document choice is.',
      reasons: [
        r(
          'dataShape',
          'Payload is large binary files → object storage, with metadata in a separate DB.',
        ),
        ...(sig.readHeavy
          ? [
              r(
                'readWrite',
                'Read-heavy public assets → front the bucket with a CDN.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: sig.readHeavy
        ? ['object-storage', 'cdn']
        : ['object-storage'],
    };
  }

  if (s.dataShape === 'vector') {
    // Judgment call: at small scale or when vectors sit beside relational data,
    // pgvector avoids a second datastore. Dedicated ANN engines earn their keep
    // at scale or when recall/latency at high QPS matters.
    const dedicated = sig.large || sig.ultraLowLatency;
    return {
      pick: dedicated
        ? 'Dedicated vector DB (Pinecone / Weaviate / Milvus / Qdrant)'
        : 'pgvector on PostgreSQL',
      why: dedicated
        ? 'High-volume / low-latency similarity search wants a purpose-built ANN index (HNSW/IVF) with horizontal scaling and recall tuning beyond what a general DB offers.'
        : 'For modest corpora, pgvector keeps embeddings next to your relational data — one datastore, transactional, no extra ops.',
      tradeoffs: dedicated
        ? 'Another system to run/sync; embeddings must stay in step with the source of truth; recall vs latency is a tuning dial, not a default.'
        : 'Index build/recall degrades as vectors grow into the many millions; tune HNSW/IVFFlat parameters and expect to revisit.',
      examples:
        'RAG retrieval, semantic search, recommendation candidate generation, dedup/near-duplicate detection.',
      alternatives: dedicated
        ? 'pgvector/AlloyDB if you want to avoid a second store; OpenSearch k-NN for hybrid lexical+vector.'
        : 'Move to a dedicated ANN store once corpus size or QPS outgrows Postgres.',
      reasons: [
        r(
          'dataShape',
          'Primary query is vector similarity → an ANN-capable store.',
        ),
        dedicated
          ? r(
              'interaction',
              'High scale or ultra-low latency → a dedicated ANN engine over pgvector.',
            )
          : r(
              'principle',
              'Modest scale → keep vectors in Postgres (pgvector) rather than adding a datastore.',
            ),
      ],
      confidence: 'medium',
      capabilities: ['vector-db'],
    };
  }

  if (s.dataShape === 'keyvalue') {
    // Durability flips the "Redis as primary" decision: a high durability need
    // means Redis-as-source-of-truth is a liability.
    if (sig.highDurability && (sig.massive || sig.large)) {
      return {
        pick: 'Distributed KV (DynamoDB / Cassandra)',
        why: 'Key-based access at scale where data cannot be lost: DynamoDB/Cassandra give durable, replicated, horizontally-partitioned KV. Redis is a cache here, not the system of record.',
        tradeoffs:
          'Design around access patterns up front; cross-partition scans are painful; no rich joins.',
        examples:
          'Shopping carts, user/session records that must survive, event keys.',
        alternatives:
          'Cassandra for write-heavy KV at petabyte scale; DynamoDB if managed + predictable.',
        reasons: [
          r('dataShape', 'Pure key lookups → a KV store.'),
          r(
            'interaction',
            'High durability + large scale → a durable distributed KV, not Redis as the primary store.',
          ),
        ],
        confidence: 'high',
        capabilities: ['keyvalue-db'],
      };
    }
    if (sig.ultraLowLatency || sig.massive) {
      return {
        pick: 'Distributed KV (DynamoDB / Redis)',
        why: 'Pure key access at high scale/low latency: single-digit-ms reads and predictable horizontal scaling via partition keys.',
        tradeoffs:
          'No rich queries or joins — design around access patterns; hot partitions bite if keys are skewed.',
        examples:
          'Session stores, shopping carts, feature flags, leaderboards (Redis).',
        alternatives: 'Cassandra for write-heavy KV at petabyte scale.',
        reasons: [
          r('dataShape', 'Pure key lookups → a KV store.'),
          r(
            sig.ultraLowLatency ? 'latency' : 'scale',
            sig.ultraLowLatency
              ? 'Ultra-low latency → in-memory / distributed KV for single-digit-ms reads.'
              : 'Massive scale → partition-keyed distributed KV.',
          ),
          ...(sig.ephemeralOk
            ? [
                r(
                  'durability',
                  'Ephemeral data is acceptable → Redis as the primary store is fine.',
                ),
              ]
            : []),
        ],
        confidence: 'high',
        capabilities: ['keyvalue-db', 'inmemory-cache'],
      };
    }
    return {
      pick: 'Redis (or a simple KV table)',
      why: 'Small-to-mid-scale key lookups: Redis gives in-memory speed plus handy data structures, with little operational weight.',
      tradeoffs:
        'Memory-bound; persistence needs configuration; not durable enough to be your only copy by default.',
      examples: 'Caching layer, rate-limit counters, ephemeral state.',
      alternatives:
        'Postgres if the data must be durable and you also need relational queries.',
      reasons: [
        r('dataShape', 'Pure key lookups → a KV store.'),
        r(
          'principle',
          'Modest scale → a single Redis (or even a KV table) is plenty; don’t reach for a distributed store yet.',
        ),
      ],
      confidence: sig.highDurability ? 'low' : 'medium',
      capabilities: ['inmemory-cache', 'keyvalue-db'],
    };
  }

  if (s.dataShape === 'document') {
    if (sig.strongConsistency) {
      return {
        pick: 'PostgreSQL with JSONB',
        why: 'You want document flexibility BUT strong consistency/transactions. Postgres JSONB gives schemaless columns with full ACID — you do not have to give up transactions to get nesting.',
        tradeoffs:
          'Less horizontal write scaling than a native doc store; JSONB indexing (GIN) needs deliberate design.',
        examples:
          'Product catalogs needing transactional integrity, configs, hybrid relational+document.',
        alternatives:
          'MongoDB once you truly outgrow a single primary’s write capacity.',
        reasons: [
          r('dataShape', 'Nested/flexible documents → a document model.'),
          r(
            'interaction',
            'Strong consistency + documents → Postgres JSONB keeps ACID while allowing schemaless fields.',
          ),
        ],
        confidence: 'high',
        capabilities: ['relational-managed'],
      };
    }
    return {
      pick: 'MongoDB (document store)',
      why: 'Flexible, nested, evolving schemas with high write throughput and easy horizontal sharding. Maps cleanly to application objects.',
      tradeoffs:
        'Multi-document transactions are heavier; secondaries are eventually consistent; easy to model badly (unbounded arrays, missing indexes).',
      examples: 'Content management, catalogs, user profiles, event logging.',
      alternatives:
        'DynamoDB if on AWS and you want fully-managed + predictable scaling; Postgres JSONB if you later need transactions.',
      reasons: [
        r('dataShape', 'Nested/flexible documents → a document store.'),
        ...(sig.eventualOk
          ? [
              r(
                'consistency',
                'Eventual consistency is acceptable → a native doc store’s sharding/secondaries are a fine fit.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: ['document-db'],
    };
  }

  // --- Relational: the dimensions interact most here. ---

  // Headline interaction: strong consistency + (massive, or large+write-heavy)
  // => NewSQL, named against CAP/PACELC.
  if (sig.strongConsistency && (sig.massive || (sig.large && sig.writeHeavy))) {
    const tension = sig.ultraLowLatency; // strong consistency + low latency + scale = the hard corner
    return {
      pick: 'NewSQL / distributed SQL (CockroachDB / Spanner / Vitess)',
      why: 'Relational + strong consistency + write scale beyond one primary. NewSQL distributes ACID transactions across nodes (consensus replication) so you keep SQL without a single-writer bottleneck. In CAP terms this is a CP system; PACELC says that even without a partition you trade latency for that consistency (the E/L side).',
      tradeoffs:
        'Operationally complex; cross-shard/distributed transactions cost round-trips (higher tail latency); pricier; SQL dialects have gaps.',
      examples:
        'Global fintech ledgers (Spanner), large multi-tenant SaaS (CockroachDB), high-write OLTP (Vitess @ YouTube).',
      alternatives:
        'Postgres + read replicas + app-level sharding if you can avoid distributed transactions; relax consistency where correctness does not demand it.',
      reasons: [
        r('dataShape', 'Relational model with joins/transactions.'),
        r(
          'interaction',
          `Strong consistency + ${sig.massive ? 'massive scale' : 'large scale and write-heavy load'} → a single primary bottlenecks writes; distributed SQL keeps ACID across nodes (CAP: CP).`,
        ),
        ...(sig.weakTeam
          ? [
              r(
                'teamMaturity',
                'Small/junior team → prefer a fully-managed flavor (Spanner / Aurora-managed) to offload distributed-systems ops.',
              ),
            ]
          : []),
        ...(tension
          ? [
              r(
                'latency',
                'Ultra-low latency is in tension with cross-node consensus (PACELC else-latency) — expect to relax one of consistency/latency/scale.',
              ),
            ]
          : []),
      ],
      // Honesty: the strong-consistency + ultra-low-latency + massive corner is
      // a genuine trilemma; flag it rather than pretending there's a clean win.
      confidence: tension ? 'low' : 'high',
      capabilities: sig.weakTeam
        ? ['newsql-global']
        : ['newsql-global', 'relational-managed'],
    };
  }

  // Massive write-heavy relational without a hard strong-consistency demand:
  // sharding or NewSQL, but you have more freedom to relax.
  if (sig.massive && sig.writeHeavy) {
    return {
      pick: 'Sharded Postgres (Vitess/Citus) or NewSQL',
      why: 'Write-heavy at massive scale exceeds a single primary. Shard the relational data (by tenant/entity) or adopt NewSQL. Because strong consistency is not a hard requirement here, you can favor availability/latency (CAP: lean AP where safe).',
      tradeoffs:
        'Cross-shard queries and transactions get expensive; resharding is painful; you inherit distributed-systems complexity either way.',
      examples:
        'Large multi-tenant SaaS (Citus), high-write platforms (Vitess).',
      alternatives:
        'NewSQL (CockroachDB) if you want the system to handle distribution for you; partition by tenant to keep most queries single-shard.',
      reasons: [
        r('dataShape', 'Relational model.'),
        r(
          'interaction',
          'Massive scale + write-heavy → a single primary is the bottleneck; shard or go NewSQL.',
        ),
        r(
          'consistency',
          'Consistency is not strict → you can relax toward availability/latency where safe.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['newsql-global', 'relational-managed'],
    };
  }

  // Large + read-heavy relational: the classic primary + read replicas.
  if (sig.large && sig.readHeavy) {
    return {
      pick: 'PostgreSQL + read replicas',
      why: 'Relational integrity with read-heavy scale: writes to the primary, reads fanned across replicas. Simple, battle-tested, and you add replicas as read load grows.',
      tradeoffs:
        'Replication lag means replicas are eventually consistent — route read-your-writes to the primary or a synchronous replica. Writes still cap at one primary.',
      examples: 'Most B2B SaaS, e-commerce catalogs, reporting dashboards.',
      alternatives:
        'Add a Redis cache before adding more replicas; NewSQL only once writes (not reads) become the ceiling.',
      reasons: [
        r('dataShape', 'Relational model.'),
        r(
          'interaction',
          'Large scale + read-heavy → scale reads horizontally with replicas while keeping one authoritative primary.',
        ),
        ...(sig.strongConsistency
          ? [
              r(
                'consistency',
                'Strong reads must hit the primary (or a sync replica) to avoid serving stale data from lagging replicas.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: ['relational-managed'],
    };
  }

  // Default: boring is good.
  return {
    pick: 'PostgreSQL (single primary)',
    why: 'The default for relational, transactional data at small-to-mid scale: ACID, joins, mature tooling, JSON when you need it. Do not distribute until a real bottleneck forces you to.',
    tradeoffs:
      'A single primary caps write throughput; vertical scaling has a ceiling. These limits are usually years away — design to be shardable later, not now.',
    examples: 'Almost every startup MVP, internal tools, financial records.',
    alternatives:
      'MySQL is an equally fine choice — pick by team familiarity. Add read replicas/cache as the first scaling step.',
    reasons: [
      r('dataShape', 'Relational model with joins/transactions.'),
      r(
        'principle',
        'Scale and load are modest → reach for boring, proven Postgres; distribution is premature complexity here.',
      ),
      ...(sig.lowBudget
        ? [
            r(
              'budget',
              'Cost-sensitive → a single managed Postgres is the cheapest credible option.',
            ),
          ]
        : []),
    ],
    confidence: 'high',
    capabilities: ['relational-managed'],
  };
}
