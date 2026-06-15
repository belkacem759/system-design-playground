// ============================================================
//  QUIZ BANK — retrieval practice across system-design topics.
//  Hand-authored, gradable, and kept consistent with the engine
//  and the concept library. Explanations run through the inline
//  glossary, so concept terms are clickable.
//
//  To add questions: append to the relevant category array below.
//  Keep ids unique (prefix by category) and correctIndex valid.
// ============================================================

export type QuizCategory =
  | 'fundamentals'
  | 'databases'
  | 'storage'
  | 'caching'
  | 'messaging'
  | 'scaling'
  | 'network'
  | 'cdn'
  | 'search'
  | 'capacity'
  | 'reliability'
  | 'scenarios';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizCategoryMeta {
  id: QuizCategory;
  label: string;
  blurb: string;
}

export const QUIZ_CATEGORIES: QuizCategoryMeta[] = [
  {
    id: 'fundamentals',
    label: 'Fundamentals',
    blurb: 'CAP, PACELC, ACID, consistency, quorum, consensus',
  },
  {
    id: 'databases',
    label: 'Databases',
    blurb: 'Choosing a store by data shape & workload',
  },
  {
    id: 'storage',
    label: 'Storage internals',
    blurb: 'LSM vs B-tree, indexes, sharding, partition keys',
  },
  {
    id: 'caching',
    label: 'Caching',
    blurb: 'Strategies, invalidation, stampedes',
  },
  {
    id: 'messaging',
    label: 'Messaging',
    blurb: 'Queues, logs, pub-sub, delivery semantics',
  },
  {
    id: 'scaling',
    label: 'Scaling',
    blurb: 'Vertical/horizontal, autoscaling, serverless, regions',
  },
  {
    id: 'network',
    label: 'LB / API layer',
    blurb: 'L4/L7, gateways, service mesh, edge',
  },
  {
    id: 'cdn',
    label: 'CDN / edge',
    blurb: 'When it helps, what to cache, invalidation',
  },
  {
    id: 'search',
    label: 'Search',
    blurb: 'Postgres FTS vs Elasticsearch vs vectors',
  },
  {
    id: 'capacity',
    label: 'Capacity',
    blurb: 'Back-of-envelope QPS, storage, bandwidth',
  },
  {
    id: 'reliability',
    label: 'Reliability',
    blurb: 'Replication, failover, durability, backups',
  },
  {
    id: 'scenarios',
    label: 'Real-world scenarios',
    blurb: 'Apply it to named systems',
  },
];

const fundamentals: QuizQuestion[] = [
  {
    id: 'fund-cap-choice',
    category: 'fundamentals',
    prompt:
      'During a network partition, the CAP theorem says a distributed system must sacrifice one of…',
    options: [
      'Consistency or Availability',
      'Latency or Throughput',
      'Durability or Atomicity',
      'Partition tolerance or Latency',
    ],
    correctIndex: 0,
    explanation:
      'Partition tolerance is a given in a distributed system, so under a partition you must choose between strong consistency and availability.',
  },
  {
    id: 'fund-pacelc',
    category: 'fundamentals',
    prompt:
      'PACELC adds to CAP: even with no partition ("Else"), a strongly consistent system trades away…',
    options: ['Latency', 'Durability', 'Storage', 'Schema flexibility'],
    correctIndex: 0,
    explanation:
      'PACELC: if Partition then A vs C, Else Latency vs Consistency. Coordinating replicas for strong consistency costs latency even when nothing is broken.',
  },
  {
    id: 'fund-acid-isolation',
    category: 'fundamentals',
    prompt: 'In ACID, "Isolation" guarantees that…',
    options: [
      "concurrent transactions don't observe each other's partial state",
      'committed data survives a crash',
      'each transaction is all-or-nothing',
      'the schema is validated',
    ],
    correctIndex: 0,
    explanation:
      'Durability = survives a crash; Atomicity = all-or-nothing. Isolation governs how concurrent transactions interleave.',
  },
  {
    id: 'fund-linearizable',
    category: 'fundamentals',
    prompt: 'A linearizable (strongly consistent) system guarantees that…',
    options: [
      'every read returns the most recent completed write',
      'reads are always fast',
      'writes never block',
      'replicas never diverge, even during a partition',
    ],
    correctIndex: 0,
    explanation:
      'Strong consistency means once a write completes, every later read everywhere sees it — achieved via coordination, at a latency cost.',
  },
  {
    id: 'fund-ryw',
    category: 'fundamentals',
    prompt:
      'A user updates their profile but a refresh shows the old value. Most likely cause?',
    options: [
      'reading from a lagging replica (eventual consistency)',
      'the write was lost',
      'a cache stampede',
      'a disk failure',
    ],
    correctIndex: 0,
    explanation:
      'Asynchronous replicas exhibit replication lag. Fix read-your-writes by routing that user’s reads to the primary or a synchronous replica.',
  },
  {
    id: 'fund-quorum',
    category: 'fundamentals',
    prompt:
      'With N=3 replicas, which read/write quorum guarantees a read overlaps the latest write?',
    options: ['W=2, R=2', 'W=1, R=1', 'W=1, R=2', 'W=2, R=1'],
    correctIndex: 0,
    explanation:
      'A quorum needs W+R > N. With N=3, only W=2,R=2 (=4) exceeds 3, so the read and write sets always share a node.',
  },
  {
    id: 'fund-consensus',
    category: 'fundamentals',
    prompt: 'Algorithms like Raft and Paxos exist to…',
    options: [
      'agree on an ordered log across nodes despite failures',
      'compress data on disk',
      'balance load across servers',
      'shard data by key',
    ],
    correctIndex: 0,
    explanation:
      'Consensus lets a cluster agree on an ordered operation log even when nodes fail — the foundation under strongly-consistent distributed databases.',
  },
  {
    id: 'fund-strong-cost',
    category: 'fundamentals',
    prompt:
      'The primary cost of strong consistency in a distributed database is…',
    options: [
      'higher latency from cross-node coordination',
      'more disk usage',
      'weaker durability',
      'inability to use indexes',
    ],
    correctIndex: 0,
    explanation:
      'Every write must reach a quorum / achieve consensus before acknowledging — round-trips that add latency (PACELC’s else-latency).',
  },
  {
    id: 'fund-base',
    category: 'fundamentals',
    prompt: 'BASE (as opposed to ACID) prioritizes…',
    options: [
      'availability and eventual convergence',
      'strict multi-row transactions',
      'single-node performance',
      'rigid schemas',
    ],
    correctIndex: 0,
    explanation:
      'BASE = Basically Available, Soft state, Eventually consistent — the looser model many NoSQL stores adopt to scale and stay available.',
  },
  {
    id: 'fund-cap-singlenode',
    category: 'fundamentals',
    prompt:
      'Does CAP force a consistency-vs-availability choice for a single-node PostgreSQL?',
    options: [
      'No — CAP only applies to partitions between distributed nodes',
      'Yes, always',
      'Only for reads',
      'Only above 1M users',
    ],
    correctIndex: 0,
    explanation:
      'CAP is about network partitions between replicas. A single node has nothing to partition from, so the tradeoff does not apply.',
  },
  {
    id: 'fund-distributed-txn',
    category: 'fundamentals',
    prompt:
      'Cross-shard (distributed) transactions are expensive mainly because…',
    options: [
      'they require coordination / round-trips across nodes',
      'they cannot use indexes',
      'they bypass the cache',
      'they need more disk',
    ],
    correctIndex: 0,
    explanation:
      'Atomic commit across shards needs a coordination protocol (e.g. two-phase commit), adding latency and failure modes a single-shard write avoids.',
  },
  {
    id: 'fund-availability-9s',
    category: 'fundamentals',
    prompt:
      '"Four nines" (99.99%) of availability allows roughly how much downtime per year?',
    options: ['~52 minutes', '~8 hours', '~5 seconds', '~3.5 days'],
    correctIndex: 0,
    explanation:
      '99.99% ≈ 52 min/year. 99.9% ("three nines") ≈ 8.8 h/year; 99.999% ≈ 5 min/year. Each nine is ~10× less downtime.',
  },
];

const databases: QuizQuestion[] = [
  {
    id: 'db-newsql',
    category: 'databases',
    prompt:
      'Relational data, strong consistency required, AND massive write scale (a global ledger). Best fit?',
    options: [
      'A single PostgreSQL primary',
      'PostgreSQL with read replicas',
      'NewSQL / distributed SQL (Spanner, CockroachDB)',
      'MongoDB',
    ],
    correctIndex: 2,
    explanation:
      'A single primary caps writes and replicas only scale reads. NewSQL keeps ACID while scaling writes across nodes via consensus — a CP system by CAP.',
  },
  {
    id: 'db-shard',
    category: 'databases',
    prompt:
      'Relational, write-heavy at massive scale, but consistency can be relaxed. First move?',
    options: [
      'Add more read replicas',
      'Shard the data (or adopt NewSQL), leaning toward availability',
      'Put it all in Redis',
      'Switch to a graph database',
    ],
    correctIndex: 1,
    explanation:
      'Replicas do nothing for a write bottleneck. With no hard consistency need you can shard by a partition key and lean AP where safe.',
  },
  {
    id: 'db-replicas',
    category: 'databases',
    prompt:
      'Read-heavy relational workload at large (not massive) scale. Cheapest effective scaling step?',
    options: [
      'Shard immediately',
      'Add read replicas and a cache',
      'Go multi-region',
      'Rewrite on a document store',
    ],
    correctIndex: 1,
    explanation:
      'Scale reads before sharding writes: read replicas plus a cache buy lots of headroom cheaply. Watch replication lag for read-your-writes.',
  },
  {
    id: 'db-boring',
    category: 'databases',
    prompt:
      'Early MVP: relational data, < 10k users, modest everything. Database?',
    options: [
      'NewSQL, to be safe for the future',
      'A single PostgreSQL primary',
      'Cassandra',
      'Pre-sharded MySQL',
    ],
    correctIndex: 1,
    explanation:
      'Do not over-engineer. A single Postgres gives ACID, joins, and mature tooling; its limits are years away. Design to be shardable later, not now.',
  },
  {
    id: 'db-kv',
    category: 'databases',
    prompt:
      'Pure lookup by a single key, ultra-low latency, data is ephemeral. Store?',
    options: [
      'A relational database',
      'A distributed KV store (Redis / DynamoDB)',
      'A graph database',
      'Elasticsearch',
    ],
    correctIndex: 1,
    explanation:
      'Key-only access at low latency is what a KV store is for — design around the partition key. Ephemeral data makes an in-memory primary acceptable.',
  },
  {
    id: 'db-tsdb',
    category: 'databases',
    prompt:
      'A constant stream of timestamped sensor measurements, queried by time window. Database?',
    options: [
      'A general relational DB',
      'A time-series database (TimescaleDB / InfluxDB)',
      'A graph database',
      'A document store',
    ],
    correctIndex: 1,
    explanation:
      'Append-heavy, timestamped data with range-over-time queries is exactly what time-series engines optimize for, with automatic time partitioning.',
  },
  {
    id: 'db-jsonb',
    category: 'databases',
    prompt:
      'Flexible, nested documents BUT you also need ACID transactions. Best fit?',
    options: ['MongoDB', 'PostgreSQL with JSONB', 'Cassandra', 'Redis'],
    correctIndex: 1,
    explanation:
      'Postgres JSONB gives schemaless fields while keeping full ACID — you do not have to give up transactions to get document flexibility.',
  },
  {
    id: 'db-doc',
    category: 'databases',
    prompt:
      'Nested documents, evolving schema, high write throughput, eventual consistency is fine. Store?',
    options: [
      'A native document store (MongoDB)',
      'A single relational primary',
      'A graph database',
      'A time-series DB',
    ],
    correctIndex: 0,
    explanation:
      'A native document store maps to app objects and shards horizontally; with eventual consistency acceptable, its secondaries/sharding fit well.',
  },
  {
    id: 'db-graph',
    category: 'databases',
    prompt:
      'Relationships are the data and you do deep multi-hop traversals (fraud rings, friends-of-friends). Best fit?',
    options: [
      'Relational with many JOINs',
      'A graph database (Neo4j / Neptune)',
      'A KV store',
      'Object storage',
    ],
    correctIndex: 1,
    explanation:
      'Native graph engines traverse relationships far faster than recursive SQL joins. (For shallow 1–2 hop cases at low scale, Postgres CTEs are fine.)',
  },
  {
    id: 'db-blob',
    category: 'databases',
    prompt:
      'You need to store large video and image files. Where do the bytes go?',
    options: [
      'In a BLOB column in the relational DB',
      'Object storage (S3/GCS) + a metadata DB',
      'In Redis',
      'In a graph database',
    ],
    correctIndex: 1,
    explanation:
      'Large binaries belong in object storage; keep searchable metadata in a real database. Front public assets with a CDN.',
  },
  {
    id: 'db-vector',
    category: 'databases',
    prompt:
      'Semantic similarity search over a small corpus already living in Postgres. Simplest fit?',
    options: [
      'A dedicated vector DB',
      'pgvector inside Postgres',
      'Elasticsearch',
      'A graph database',
    ],
    correctIndex: 1,
    explanation:
      'At small corpus size, pgvector keeps embeddings beside your relational data — one store, no sync. Move to a dedicated ANN engine at scale.',
  },
  {
    id: 'db-widecolumn',
    category: 'databases',
    prompt:
      'Petabyte-scale, write-heavy, key-based access with predictable query patterns. Store?',
    options: [
      'A single PostgreSQL primary',
      'Cassandra / Bigtable (wide-column)',
      'MongoDB',
      'Neo4j',
    ],
    correctIndex: 1,
    explanation:
      'Wide-column stores (LSM-tree based) absorb enormous write throughput and partition by key — at the cost of joins and ad-hoc queries.',
  },
  {
    id: 'db-need-txn',
    category: 'databases',
    prompt:
      'You need multi-row ACID transactions across related entities. Best fit?',
    options: [
      'A relational / NewSQL database',
      'A KV store',
      'An eventually-consistent document store',
      'Object storage',
    ],
    correctIndex: 0,
    explanation:
      'Multi-entity transactional integrity is the relational model’s home turf; NewSQL extends it to scale. Most NoSQL stores limit cross-key transactions.',
  },
  {
    id: 'db-mongo-vs-jsonb',
    category: 'databases',
    prompt:
      'The main reason to pick a native document store over Postgres JSONB is…',
    options: [
      'you need horizontal write scaling beyond one primary',
      'you need to store JSON at all',
      'you need indexes on fields',
      'you need transactions',
    ],
    correctIndex: 0,
    explanation:
      'Postgres JSONB already gives indexed JSON + transactions. The differentiator is when writes outgrow a single primary and you need native sharding.',
  },
];

const storage: QuizQuestion[] = [
  {
    id: 'sto-lsm',
    category: 'storage',
    prompt: 'An LSM-tree (Cassandra, RocksDB, Bigtable) is optimized for…',
    options: [
      'high write throughput via sequential flushes',
      'in-place updates',
      'graph traversal',
      'exact range reads above all else',
    ],
    correctIndex: 0,
    explanation:
      'LSM-trees buffer writes in memory and flush sorted immutable files, making writes sequential and fast; background compaction keeps reads bounded.',
  },
  {
    id: 'sto-btree',
    category: 'storage',
    prompt: 'B-tree indexes (the default in Postgres/MySQL) favor…',
    options: [
      'predictable reads and range scans',
      'write throughput over reads',
      'append-only workloads',
      'key-only lookups exclusively',
    ],
    correctIndex: 0,
    explanation:
      'B-trees keep data sorted in pages and update in place — efficient reads and ranges. Compared to LSM-trees they trade write throughput for read performance.',
  },
  {
    id: 'sto-partition-key',
    category: 'storage',
    prompt: 'In DynamoDB, the single most consequential design choice is…',
    options: [
      'the partition key (it dictates placement and which queries are cheap)',
      'the region',
      'the instance size',
      'the cache TTL',
    ],
    correctIndex: 0,
    explanation:
      'The partition key determines data distribution and which queries stay single-partition. You must design around access patterns up front.',
  },
  {
    id: 'sto-hot-cause',
    category: 'storage',
    prompt:
      'One shard is overloaded while the others sit idle. Most likely cause?',
    options: [
      'a skewed partition key (hot partition)',
      'too many replicas',
      'the disk is full',
      'TLS overhead',
    ],
    correctIndex: 0,
    explanation:
      'A hot partition comes from a skewed key (a celebrity user, one popular product) sending disproportionate traffic to a single shard.',
  },
  {
    id: 'sto-hot-fix',
    category: 'storage',
    prompt: 'A reasonable mitigation for a hot key is to…',
    options: [
      'add a suffix to spread it across shards, and/or cache the hot item',
      'add more regions',
      'raise every TTL',
      'switch indexes to B-trees',
    ],
    correctIndex: 0,
    explanation:
      'Salting the key spreads load; caching the hot item absorbs reads. Both relieve the single overloaded partition.',
  },
  {
    id: 'sto-shard-cost',
    category: 'storage',
    prompt: 'The main downside of sharding is…',
    options: [
      'cross-shard queries and transactions become expensive',
      'reads always get slower',
      'you lose durability',
      'you can never use SQL again',
    ],
    correctIndex: 0,
    explanation:
      'Once data is split by key, any query or transaction spanning shards needs coordination — the cost you take on for write scalability.',
  },
  {
    id: 'sto-index-tradeoff',
    category: 'storage',
    prompt: 'Adding a database index speeds up matching reads but…',
    options: [
      'slows writes and uses more space',
      'reduces durability',
      'breaks transactions',
      'prevents replication',
    ],
    correctIndex: 0,
    explanation:
      'Every index must be maintained on each write and stored on disk — a read/write/space tradeoff, so index deliberately.',
  },
  {
    id: 'sto-denorm',
    category: 'storage',
    prompt: 'Denormalizing (duplicating) data is commonly done to…',
    options: [
      'avoid expensive joins / reads at scale',
      'save storage space',
      'enforce stronger consistency',
      'enable transactions',
    ],
    correctIndex: 0,
    explanation:
      'Denormalization trades extra storage and write complexity for faster reads by pre-joining data — common in NoSQL and read-heavy designs.',
  },
  {
    id: 'sto-compaction',
    category: 'storage',
    prompt: 'Background "compaction" in an LSM-tree store exists to…',
    options: [
      'merge sorted files and reclaim space so reads stay bounded',
      'encrypt data at rest',
      'replicate to other nodes',
      'balance network load',
    ],
    correctIndex: 0,
    explanation:
      'Writes pile up as many sorted files; compaction merges them and drops obsolete/overwritten entries, keeping read amplification in check.',
  },
  {
    id: 'sto-secondary-index',
    category: 'storage',
    prompt:
      'Secondary indexes are limited in many KV / wide-column stores because…',
    options: [
      'data is partitioned by the primary key, so secondary lookups span partitions',
      'they refuse to store extra columns',
      'indexes require SQL',
      'of licensing',
    ],
    correctIndex: 0,
    explanation:
      'When placement follows the primary key, an index on another field may live anywhere — turning a lookup into a scatter-gather across partitions.',
  },
];

const caching: QuizQuestion[] = [
  {
    id: 'cache-aside-default',
    category: 'caching',
    prompt:
      'The resilient default caching strategy for a read-heavy web app is…',
    options: [
      'cache-aside (check cache, on miss read DB and populate)',
      'write-back',
      'no caching',
      'cache everything forever',
    ],
    correctIndex: 0,
    explanation:
      'Cache-aside degrades to DB reads if the cache fails and suits read-heavy traffic. Cold misses and TTL staleness are the tradeoffs.',
  },
  {
    id: 'cache-writethrough',
    category: 'caching',
    prompt:
      'You have a strong-consistency requirement on cached values. Strategy?',
    options: [
      'cache-aside with a long TTL',
      'write-through',
      'write-back',
      'no cache, ever',
    ],
    correctIndex: 1,
    explanation:
      'Write-through updates cache and DB together so the cache never serves stale data; cache-aside with a long TTL would. Scope it narrowly.',
  },
  {
    id: 'cache-writeback-risk',
    category: 'caching',
    prompt: 'The main risk of a write-back (write-behind) cache is…',
    options: [
      'losing un-flushed writes if the cache dies',
      'higher read latency',
      'permanent staleness',
      'it cannot scale',
    ],
    correctIndex: 0,
    explanation:
      'Write-back acks the write at the cache and flushes to the DB later — fast, but a crash before flush loses those writes.',
  },
  {
    id: 'cache-stampede',
    category: 'caching',
    prompt:
      'A popular key expires and a flood of requests all hit the DB to rebuild it. This is a…',
    options: [
      'cache stampede (thundering herd)',
      'replication lag',
      'hot partition',
      'network partition',
    ],
    correctIndex: 0,
    explanation:
      'A cache stampede is the surge of concurrent misses rebuilding the same expired value, hammering the origin database.',
  },
  {
    id: 'cache-stampede-fix',
    category: 'caching',
    prompt: 'The best mitigation for a cache stampede is…',
    options: [
      'a single-flight lock + TTL jitter + stale-while-revalidate',
      'just a longer TTL',
      'more replicas',
      'disable caching',
    ],
    correctIndex: 0,
    explanation:
      'Let one request rebuild (single-flight), spread expiries with jitter, and serve slightly stale data while revalidating.',
  },
  {
    id: 'cache-private',
    category: 'caching',
    prompt: 'Which is the worst thing to cache under a shared key?',
    options: [
      'per-user private/personalized responses',
      'static images',
      'public product pages',
      'computed leaderboards',
    ],
    correctIndex: 0,
    explanation:
      'Caching personalized responses under a shared key leaks one user’s data to another. Scope by user or do not cache it.',
  },
  {
    id: 'cache-invalidation',
    category: 'caching',
    prompt: 'Cache invalidation is famously hard because…',
    options: [
      'keeping the cache in sync with the source of truth across writes and expiry is tricky',
      'caches are slow',
      'caches cannot store data',
      'it requires SQL',
    ],
    correctIndex: 0,
    explanation:
      'Knowing exactly when and where a cached value became stale — across writes, TTLs, and layers — is the perennial hard problem.',
  },
  {
    id: 'cache-writeheavy',
    category: 'caching',
    prompt: 'For a write-heavy workload, adding a read cache…',
    options: [
      'adds invalidation cost for little hit-rate benefit',
      'is always essential',
      'speeds up writes',
      'replaces the database',
    ],
    correctIndex: 0,
    explanation:
      'If reads are rare relative to writes, the cache rarely hits but still must be invalidated on every write — mostly cost, little benefit.',
  },
  {
    id: 'cache-durability',
    category: 'caching',
    prompt: 'Using Redis as the ONLY copy of important data is risky because…',
    options: [
      'it is in-memory and not durable by default',
      'it is too slow',
      'it cannot store strings',
      'it has no expiry',
    ],
    correctIndex: 0,
    explanation:
      'A cache is not a system of record. Treat Redis as a cache (or use a durable variant like MemoryDB) unless the data is truly ephemeral.',
  },
  {
    id: 'cache-multilayer',
    category: 'caching',
    prompt:
      'Ultra-low latency at global scale for a mix of static and hot dynamic data suggests…',
    options: [
      'a CDN at the edge + an in-memory cache for hot dynamic data',
      'one bigger cache node',
      'no caching',
      'write-back only',
    ],
    correctIndex: 0,
    explanation:
      'Cache static/semi-static content at the edge (CDN) and hot dynamic data in memory (Redis). One layer is rarely enough at that bar.',
  },
];

const messaging: QuizQuestion[] = [
  {
    id: 'msg-queue',
    category: 'messaging',
    prompt:
      'Traffic is spiky (flash sales) at moderate scale. What smooths the load on your workers?',
    options: [
      'Nothing — scale the DB vertically',
      'A message queue in front of the workers',
      'A graph database',
      'A CDN',
    ],
    correctIndex: 1,
    explanation:
      'A queue provides backpressure / load-leveling: bursts fill the buffer and workers drain it steadily, instead of a spike cascading into failure.',
  },
  {
    id: 'msg-log',
    category: 'messaging',
    prompt:
      'Write-heavy event firehose, data must be durable, and multiple teams want to replay history. Backbone?',
    options: [
      'A simple SQS-style queue',
      'Synchronous HTTP calls',
      'A log-based stream (Kafka / Kinesis)',
      'A write-back cache',
    ],
    correctIndex: 2,
    explanation:
      'A durable, partitioned log retains events so many independent consumers can replay history — unlike a queue that drops messages after consumption.',
  },
  {
    id: 'msg-backpressure',
    category: 'messaging',
    prompt: 'A queue in front of workers primarily provides…',
    options: [
      'backpressure / load-leveling for bursts',
      'strong consistency',
      'cheaper storage',
      'SQL queries',
    ],
    correctIndex: 0,
    explanation:
      'The buffer decouples producers from consumers so a traffic spike does not overwhelm downstream services.',
  },
  {
    id: 'msg-idempotent',
    category: 'messaging',
    prompt: 'Because most queues deliver at-least-once, consumers must be…',
    options: ['idempotent', 'stateless', 'synchronous', 'sharded'],
    correctIndex: 0,
    explanation:
      'A message may be delivered more than once (e.g. after a crash before ack), so processing it twice must be safe — usually via a dedupe key.',
  },
  {
    id: 'msg-log-vs-queue',
    category: 'messaging',
    prompt: 'A key difference between a log (Kafka) and a queue (SQS) is…',
    options: [
      'a log retains messages for replay by many consumers; a queue typically removes after consumption',
      'a queue is always faster',
      'a log cannot scale',
      'they are identical',
    ],
    correctIndex: 0,
    explanation:
      'Logs are durable, replayable, multi-consumer streams; queues are work distribution where a message is consumed once and gone.',
  },
  {
    id: 'msg-ordering',
    category: 'messaging',
    prompt: 'Kafka guarantees message ordering…',
    options: [
      'only within a partition',
      'globally across all partitions',
      'never',
      'only with a single consumer',
    ],
    correctIndex: 0,
    explanation:
      'Ordering holds within a partition. To keep related events ordered, route them to the same partition via a partition key.',
  },
  {
    id: 'msg-pubsub',
    category: 'messaging',
    prompt:
      'One event must independently reach many different subscribers. Pattern?',
    options: [
      'publish-subscribe (topic fan-out)',
      'a single FIFO queue',
      'direct RPC to each subscriber',
      'a nightly cron job',
    ],
    correctIndex: 0,
    explanation:
      'Pub-sub fans one published event out to many subscribers, decoupling the producer from the (changing) set of consumers.',
  },
  {
    id: 'msg-exactly-once',
    category: 'messaging',
    prompt:
      '"Exactly-once delivery" in distributed messaging is best understood as…',
    options: [
      'hard — usually achieved as at-least-once + idempotent processing',
      'the trivial default everywhere',
      'cheaper than at-least-once',
      'impossible to even approximate',
    ],
    correctIndex: 0,
    explanation:
      'True exactly-once delivery is extremely hard; in practice you get at-least-once delivery plus idempotent consumers for effectively-once results.',
  },
  {
    id: 'msg-no-broker',
    category: 'messaging',
    prompt:
      'Steady, low-scale background work (send a welcome email). Do you need Kafka?',
    options: [
      'No — a simple queue or direct async call is enough',
      'Yes, always use Kafka',
      'Yes, only Kafka is durable',
      'Yes, for ordering',
    ],
    correctIndex: 0,
    explanation:
      'A log-based stream is overkill here. Do not add broker complexity before the coupling actually hurts.',
  },
  {
    id: 'msg-dlq',
    category: 'messaging',
    prompt: 'A dead-letter queue (DLQ) is used for…',
    options: [
      'messages that repeatedly fail processing',
      'high-priority messages',
      'encrypted messages',
      'strictly ordered messages',
    ],
    correctIndex: 0,
    explanation:
      'A DLQ captures messages that exceed retry limits so they can be inspected/replayed without blocking the main queue.',
  },
  {
    id: 'msg-cdc',
    category: 'messaging',
    prompt: 'Change Data Capture (CDC) streams…',
    options: [
      'a database’s change log to downstream consumers',
      'cache misses',
      'only user clicks',
      'CDN access logs',
    ],
    correctIndex: 0,
    explanation:
      'CDC turns committed DB changes into an event stream — handy for keeping search indexes, caches, and warehouses in sync.',
  },
  {
    id: 'msg-sync-coupling',
    category: 'messaging',
    prompt:
      'Calling a slow downstream service synchronously in the request path risks…',
    options: [
      'back-pressure that ties up your own threads and cascades failures',
      'lower storage cost',
      'stronger consistency',
      'nothing at all',
    ],
    correctIndex: 0,
    explanation:
      'Synchronous coupling means a slow dependency stalls your callers; an async queue decouples and isolates that latency.',
  },
];

const scaling: QuizQuestion[] = [
  {
    id: 'scale-small-vertical',
    category: 'scaling',
    prompt: 'Small early-stage app, modest load. Cheapest scaling approach?',
    options: [
      'Vertical scaling (a bigger box) while keeping the app stateless',
      'Immediate sharding',
      'Multi-region from day one',
      'A service mesh',
    ],
    correctIndex: 0,
    explanation:
      'Scale up first; keep the app stateless so you can scale out later without a rewrite. Distribution now is premature complexity.',
  },
  {
    id: 'scale-stateless',
    category: 'scaling',
    prompt: 'Why design application services to be stateless?',
    options: [
      'any instance can serve any request → easy horizontal scaling',
      'they use less memory',
      'they avoid needing a database',
      'they are inherently more secure',
    ],
    correctIndex: 0,
    explanation:
      'With state in a shared DB/cache rather than the instance, you add or remove identical replicas behind a load balancer freely.',
  },
  {
    id: 'scale-vertical-limit',
    category: 'scaling',
    prompt: 'Vertical scaling (a bigger machine) eventually hits…',
    options: [
      'a hard single-machine ceiling',
      'no limit at all',
      'only a network limit',
      'a licensing limit only',
    ],
    correctIndex: 0,
    explanation:
      'There is a largest box you can buy. Past it you must scale out (horizontal) — which is why statelessness matters early.',
  },
  {
    id: 'scale-serverless',
    category: 'scaling',
    prompt: 'A downside of serverless (e.g. Lambda) at sustained high load is…',
    options: [
      'per-request cost and cold-start latency',
      'it cannot scale up',
      'no language support',
      'no network access',
    ],
    correctIndex: 0,
    explanation:
      'Serverless shines for spiky/idle workloads (scale to zero), but per-request pricing and cold starts hurt under steady heavy traffic.',
  },
  {
    id: 'scale-readfirst',
    category: 'scaling',
    prompt: 'A read-heavy database is straining. First scaling step?',
    options: [
      'Read replicas + a cache',
      'Shard immediately',
      'Multi-region',
      'Rewrite in NoSQL',
    ],
    correctIndex: 0,
    explanation:
      'Replicas and caching scale reads cheaply and reversibly. Reserve sharding for when writes (not reads) are the ceiling.',
  },
  {
    id: 'scale-autoscale-queue',
    category: 'scaling',
    prompt: 'For bursty, event-driven load, autoscaling pairs best with…',
    options: [
      'a queue to absorb spikes',
      'one bigger instance',
      'strong consistency',
      'a graph database',
    ],
    correctIndex: 0,
    explanation:
      'A queue buffers the burst while autoscaling adds workers, so spikes fill the buffer instead of dropping requests.',
  },
  {
    id: 'scale-multiregion',
    category: 'scaling',
    prompt: 'You add multi-region primarily for…',
    options: [
      'lower latency to distant users and/or disaster resilience',
      'cheaper storage',
      'simpler operations',
      'free strong consistency',
    ],
    correctIndex: 0,
    explanation:
      'Multi-region cuts latency for global users and survives a regional outage — but multi-region strong consistency costs write latency, not saves it.',
  },
  {
    id: 'scale-premature',
    category: 'scaling',
    prompt: 'At ~5k users, building sharding + multi-region up front is…',
    options: [
      'over-engineering — stay simple and stateless',
      'required for correctness',
      'cheaper than scaling later',
      'necessary for durability',
    ],
    correctIndex: 0,
    explanation:
      'Design for the next 12–18 months, not hypothetical billions. Premature distribution adds cost and complexity you do not need yet.',
  },
  {
    id: 'scale-coldstart',
    category: 'scaling',
    prompt:
      'Autoscaling out on a traffic spike can briefly add latency because of…',
    options: [
      'cold starts while new instances warm up',
      'the load balancer caching',
      'replication lag only',
      'DNS',
    ],
    correctIndex: 0,
    explanation:
      'New instances need time to boot and warm caches/connections; front with a queue and keep warm capacity for sharp spikes.',
  },
  {
    id: 'scale-db-bottleneck',
    category: 'scaling',
    prompt:
      'After scaling app servers horizontally, the next bottleneck is usually…',
    options: ['the database', 'the load balancer', 'DNS', 'the CDN'],
    correctIndex: 0,
    explanation:
      'Stateless app tiers scale easily; the shared database becomes the contended resource — hence replicas, caching, then sharding.',
  },
];

const network: QuizQuestion[] = [
  {
    id: 'net-small',
    category: 'network',
    prompt: 'A single small service. Simplest "load balancer"?',
    options: [
      'A reverse proxy (Nginx/Caddy) in front',
      'A full service mesh',
      'A global anycast network',
      'Apigee',
    ],
    correctIndex: 0,
    explanation:
      'At low scale a reverse proxy handles TLS and routing and leaves room to add backends later. No fleet or mesh needed yet.',
  },
  {
    id: 'net-l4-latency',
    category: 'network',
    prompt:
      'For an ultra-low-latency, protocol-agnostic backend, you lean toward…',
    options: [
      'an L4 load balancer (+ anycast/edge routing)',
      'a heavyweight L7 gateway',
      'a graph database',
      'a CDN only',
    ],
    correctIndex: 0,
    explanation:
      'L4 (transport) balancing adds minimal overhead; pair with anycast so users hit the nearest region. You give up HTTP-aware routing.',
  },
  {
    id: 'net-l7-routing',
    category: 'network',
    prompt: 'An L7 (application) load balancer can route by…',
    options: [
      'HTTP path / host / header',
      'IP address only',
      'MAC address',
      'TCP port only',
    ],
    correctIndex: 0,
    explanation:
      'L7 understands HTTP, so it can do path/host/header routing, TLS termination, and sticky sessions — the default for HTTP services.',
  },
  {
    id: 'net-l4-vs-l7',
    category: 'network',
    prompt: 'Compared to L7, an L4 load balancer…',
    options: [
      'operates at transport (TCP/UDP) with lower overhead and no HTTP awareness',
      'reads HTTP request bodies',
      'only does TLS',
      'is always slower',
    ],
    correctIndex: 0,
    explanation:
      'L4 forwards packets/connections without parsing HTTP — faster and protocol-agnostic, but it cannot make content-based routing decisions.',
  },
  {
    id: 'net-mesh',
    category: 'network',
    prompt: 'A service mesh (Istio/Envoy) primarily handles…',
    options: [
      'east-west service-to-service traffic (mTLS, retries, observability)',
      'north-south user traffic only',
      'database sharding',
      'CDN caching',
    ],
    correctIndex: 0,
    explanation:
      'A mesh manages internal service-to-service calls via sidecars. It is justified only with many services AND a team to operate it.',
  },
  {
    id: 'net-gateway',
    category: 'network',
    prompt: 'An API gateway centralizes…',
    options: [
      'auth, rate limiting, routing, and versioning for external APIs',
      'disk storage',
      'consensus',
      'LSM compaction',
    ],
    correctIndex: 0,
    explanation:
      'A gateway is the north-south entry point that handles cross-cutting API concerns so each service does not reimplement them.',
  },
  {
    id: 'net-mesh-when',
    category: 'network',
    prompt: 'A service mesh is worth its complexity when…',
    options: [
      'you have many services AND the ops team to run it',
      'you have a single monolith',
      'you just need a cache',
      'you want a CDN',
    ],
    correctIndex: 0,
    explanation:
      'Sidecars, a control plane, and added debugging surface only pay off at meaningful service count with operational maturity.',
  },
  {
    id: 'net-sticky',
    category: 'network',
    prompt:
      'Relying on sticky sessions at the load balancer is a smell because…',
    options: [
      'it breaks statelessness; prefer a shared session store',
      'it is too fast',
      'it costs money',
      'it requires L4',
    ],
    correctIndex: 0,
    explanation:
      'Pinning a user to one instance prevents free horizontal scaling and fails when that instance dies. Externalize session state instead.',
  },
];

const cdn: QuizQuestion[] = [
  {
    id: 'cdn-best',
    category: 'cdn',
    prompt: 'A CDN delivers the biggest win for…',
    options: [
      'read-heavy, cacheable/static content served to a global audience',
      'write-heavy private data',
      'strongly-consistent transactions',
      'a single-region internal tool',
    ],
    correctIndex: 0,
    explanation:
      'Edge caching shines when content is cacheable and read far more than written, especially across geographies.',
  },
  {
    id: 'cdn-invalidation',
    category: 'cdn',
    prompt: 'The cleanest CDN cache-busting strategy is…',
    options: [
      'content-hashed immutable URLs (change the URL to change the content)',
      'purge everything on every deploy',
      'never cache',
      'a 1-second TTL on everything',
    ],
    correctIndex: 0,
    explanation:
      'Immutable, versioned URLs sidestep invalidation entirely; purges are eventually applied and metered.',
  },
  {
    id: 'cdn-nocache',
    category: 'cdn',
    prompt: 'What must you NOT cache at a shared CDN edge?',
    options: [
      'per-user authenticated responses without scoping',
      'public CSS/JS bundles',
      'product images',
      'web fonts',
    ],
    correctIndex: 0,
    explanation:
      'Caching personalized/authenticated responses under a shared key can serve one user’s data to another. Mark them private or scope with Vary.',
  },
  {
    id: 'cdn-bandwidth',
    category: 'cdn',
    prompt: 'Beyond latency, a CDN also…',
    options: [
      'offloads bandwidth from your origin',
      'increases write throughput',
      'enforces ACID',
      'shards your database',
    ],
    correctIndex: 0,
    explanation:
      'Serving from edge PoPs means most requests never reach your origin, cutting egress and origin load.',
  },
  {
    id: 'cdn-notworth',
    category: 'cdn',
    prompt: 'For a low-traffic, single-region internal app, a CDN is…',
    options: [
      'probably unnecessary beyond static assets',
      'mandatory',
      'a way to speed up writes',
      'required for durability',
    ],
    correctIndex: 0,
    explanation:
      'With little traffic and one region the origin can serve directly; a CDN’s value (geo reach, offload) is mostly absent.',
  },
  {
    id: 'cdn-edge-fn',
    category: 'cdn',
    prompt: 'Edge functions are a good fit for…',
    options: [
      'lightweight logic near users (auth checks, redirects, A/B)',
      'heavy batch compute',
      'long-lived stateful connections',
      'large ML training jobs',
    ],
    correctIndex: 0,
    explanation:
      'Edge runtimes are constrained (short CPU/time, limited data access) — perfect for small request-time logic, wrong for heavy/stateful work.',
  },
];

const search: QuizQuestion[] = [
  {
    id: 'search-pg-fts',
    category: 'search',
    prompt:
      'Modest keyword search over data already in your relational DB. Usually enough?',
    options: [
      'Stand up an Elasticsearch cluster',
      'PostgreSQL full-text search (tsvector + GIN)',
      'A dedicated vector DB',
      'A graph database',
    ],
    correctIndex: 1,
    explanation:
      'Postgres FTS handles modest keyword search inside the DB you already run — no second system to operate and sync.',
  },
  {
    id: 'search-es',
    category: 'search',
    prompt:
      'A large catalog needing relevance ranking, facets, and typo tolerance calls for…',
    options: [
      'Postgres LIKE queries',
      'a dedicated search engine (Elasticsearch / OpenSearch)',
      'a KV store',
      'a graph database',
    ],
    correctIndex: 1,
    explanation:
      'An inverted-index engine is built for relevance, faceting, highlighting, and typo tolerance, and scales search independently of the primary DB.',
  },
  {
    id: 'search-not-sot',
    category: 'search',
    prompt: 'A dedicated search engine should be treated as…',
    options: [
      'a secondary index rebuilt from the source DB',
      'the system of record',
      'a cache layer only',
      'a message queue',
    ],
    correctIndex: 0,
    explanation:
      'It is not durable source-of-truth; you reindex from the database (often via CDC). Losing the index should be recoverable.',
  },
  {
    id: 'search-fuzzy',
    category: 'search',
    prompt: 'To add typo-tolerant matching within Postgres, you reach for…',
    options: [
      'pg_trgm / trigram indexes',
      'a brand-new cluster',
      'Redis',
      'a CDN',
    ],
    correctIndex: 0,
    explanation:
      'The pg_trgm extension enables similarity/fuzzy matching, often enough before graduating to a dedicated search engine.',
  },
  {
    id: 'search-vector',
    category: 'search',
    prompt: 'Search by meaning (semantic), not keywords, requires…',
    options: [
      'vector / embedding similarity (approximate nearest neighbor)',
      'an inverted index only',
      'a B-tree',
      'a message queue',
    ],
    correctIndex: 0,
    explanation:
      'Semantic search compares embedding vectors via ANN indexes (HNSW/IVF); hybrid systems blend this with keyword scoring.',
  },
  {
    id: 'search-sync',
    category: 'search',
    prompt:
      'The recurring operational challenge with a separate search index is…',
    options: [
      'keeping it in sync with the source of truth (CDC / dual writes)',
      'that it is too fast',
      'that it cannot rank results',
      'that it needs SQL',
    ],
    correctIndex: 0,
    explanation:
      'Two stores means drift; you keep them consistent via change capture or careful dual writes, and accept eventual consistency on the index.',
  },
];

const capacity: QuizQuestion[] = [
  {
    id: 'cap-avg-qps',
    category: 'capacity',
    prompt:
      '1M daily active users each make 100 requests/day. Roughly what average QPS?',
    options: ['~1,200 QPS', '~100 QPS', '~1.2M QPS', '~12 QPS'],
    correctIndex: 0,
    explanation:
      '100M requests ÷ 86,400 s ≈ 1,157 ≈ ~1.2k QPS average. (Back-of-envelope: DAU × req/user ÷ seconds per day.)',
  },
  {
    id: 'cap-peak',
    category: 'capacity',
    prompt:
      'Average is ~1k QPS and the peak factor is 5×. Plan capacity for about…',
    options: ['~5k QPS', '~1k QPS', '~200 QPS', '~5M QPS'],
    correctIndex: 0,
    explanation:
      'Peak QPS = average × peak factor. You size for the peak, not the average, or you fall over at the daily spike.',
  },
  {
    id: 'cap-storage',
    category: 'capacity',
    prompt:
      '1M writes/day at ~1KB each generates roughly how much new data per day?',
    options: ['~1 GB/day', '~1 TB/day', '~1 MB/day', '~1 PB/day'],
    correctIndex: 0,
    explanation:
      '1,000,000 × 1KB = 1,000,000 KB ≈ 1 GB/day (before replication and indexes).',
  },
  {
    id: 'cap-why',
    category: 'capacity',
    prompt: 'Back-of-envelope estimation in a design interview is mainly for…',
    options: [
      'sizing the system and spotting which tier becomes the bottleneck',
      'computing the exact cloud bill',
      'choosing a programming language',
      'writing unit tests',
    ],
    correctIndex: 0,
    explanation:
      'Rough numbers tell you whether one box suffices or you need sharding/caching/CDN — they drive the design, not the invoice.',
  },
  {
    id: 'cap-readheavy',
    category: 'capacity',
    prompt:
      'Estimation shows a 99% read workload. That points to heavy investment in…',
    options: [
      'caching and read replicas',
      'write sharding first',
      'more message queues',
      'a graph database',
    ],
    correctIndex: 0,
    explanation:
      'Reads dominate, so a cache and replicas remove most load from the primary — the highest-leverage spend.',
  },
  {
    id: 'cap-bandwidth',
    category: 'capacity',
    prompt:
      'Serving 1M reads/day of 1MB objects is roughly what egress per day?',
    options: ['~1 TB/day', '~1 GB/day', '~1 PB/day', '~1 MB/day'],
    correctIndex: 0,
    explanation:
      '1,000,000 × 1MB = 1,000,000 MB ≈ 1 TB/day — large enough that a CDN to offload origin bandwidth pays off.',
  },
  {
    id: 'cap-replication',
    category: 'capacity',
    prompt:
      'Storing 1 TB of data with a replication factor of 3 consumes roughly…',
    options: ['~3 TB of raw storage', '~1 TB', '~333 GB', '~9 TB'],
    correctIndex: 0,
    explanation:
      'Each replica is a full copy, so raw storage ≈ data × replication factor (ignoring compression).',
  },
  {
    id: 'cap-tiering',
    category: 'capacity',
    prompt: 'Rarely-accessed old data is best moved to…',
    options: [
      'cheaper cold / archive storage tiers',
      'the in-memory cache',
      'the primary DB’s hot index',
      'a CDN',
    ],
    correctIndex: 0,
    explanation:
      'Lifecycle policies shift cold data to cheaper tiers (e.g. S3 Glacier) to control cost without deleting it.',
  },
];

const reliability: QuizQuestion[] = [
  {
    id: 'rel-async-repl',
    category: 'reliability',
    prompt: 'Asynchronous replication is faster than synchronous but risks…',
    options: [
      'losing recent writes if the primary fails before they replicate',
      'higher read latency',
      'losing all durability',
      'breaking local ACID',
    ],
    correctIndex: 0,
    explanation:
      'Async acks the write before replicas confirm, so a failover can lose the last few un-replicated writes — the speed/safety tradeoff.',
  },
  {
    id: 'rel-replication-why',
    category: 'reliability',
    prompt: 'Keeping multiple replicas of data is primarily for…',
    options: [
      'availability and durability if a node fails',
      'faster writes',
      'cheaper storage',
      'automatic strong consistency',
    ],
    correctIndex: 0,
    explanation:
      'Replicas let the system survive a node loss and serve reads from more places; consistency across them is a separate design choice.',
  },
  {
    id: 'rel-rpo',
    category: 'reliability',
    prompt: 'RPO (Recovery Point Objective) measures…',
    options: [
      'how much data (in time) you can afford to lose',
      'how fast you recover',
      'overall uptime percentage',
      'request latency',
    ],
    correctIndex: 0,
    explanation:
      'RPO = acceptable data loss window; RTO = acceptable time-to-recover. They drive backup frequency and failover design.',
  },
  {
    id: 'rel-backups',
    category: 'reliability',
    prompt: 'Replicas are NOT a substitute for backups because…',
    options: [
      'a bad delete or corruption replicates instantly to every copy',
      'replicas are slower',
      'backups are real-time',
      'replicas cost more',
    ],
    correctIndex: 0,
    explanation:
      'Replication faithfully copies mistakes too. Point-in-time backups let you recover from logical corruption and accidental deletes.',
  },
  {
    id: 'rel-idempotent-retry',
    category: 'reliability',
    prompt:
      'Clients retry on timeout. To avoid double-charging a customer, the payment API should be…',
    options: [
      'idempotent (e.g. accept an idempotency key)',
      'faster',
      'cached',
      'sharded',
    ],
    correctIndex: 0,
    explanation:
      'An idempotency key lets the server detect and ignore a duplicate retry so the charge happens exactly once.',
  },
  {
    id: 'rel-spof',
    category: 'reliability',
    prompt: 'A single load-balancer instance in front of your fleet is…',
    options: [
      'a single point of failure — make it highly available',
      'fine forever',
      'more durable than a cluster',
      'stateless by definition',
    ],
    correctIndex: 0,
    explanation:
      'If the one LB dies, everything behind it is unreachable. Run it redundantly (managed LBs do this for you).',
  },
  {
    id: 'rel-degrade',
    category: 'reliability',
    prompt: 'When the cache layer fails, a cache-aside design…',
    options: [
      'degrades to reading from the database rather than failing',
      'loses all data',
      'blocks all writes',
      'requires a full restart',
    ],
    correctIndex: 0,
    explanation:
      'Because the app falls back to the DB on a miss, a cache outage is a performance hit, not an outage — graceful degradation.',
  },
  {
    id: 'rel-multi-az',
    category: 'reliability',
    prompt: 'Deploying across multiple availability zones protects against…',
    options: [
      'a single datacenter / AZ failure',
      'application bugs',
      'bad deploys',
      'DDoS exclusively',
    ],
    correctIndex: 0,
    explanation:
      'Multi-AZ survives the loss of one datacenter. It does not help with logical failures (bugs, bad deploys) — that is what backups/rollbacks are for.',
  },
];

const scenarios: QuizQuestion[] = [
  {
    id: 'scn-url',
    category: 'scenarios',
    prompt:
      'URL shortener: massive reads, tiny writes, lookup by short code. Primary store?',
    options: [
      'A KV store (DynamoDB/Cassandra) behind a cache + CDN',
      'A graph database',
      'Elasticsearch',
      'A relational DB with many JOINs',
    ],
    correctIndex: 0,
    explanation:
      'A short code → URL mapping is a pure key lookup, overwhelmingly reads. A KV store with heavy caching (eventual consistency is fine) fits.',
  },
  {
    id: 'scn-feed',
    category: 'scenarios',
    prompt: 'The hard problem in a large social feed (Twitter/X) is…',
    options: [
      'fan-out of posts to millions of followers',
      'storing the text of tweets',
      'user login',
      'styling the timeline',
    ],
    correctIndex: 0,
    explanation:
      'Designs precompute timelines (fan-out on write) for most users and fall back to fan-out on read for huge accounts, leaning on caching.',
  },
  {
    id: 'scn-uber',
    category: 'scenarios',
    prompt: 'Ride-matching (Uber): which operation needs strong consistency?',
    options: [
      'the trip assignment (don’t double-book a driver)',
      'the map tiles',
      'marketing emails',
      'the profile photo',
    ],
    correctIndex: 0,
    explanation:
      'Location pings are write-heavy and tolerate looseness, but assigning a driver to a rider must be consistent to avoid double-booking.',
  },
  {
    id: 'scn-netflix',
    category: 'scenarios',
    prompt: 'The dominant concern for a video-streaming service (Netflix) is…',
    options: [
      'read bandwidth / CDN delivery of large files',
      'the relational metadata DB',
      'the message queue',
      'the search index',
    ],
    correctIndex: 0,
    explanation:
      'The bytes are huge and read-dominated; the CDN (and adaptive bitrate) is the whole game. Metadata is tiny by comparison.',
  },
  {
    id: 'scn-chat',
    category: 'scenarios',
    prompt: 'A messaging app (WhatsApp) must guarantee, per conversation…',
    options: [
      'ordering and durability of messages',
      'global linearizability across all users',
      'that losing messages is acceptable',
      'no persistence at all',
    ],
    correctIndex: 0,
    explanation:
      'Messages must not be lost and must arrive in order within a conversation; delivery fans out to a user’s devices over long-lived connections.',
  },
  {
    id: 'scn-ecommerce',
    category: 'scenarios',
    prompt: 'Decrementing inventory at e-commerce checkout requires…',
    options: [
      'a transaction / strong consistency (no overselling)',
      'eventual consistency',
      'a CDN',
      'a graph database',
    ],
    correctIndex: 0,
    explanation:
      'Overselling stock or double-charging is unacceptable, so checkout is a relational/transactional path even if browsing is cached and eventual.',
  },
  {
    id: 'scn-iot',
    category: 'scenarios',
    prompt: 'Millions of IoT sensors emitting metrics should be stored in…',
    options: [
      'a time-series / wide-column store fed by a streaming ingest layer',
      'a graph database',
      'object storage only',
      'a single Postgres row',
    ],
    correctIndex: 0,
    explanation:
      'Write-heavy timestamped data wants a TSDB (or wide-column at extreme scale), a streaming pipeline, and downsampling/retention policies.',
  },
  {
    id: 'scn-gdocs',
    category: 'scenarios',
    prompt: 'Concurrent real-time editing (Google Docs) is solved with…',
    options: [
      'Operational Transformation or CRDTs (edits converge)',
      'two-phase commit on every keystroke',
      'a global lock per document',
      'accepting lost edits',
    ],
    correctIndex: 0,
    explanation:
      'OT/CRDTs merge concurrent edits to a consistent result. The goal is convergence, not strict global linearizability.',
  },
  {
    id: 'scn-ratelimit',
    category: 'scenarios',
    prompt: 'A distributed rate limiter is typically built on…',
    options: [
      'a fast in-memory counter store (Redis) with TTLs',
      'a relational write per request',
      'a CDN',
      'a graph database',
    ],
    correctIndex: 0,
    explanation:
      'Counters with expiry in Redis (token/leaky bucket or sliding window) give the low-latency, shared state a rate limiter needs.',
  },
  {
    id: 'scn-notify',
    category: 'scenarios',
    prompt: 'Sending a push notification to 10M users is best done via…',
    options: [
      'a queue/streaming pipeline with worker fan-out (async)',
      'synchronous calls in the request path',
      'a single thread',
      'a CDN',
    ],
    correctIndex: 0,
    explanation:
      'Fan-out to millions is asynchronous work: enqueue, then a fleet of idempotent workers delivers in parallel without blocking any request.',
  },
];

export const QUIZ: QuizQuestion[] = [
  ...fundamentals,
  ...databases,
  ...storage,
  ...caching,
  ...messaging,
  ...scaling,
  ...network,
  ...cdn,
  ...search,
  ...capacity,
  ...reliability,
  ...scenarios,
];

/** Count of questions per category (for the topic picker). */
export function countByCategory(): Record<QuizCategory, number> {
  const counts = Object.fromEntries(
    QUIZ_CATEGORIES.map((c) => [c.id, 0]),
  ) as Record<QuizCategory, number>;
  for (const q of QUIZ) counts[q.category] += 1;
  return counts;
}
