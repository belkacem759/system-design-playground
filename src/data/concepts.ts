import type { CapabilityTag } from '../types';

// ============================================================
//  CONCEPT KNOWLEDGE BASE
//  Powers: inline glossary popovers, the concept library, the
//  per-recommendation "go deeper" panels, and quiz explanations.
//
//  `short` = one-line popover. `long` = library / deep-dive prose.
//  Resource URLs are stable references (book/paper/Wikipedia) but
//  // verify: them periodically — the web rots.
// ============================================================

export type ResourceKind = 'book' | 'paper' | 'blog' | 'docs';

export interface ConceptResource {
  label: string;
  url: string;
  kind: ResourceKind;
}

export interface Concept {
  id: string;
  term: string;
  /** Strings the inline linkifier will match in prose (longest matched first). */
  aliases: string[];
  short: string;
  long: string;
  related: string[];
  resources: ConceptResource[];
}

const DDIA: ConceptResource = {
  label: 'Designing Data-Intensive Applications (Kleppmann)',
  url: 'https://dataintensive.net',
  kind: 'book',
};

export const CONCEPTS: Concept[] = [
  {
    id: 'cap',
    term: 'CAP theorem',
    aliases: ['CAP theorem', 'CAP'],
    short:
      'Under a network partition you must choose: stay consistent (CP) or stay available (AP) — you cannot have both.',
    long: 'CAP says that when the network partitions (some nodes cannot talk to others), a distributed system must choose between Consistency (every read sees the latest write) and Availability (every request gets a non-error response). It is only a choice DURING a partition — the rest of the time you can have both. In practice "CP vs AP" is a simplification; PACELC refines it.',
    related: [
      'pacelc',
      'strong-consistency',
      'eventual-consistency',
      'consensus',
    ],
    resources: [
      {
        label: 'Please stop calling databases CP or AP (Kleppmann)',
        url: 'https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html',
        kind: 'blog',
      },
      {
        label: 'CAP theorem (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/CAP_theorem',
        kind: 'docs',
      },
    ],
  },
  {
    id: 'pacelc',
    term: 'PACELC',
    aliases: ['PACELC'],
    short:
      'Extends CAP: if Partitioned, trade Availability vs Consistency; Else, trade Latency vs Consistency.',
    long: 'PACELC notes that CAP only talks about partitions, but even with a healthy network you still trade latency against consistency: keeping replicas strongly consistent means waiting for them to agree on every write. So the full statement is "if Partition then A vs C, Else L vs C." It explains why strong consistency costs latency even when nothing is broken.',
    related: ['cap', 'consensus', 'strong-consistency', 'replication-lag'],
    resources: [
      {
        label: 'PACELC (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/PACELC_design_principle',
        kind: 'docs',
      }, // verify: slug
      DDIA,
    ],
  },
  {
    id: 'acid',
    term: 'ACID',
    aliases: ['ACID'],
    short:
      'Atomicity, Consistency, Isolation, Durability — the transactional guarantees of classic relational DBs.',
    long: 'ACID describes a transaction that is all-or-nothing (Atomic), leaves the DB valid (Consistent), behaves as if run alone (Isolated), and survives crashes once committed (Durable). It is what lets you move money or decrement inventory safely. Distributing ACID across many nodes is hard and expensive — which is the whole point of NewSQL.',
    related: ['base', 'strong-consistency', 'newsql', 'oltp-olap'],
    resources: [
      {
        label: 'ACID (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/ACID',
        kind: 'docs',
      },
      DDIA,
    ],
  },
  {
    id: 'base',
    term: 'BASE',
    aliases: ['BASE'],
    short:
      'Basically Available, Soft state, Eventually consistent — the looser model many NoSQL stores favor for scale.',
    long: 'BASE is the philosophical opposite of ACID: prioritize availability and scale, accept that replicas converge eventually rather than instantly. It is the right call for likes, feeds, and view counts where brief staleness is harmless, and the wrong call for money.',
    related: ['acid', 'eventual-consistency', 'strong-consistency'],
    resources: [DDIA],
  },
  {
    id: 'strong-consistency',
    term: 'strong consistency',
    aliases: [
      'strong consistency',
      'strongly consistent',
      'linearizability',
      'linearizable',
    ],
    short:
      'Every read returns the most recent write — the system behaves as if there is a single up-to-date copy.',
    long: 'Strong consistency (linearizability is the strict form) means once a write completes, every subsequent read everywhere sees it. It makes reasoning easy but requires coordination (consensus / synchronous replication), which costs latency and limits availability under partitions. Reserve it for correctness-critical data.',
    related: ['eventual-consistency', 'consensus', 'cap', 'pacelc', 'quorum'],
    resources: [DDIA],
  },
  {
    id: 'eventual-consistency',
    term: 'eventual consistency',
    aliases: ['eventual consistency', 'eventually consistent'],
    short:
      'Replicas may briefly disagree but converge to the same value if writes stop — cheap, available, fast.',
    long: 'Eventual consistency allows different replicas to temporarily return different values, guaranteeing only that they converge once updates stop propagating. This buys availability and low latency at scale. The catch is "read-your-writes" surprises — a user not seeing their own change — which you handle by routing those reads to the primary.',
    related: ['strong-consistency', 'base', 'replication-lag', 'read-replica'],
    resources: [
      {
        label: 'Eventual consistency (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Eventual_consistency',
        kind: 'docs',
      },
    ],
  },
  {
    id: 'consensus',
    term: 'consensus',
    aliases: ['consensus', 'Raft', 'Paxos'],
    short:
      'How a group of nodes agrees on one value despite failures — the engine under strongly-consistent distributed DBs.',
    long: 'Consensus algorithms (Raft, Paxos) let a cluster agree on an ordered log of operations even when nodes crash or messages are lost, as long as a majority is alive. They are how NewSQL databases keep ACID across machines. The cost is round-trips to a quorum on every write — real latency you pay for strong consistency.',
    related: ['quorum', 'strong-consistency', 'newsql', 'replication'],
    resources: [
      {
        label: 'The Raft consensus algorithm',
        url: 'https://raft.github.io',
        kind: 'paper',
      },
      DDIA,
    ],
  },
  {
    id: 'quorum',
    term: 'quorum',
    aliases: ['quorum'],
    short:
      'Requiring a majority (or W+R > N) of replicas to agree, so reads and writes overlap on at least one node.',
    long: 'Quorum systems require writes to reach W replicas and reads to consult R replicas, with W+R > N so the sets overlap and a read always sees the latest write. Tuning W and R trades latency, availability, and consistency. It is the knob behind Dynamo-style stores and consensus alike.',
    related: ['consensus', 'replication', 'strong-consistency'],
    resources: [
      {
        label: 'Quorum (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Quorum_(distributed_computing)',
        kind: 'docs',
      },
    ],
  },
  {
    id: 'replication',
    term: 'replication',
    aliases: ['replication', 'replicate', 'replicas', 'replica'],
    short:
      'Keeping copies of data on multiple nodes for availability, durability, and read scaling.',
    long: 'Replication copies data across machines so the system survives a node loss and can serve reads from many places. It can be synchronous (wait for replicas — safer, slower) or asynchronous (faster, risks losing recent writes on failover). The synchrony choice is a core durability-vs-latency decision.',
    related: ['read-replica', 'replication-lag', 'quorum'],
    resources: [DDIA],
  },
  {
    id: 'replication-lag',
    term: 'replication lag',
    aliases: ['replication lag', 'replica lag'],
    short:
      'The delay before a write on the primary appears on a replica — why replicas are eventually consistent.',
    long: 'With asynchronous replication, a replica is always a little behind the primary. Read from it right after a write and you may see stale data. The fixes: route read-your-writes to the primary, use synchronous replicas for critical reads, or accept the staleness where it is harmless.',
    related: ['read-replica', 'eventual-consistency', 'replication'],
    resources: [DDIA],
  },
  {
    id: 'read-replica',
    term: 'read replica',
    aliases: ['read replica', 'read replicas'],
    short:
      'A copy of the primary DB that serves reads only — the standard first step to scale a read-heavy workload.',
    long: 'Read replicas fan read traffic out across copies while all writes still go to one primary. They are the cheapest, most boring way to scale reads — until writes (not reads) become the bottleneck, at which point you need sharding or NewSQL. Watch replication lag for read-your-writes.',
    related: ['replication', 'replication-lag', 'sharding'],
    resources: [DDIA],
  },
  {
    id: 'sharding',
    term: 'sharding',
    aliases: ['sharding', 'shard', 'partitioning', 'partition the data'],
    short:
      'Splitting one dataset across many nodes by a key so each holds a slice — how you scale writes.',
    long: "Sharding (horizontal partitioning) divides data across nodes by a partition key (e.g. tenant or user id) so no single machine holds it all — the way past a single primary's write ceiling. The costs are real: cross-shard queries and transactions get expensive, and choosing a bad key creates hot partitions or painful resharding.",
    related: ['partition-key', 'hot-partition', 'newsql', 'read-replica'],
    resources: [
      {
        label: 'Database sharding (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Shard_(database_architecture)',
        kind: 'docs',
      },
      DDIA,
    ],
  },
  {
    id: 'partition-key',
    term: 'partition key',
    aliases: ['partition key', 'partition keys'],
    short:
      'The field that decides which shard a row lives on — the most consequential design choice in a sharded store.',
    long: 'The partition key determines data placement and which queries stay single-shard (fast) vs go cross-shard (slow). In KV stores like DynamoDB you must design access patterns around it up front. Pick one with even distribution and that matches your dominant query, or you get hot partitions.',
    related: ['sharding', 'hot-partition'],
    resources: [DDIA],
  },
  {
    id: 'hot-partition',
    term: 'hot partition',
    aliases: ['hot partition', 'hot partitions', 'hot key'],
    short:
      'One shard receiving disproportionate traffic because of a skewed key — a common scaling failure.',
    long: 'If your partition key is skewed (a celebrity user, a single popular product), one shard gets hammered while others idle — defeating the point of sharding. Mitigations include adding a random suffix to the key, caching the hot item, or splitting it out.',
    related: ['partition-key', 'sharding', 'cache-aside'],
    resources: [],
  },
  {
    id: 'newsql',
    term: 'NewSQL',
    aliases: ['NewSQL', 'distributed SQL'],
    short:
      'Databases that distribute ACID transactions across nodes — SQL + horizontal scale (Spanner, CockroachDB).',
    long: 'NewSQL systems (Spanner, CockroachDB, Vitess) keep the relational model and ACID transactions while scaling writes horizontally via consensus replication and sharding. They solve the single-primary write ceiling without giving up SQL. The price: operational complexity, distributed-transaction latency, and cost.',
    related: ['acid', 'consensus', 'sharding', 'cap', 'pacelc'],
    resources: [
      {
        label: 'Spanner (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Spanner_(database)',
        kind: 'docs',
      },
      DDIA,
    ],
  },
  {
    id: 'oltp-olap',
    term: 'OLTP vs OLAP',
    aliases: ['OLTP', 'OLAP'],
    short:
      'OLTP = many small live transactions; OLAP = big analytical scans. Different stores, different shapes.',
    long: 'OLTP (online transaction processing) is your app database: lots of small reads/writes by key, low latency. OLAP (analytical processing) scans huge ranges for reports and aggregations, and wants columnar storage (data warehouse / ClickHouse). Mixing them on one box makes both worse — separate them as you grow.',
    related: ['acid', 'b-tree', 'lsm-tree'],
    resources: [DDIA],
  },
  {
    id: 'lsm-tree',
    term: 'LSM-tree',
    aliases: ['LSM-tree', 'LSM tree', 'LSM'],
    short:
      'Write-optimized storage (buffer in memory, flush sorted files, compact later) — Cassandra, RocksDB, Bigtable.',
    long: 'A Log-Structured Merge-tree batches writes in memory, flushes them as sorted immutable files, and merges (compacts) them in the background. This makes writes very fast (sequential) at the cost of read/compaction overhead. It is why write-heavy stores like Cassandra and Bigtable use it.',
    related: ['b-tree', 'oltp-olap'],
    resources: [
      {
        label: 'LSM-tree (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Log-structured_merge-tree',
        kind: 'docs',
      },
      DDIA,
    ],
  },
  {
    id: 'b-tree',
    term: 'B-tree',
    aliases: ['B-tree', 'B tree'],
    short:
      'The classic balanced on-disk index behind most relational DBs — great for reads and range scans.',
    long: 'B-trees keep data sorted in fixed-size pages and update in place, giving predictable read performance and efficient range queries. They are the default index in Postgres/MySQL. Compared to LSM-trees they favor reads over write throughput — the inverse tradeoff.',
    related: ['lsm-tree', 'oltp-olap'],
    resources: [
      {
        label: 'B-tree (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/B-tree',
        kind: 'docs',
      },
      DDIA,
    ],
  },
  {
    id: 'cache-aside',
    term: 'cache-aside',
    aliases: ['cache-aside', 'cache aside', 'lazy loading'],
    short:
      'App checks the cache; on a miss it reads the DB and populates the cache. The resilient default.',
    long: 'In cache-aside (lazy loading) the application owns the cache: read it first, and on a miss fetch from the DB and store the result. A cache outage degrades to DB reads rather than failing. The downsides are cold-miss latency and staleness until the TTL expires or you invalidate on write.',
    related: ['write-through', 'write-back', 'cache-stampede'],
    resources: [],
  },
  {
    id: 'write-through',
    term: 'write-through',
    aliases: ['write-through', 'write through'],
    short:
      'Write to cache and DB together so the cache never serves data older than the last write.',
    long: 'Write-through updates the cache synchronously on every write, keeping it in lock-step with the database. It avoids stale reads (useful under a consistency requirement) at the cost of higher write latency and caching data that may never be read.',
    related: ['cache-aside', 'write-back', 'strong-consistency'],
    resources: [],
  },
  {
    id: 'write-back',
    term: 'write-back',
    aliases: ['write-back', 'write back', 'write-behind'],
    short:
      'Write to the cache and flush to the DB asynchronously — fast, but risks losing un-flushed writes.',
    long: 'Write-back (write-behind) acknowledges the write as soon as it hits the cache and persists to the DB later in batches. It maximizes write throughput but opens a data-loss window if the cache dies before flushing — only acceptable when you can tolerate that.',
    related: ['cache-aside', 'write-through'],
    resources: [],
  },
  {
    id: 'cache-stampede',
    term: 'cache stampede',
    aliases: ['cache stampede', 'cache-stampede', 'thundering herd'],
    short:
      'When a hot key expires and many requests hit the DB at once to recompute it. Mitigate with locks + TTL jitter.',
    long: 'A stampede (thundering herd) happens when a popular cached value expires and a flood of concurrent requests all miss and hammer the database to rebuild it. Defenses: a single-flight lock so only one request recomputes, randomized TTL jitter so keys do not expire together, and serving stale-while-revalidate.',
    related: ['cache-aside', 'hot-partition'],
    resources: [
      {
        label: 'Cache stampede (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Cache_stampede',
        kind: 'docs',
      },
    ],
  },
  {
    id: 'cdn',
    term: 'CDN',
    aliases: ['CDN', 'edge cache', 'content delivery network'],
    short:
      'A network of edge caches near users that serves static/cacheable content fast and offloads your origin.',
    long: 'A Content Delivery Network caches content at points of presence close to users, cutting latency and origin bandwidth for static assets, media, and cacheable GETs. The hard part is invalidation — prefer immutable, content-hashed URLs (change the URL to bust) over purge calls, and never cache private responses.',
    related: ['cache-aside'],
    resources: [
      {
        label: 'CDN (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Content_delivery_network',
        kind: 'docs',
      },
    ],
  },
  {
    id: 'idempotency',
    term: 'idempotency',
    aliases: ['idempotency', 'idempotent'],
    short:
      'An operation you can safely repeat with the same result — essential for at-least-once delivery and retries.',
    long: 'An idempotent operation produces the same outcome whether applied once or many times (e.g. "set balance to 100" vs "add 100"). Because queues deliver at-least-once and clients retry, consumers must be idempotent — usually via a dedupe key — or duplicates corrupt your data.',
    related: ['at-least-once'],
    resources: [
      {
        label: 'Idempotence (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Idempotence',
        kind: 'docs',
      },
    ],
  },
  {
    id: 'at-least-once',
    term: 'at-least-once delivery',
    aliases: ['at-least-once', 'at least once'],
    short:
      'The message will be delivered, possibly more than once — so consumers must be idempotent.',
    long: 'Most queues (SQS standard, Kafka by default) guarantee at-least-once delivery: a message is never lost but may be delivered twice (e.g. after a consumer crash before ack). The alternatives — at-most-once (can lose) and exactly-once (expensive, often illusory) — are why idempotent consumers are the practical norm.',
    related: ['idempotency'],
    resources: [DDIA],
  },
  {
    id: 'backpressure',
    term: 'backpressure',
    aliases: [
      'backpressure',
      'back-pressure',
      'load-leveling',
      'load leveling',
    ],
    short:
      'Letting a slow consumer signal producers to slow down — a queue absorbs bursts so downstream is not overwhelmed.',
    long: 'Backpressure is how a system protects a slow stage from being flooded. A queue in front of workers does this naturally: spikes fill the buffer and workers drain it at a steady rate (load-leveling), instead of a burst cascading into failures. Without it, synchronous calls let a slow dependency take down the caller.',
    related: ['stateless'],
    resources: [],
  },
  {
    id: 'fan-out',
    term: 'fan-out',
    aliases: ['fan-out', 'fan out'],
    short:
      'Delivering one event to many consumers/feeds. "On write" precomputes; "on read" computes at query time.',
    long: "Fan-out is the one-to-many delivery problem (a tweet to all followers). Fan-out-on-write precomputes each follower's timeline (fast reads, expensive for huge accounts); fan-out-on-read assembles at query time (cheap writes, slower reads). Big systems blend both — the classic feed-design tradeoff.",
    related: ['cache-aside'],
    resources: [DDIA],
  },
  {
    id: 'ann',
    term: 'approximate nearest neighbor',
    aliases: ['approximate nearest neighbor', 'ANN', 'HNSW', 'IVFFlat'],
    short:
      'Indexes (HNSW, IVF) that find "close enough" vectors fast — the engine behind vector / semantic search.',
    long: 'Exact nearest-neighbor search over millions of high-dimensional embeddings is too slow, so vector stores use approximate indexes (HNSW, IVFFlat) that trade a little recall for huge speed. Tuning the recall-vs-latency dial, and keeping embeddings in sync with the source data, are the recurring challenges.',
    related: [],
    resources: [],
  },
  {
    id: 'qps',
    term: 'QPS & back-of-envelope',
    aliases: ['QPS', 'back-of-envelope', 'back of the envelope'],
    short:
      'Queries per second and rough capacity math — DAU × requests ÷ 86,400, times a peak factor.',
    long: 'Back-of-envelope estimation turns vague scale into numbers: average QPS = (daily active users × requests per user) ÷ 86,400 seconds, and peak QPS multiplies by a diurnal/burst factor. From QPS and payload size you derive storage growth and bandwidth. Being able to do this on a napkin is core to design interviews.',
    related: ['stateless', 'read-replica'],
    resources: [DDIA],
  },
  {
    id: 'stateless',
    term: 'stateless service',
    aliases: ['stateless', 'stateless app', 'stateless service'],
    short:
      'A service that keeps no per-request state on the instance, so you can add/remove copies freely behind a LB.',
    long: 'A stateless service stores session/state in a shared DB or cache rather than on the instance, so any instance can handle any request and you can scale horizontally (or autoscale) by just adding copies. Designing stateless from day one is what lets a vertically-scaled MVP later scale out without a rewrite.',
    related: ['qps', 'backpressure'],
    resources: [],
  },
];

export const CONCEPT_BY_ID: Record<string, Concept> = Object.fromEntries(
  CONCEPTS.map((c) => [c.id, c]),
);

// Which concepts back each capability — drives the per-recommendation
// "go deeper" panel. A pick's capabilities union into a concept set.
export const CAPABILITY_CONCEPTS: Partial<Record<CapabilityTag, string[]>> = {
  'relational-managed': ['acid', 'b-tree', 'read-replica', 'oltp-olap'],
  'newsql-global': ['newsql', 'consensus', 'sharding', 'cap', 'pacelc'],
  'document-db': ['base', 'eventual-consistency', 'sharding'],
  'keyvalue-db': ['partition-key', 'hot-partition', 'eventual-consistency'],
  'wide-column': ['lsm-tree', 'partition-key', 'sharding'],
  'timeseries-db': ['lsm-tree', 'oltp-olap'],
  'vector-db': ['ann'],
  'inmemory-cache': ['cache-aside', 'write-through', 'cache-stampede'],
  cdn: ['cdn', 'cache-aside'],
  queue: ['at-least-once', 'idempotency', 'backpressure'],
  streaming: ['at-least-once', 'fan-out', 'backpressure'],
  pubsub: ['fan-out', 'at-least-once'],
  'container-orchestration': ['stateless', 'qps'],
  serverless: ['stateless'],
};
