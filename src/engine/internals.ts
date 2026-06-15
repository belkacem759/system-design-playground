import type {
  Architecture,
  ComponentKey,
  InternalStage,
  InternalView,
  Scenario,
} from '../types';
import { COMPONENT_META } from './index';
import { deriveSignals, type Signals } from './helpers';

// ============================================================
//  COMPONENT INTERNALS — "look inside the box."
//  Pure: (scenario, architecture) -> the sub-pieces running inside
//  each component. Which pieces appear is scenario-driven, so the
//  zoomed-in view teaches *why this component contains what it does*.
//
//  Cloud product names are conservative; anything whose naming churns
//  is flagged `// verify:` rather than guessed.
// ============================================================

type Builder = (s: Scenario, sig: Signals, pick: string) => InternalStage[];

// ---- API / Proxy layer -------------------------------------------------
const apiLayer: Builder = (_s, sig) => {
  const stages: InternalStage[] = [
    {
      id: 'tls',
      label: 'TLS termination',
      role: 'Decrypts inbound HTTPS so the rest of the path works in plaintext.',
      detail:
        'The edge of the API tier terminates TLS, validates certificates, and forwards the request internally. Centralizing it here means backend services do not each manage certs.',
      providers: {
        agnostic: 'Envoy / NGINX',
        aws: 'ALB + ACM', // verify: ACM = AWS Certificate Manager
        gcp: 'Cloud Load Balancing + managed certs',
        azure: 'Application Gateway',
      },
    },
    {
      id: 'authn',
      label: 'Authentication',
      role: 'Establishes who is calling — validates a token or session.',
      detail:
        'Verifies a JWT signature, an OAuth2 access token, or an API key before any business logic runs. Failing fast here keeps unauthenticated load off the app tier.',
      providers: {
        agnostic: 'OAuth2 / OIDC (Keycloak)',
        aws: 'Amazon Cognito',
        gcp: 'Identity Platform', // verify: GCP Identity Platform
        azure: 'Microsoft Entra ID', // verify: formerly Azure AD
      },
    },
    {
      id: 'authz',
      label: 'Authorization (RBAC)',
      role: 'Decides what the authenticated caller is allowed to do.',
      detail:
        'Role- or attribute-based access control maps the identity to permitted operations and scopes. Enforced at the gateway for coarse rules, and again in services for row/record-level rules.',
      providers: {
        agnostic: 'OPA / Casbin',
        aws: 'IAM + API Gateway authorizers',
        gcp: 'Cloud IAM',
        azure: 'Entra ID roles',
      },
    },
  ];

  // Rate limiting earns its place when traffic is spiky or large enough
  // that a single abusive/looping client can hurt the backend.
  if (sig.spiky || sig.large) {
    stages.push({
      id: 'ratelimit',
      label: 'Rate limiting / throttling',
      role: 'Caps requests per client so one caller cannot exhaust capacity.',
      detail:
        'Token-bucket or sliding-window counters (usually in a shared cache like Redis) reject or queue calls over a quota. Protects against runaway clients, scrapers, and retry storms.',
      conceptId: 'backpressure',
      when: sig.spiky
        ? 'traffic is spiky — bursts must be smoothed at the door'
        : 'large scale — quota enforcement protects shared backends',
      providers: {
        agnostic: 'Redis token bucket / Envoy',
        aws: 'API Gateway usage plans',
        gcp: 'Apigee quotas', // verify: Apigee for full API management
        azure: 'API Management policies',
      },
    });
  }

  stages.push({
    id: 'routing',
    label: 'Request routing',
    role: 'Maps the path/host to the right upstream service.',
    detail:
      'Path- and header-based routing, version pinning, and request/response transformation. This is the seam where a monolith is gradually split into services.',
    providers: {
      agnostic: 'Envoy / Kong',
      aws: 'Amazon API Gateway / ALB rules',
      gcp: 'API Gateway / URL maps',
      azure: 'API Management',
    },
  });

  // A read-heavy API benefits from caching GET responses at the gateway.
  if (sig.readHeavy) {
    stages.push({
      id: 'respcache',
      label: 'Response caching',
      role: 'Serves repeat GETs from the edge without touching the app.',
      detail:
        'Cacheable responses are keyed and stored at the gateway with a short TTL, cutting load on the app and database for hot, read-mostly endpoints.',
      conceptId: 'cache-aside',
      when: 'read-heavy — many identical GETs are cheap to cache',
      providers: {
        agnostic: 'Varnish / NGINX cache',
        aws: 'API Gateway caching',
        gcp: 'Cloud CDN for APIs',
        azure: 'API Management response cache',
      },
    });
  }

  return stages;
};

// ---- CDN / Edge --------------------------------------------------------
const cdn: Builder = (s, sig) => {
  const stages: InternalStage[] = [
    {
      id: 'pop',
      label: 'Edge PoP cache',
      role: 'Caches content at points of presence physically near users.',
      detail:
        'Hundreds of edge locations hold cacheable responses so a user in Tokyo is served from Tokyo, not your origin. This is the latency win and the origin-offload win at once.',
      conceptId: 'cdn',
      providers: {
        agnostic: 'Varnish at the edge',
        aws: 'Amazon CloudFront',
        gcp: 'Cloud CDN',
        azure: 'Azure Front Door / CDN',
      },
    },
    {
      id: 'cachekey',
      label: 'Cache key & TTL',
      role: 'Decides what is cacheable and for how long.',
      detail:
        'Cache keys (URL + selected headers/query) and TTLs control freshness. Immutable, content-hashed asset URLs are cached forever and "busted" by changing the URL — far safer than purge calls.',
      conceptId: 'cdn',
      providers: {
        agnostic: 'Cache-Control headers',
        aws: 'CloudFront cache policies',
        gcp: 'Cloud CDN cache modes',
        azure: 'Front Door rules engine',
      },
    },
  ];

  // Static media / blobs get edge optimization; documents and blobs benefit most.
  if (s.dataShape === 'blob' || s.dataShape === 'document') {
    stages.push({
      id: 'optimize',
      label: 'Asset optimization',
      role: 'Compresses and reshapes media at the edge.',
      detail:
        'Brotli/gzip compression, image resizing/format negotiation (WebP/AVIF), and range requests for video. Done at the edge so the origin stores one canonical copy.',
      when: `data is ${s.dataShape} — media dominates the bytes served`,
      providers: {
        agnostic: 'imgproxy / Thumbor',
        aws: 'CloudFront + Lambda@Edge',
        gcp: 'Media CDN', // verify: GCP Media CDN for streaming
        azure: 'Front Door rules / CDN',
      },
    });
  }

  // At large scale / spiky traffic, edge security and an origin shield pay off.
  if (sig.large || sig.spiky) {
    stages.push({
      id: 'waf',
      label: 'WAF & DDoS shield',
      role: 'Blocks malicious traffic before it reaches origin.',
      detail:
        'A web application firewall filters common attacks (injection, bots) and absorbs volumetric DDoS at the edge, where there is capacity to soak it.',
      when: sig.spiky
        ? 'spiky traffic — bursts are hard to distinguish from attacks without edge filtering'
        : 'large scale — a bigger target needs edge protection',
      providers: {
        agnostic: 'ModSecurity',
        aws: 'AWS WAF + Shield',
        gcp: 'Cloud Armor',
        azure: 'Front Door WAF',
      },
    });
    stages.push({
      id: 'shield',
      label: 'Origin shield',
      role: 'A mid-tier cache that collapses misses before they hit origin.',
      detail:
        'A designated regional cache layer in front of the origin deduplicates cache misses, so a cold popular object triggers one origin fetch instead of one per edge PoP — a stampede defense for the origin.',
      conceptId: 'cache-stampede',
      when: 'high scale — many edges missing the same object would stampede the origin',
      providers: {
        agnostic: 'Tiered Varnish',
        aws: 'CloudFront Origin Shield',
        gcp: 'Cloud CDN cache tiering',
        azure: 'Front Door origin groups',
      },
    });
  }

  return stages;
};

// ---- Load balancing ----------------------------------------------------
const loadBalancing: Builder = (_s, sig, pick) => {
  const l7 = /l7|application|http/i.test(pick);
  const stages: InternalStage[] = [
    {
      id: 'health',
      label: 'Health checks',
      role: 'Continuously probes targets and removes unhealthy ones.',
      detail:
        'Active probes (HTTP/TCP) and passive failure tracking decide which instances receive traffic. This is what makes rolling deploys and instance failures invisible to users.',
      providers: {
        agnostic: 'HAProxy checks',
        aws: 'ELB target group health',
        gcp: 'Backend service health checks',
        azure: 'Load Balancer health probes',
      },
    },
    {
      id: 'algorithm',
      label: 'Balancing algorithm',
      role: 'Chooses which healthy target gets the next request.',
      detail:
        'Round-robin is the default; least-connections or least-latency help when requests are uneven. Consistent hashing pins a key to a target (useful for cache locality).',
      providers: {
        agnostic: 'round-robin / least-conn',
        aws: 'ALB/NLB algorithms',
        gcp: 'Cloud LB locality policies',
        azure: 'Load Balancer rules',
      },
    },
  ];

  if (l7) {
    stages.push({
      id: 'l7routing',
      label: 'L7 content routing',
      role: 'Routes on URL path, host, and headers (not just IP/port).',
      detail:
        'An application (layer-7) load balancer reads the HTTP request, enabling path-based routing, host-based virtual services, sticky sessions, and TLS termination in one tier.',
      when: 'the pick is an L7 / application load balancer',
      providers: {
        agnostic: 'Envoy / NGINX',
        aws: 'Application Load Balancer',
        gcp: 'Global external HTTP(S) LB',
        azure: 'Application Gateway',
      },
    });
  } else {
    stages.push({
      id: 'l4routing',
      label: 'L4 connection routing',
      role: 'Forwards raw TCP/UDP flows at very high throughput.',
      detail:
        'A layer-4 load balancer routes by IP/port without parsing payloads — lower latency and higher throughput than L7, used when you do not need content-aware routing.',
      providers: {
        agnostic: 'LVS / IPVS',
        aws: 'Network Load Balancer',
        gcp: 'External TCP/UDP LB',
        azure: 'Azure Load Balancer',
      },
    });
  }

  // Multi-region/global routing once scale is large.
  if (sig.large) {
    stages.push({
      id: 'geo',
      label: 'Global / geo routing',
      role: 'Sends each user to the nearest healthy region.',
      detail:
        'DNS- or anycast-based global routing directs users to the closest region and fails over across regions on outage. The layer that turns a single-region app into a global one.',
      when: 'large scale — users are spread across regions',
      providers: {
        agnostic: 'GeoDNS / anycast',
        aws: 'Route 53 / Global Accelerator',
        gcp: 'Global LB anycast',
        azure: 'Traffic Manager / Front Door',
      },
    });
  }

  return stages;
};

// ---- Scaling (app tier) ------------------------------------------------
const scaling: Builder = (_s, sig, pick) => {
  const serverless = /serverless|lambda|function/i.test(pick);
  const stages: InternalStage[] = [
    {
      id: 'stateless',
      label: 'Stateless instances',
      role: 'Interchangeable app copies that hold no per-user state.',
      detail:
        'Session and state live in a shared cache/DB, so any instance can serve any request. This is the precondition for adding or removing copies freely.',
      conceptId: 'stateless',
      providers: {
        agnostic: serverless ? 'FaaS handlers' : 'Containers (Docker)',
        aws: serverless ? 'AWS Lambda' : 'ECS / EKS',
        gcp: serverless ? 'Cloud Functions' : 'GKE / Cloud Run',
        azure: serverless ? 'Azure Functions' : 'AKS / Container Apps',
      },
    },
  ];

  if (!serverless) {
    stages.push({
      id: 'orchestrator',
      label: 'Orchestrator / scheduler',
      role: 'Places containers on nodes and restarts them on failure.',
      detail:
        'Kubernetes (or a managed equivalent) schedules pods, handles rollouts, and reconciles desired vs actual state. The control plane behind container-based scaling.',
      conceptId: 'stateless',
      providers: {
        agnostic: 'Kubernetes',
        aws: 'EKS / ECS',
        gcp: 'GKE',
        azure: 'AKS',
      },
    });
  }

  // Autoscaler is most interesting (and most needed) under spiky load.
  stages.push({
    id: 'autoscaler',
    label: 'Autoscaler',
    role: 'Adds/removes instances to track demand.',
    detail: sig.spiky
      ? 'Target-tracking on CPU/QPS plus headroom for fast spikes. Spiky traffic is exactly where autoscaling earns its keep — but watch cold-start lag versus burst speed.'
      : 'Target-tracking on a utilization metric keeps capacity matched to steady demand, trimming idle cost without manual tuning.',
    conceptId: 'qps',
    when: sig.spiky ? 'spiky traffic — capacity must follow bursts' : undefined,
    providers: {
      agnostic: 'HPA / KEDA',
      aws: 'Auto Scaling / Lambda concurrency',
      gcp: 'Managed instance groups / Cloud Run',
      azure: 'VMSS autoscale / Functions',
    },
  });

  stages.push({
    id: 'discovery',
    label: 'Service discovery & config',
    role: 'Lets instances find each other and read config/secrets.',
    detail:
      'A registry (DNS-based or a dedicated store) resolves service names to healthy endpoints, and a config/secrets store injects environment-specific values without redeploys.',
    providers: {
      agnostic: 'Consul / etcd',
      aws: 'Cloud Map + Secrets Manager',
      gcp: 'Service Directory + Secret Manager',
      azure: 'App Configuration + Key Vault',
    },
  });

  return stages;
};

// ---- Database ----------------------------------------------------------
const database: Builder = (_s, sig, pick) => {
  const isObjectStore = /object storage|blob/i.test(pick);
  const isNewSQL = /newsql|spanner|cockroach|distributed sql/i.test(pick);

  if (isObjectStore) {
    return [
      {
        id: 'bucket',
        label: 'Object bucket',
        role: 'Stores opaque blobs addressed by key, at near-infinite scale.',
        detail:
          'Objects are written/read whole by key with HTTP. Eleven-nines durability comes from automatic multi-AZ replication; there are no joins or transactions — metadata lives elsewhere.',
        conceptId: 'replication',
        providers: {
          agnostic: 'MinIO / S3 API',
          aws: 'Amazon S3',
          gcp: 'Cloud Storage',
          azure: 'Blob Storage',
        },
      },
      {
        id: 'metadata',
        label: 'Metadata index',
        role: 'A separate DB tracks what each object is and where.',
        detail:
          'Because object stores cannot query by attribute, a relational/KV table holds the object keys, owners, sizes, and tags — the thing you actually search and join against.',
        conceptId: 'partition-key',
        providers: {
          agnostic: 'Postgres / DynamoDB',
          aws: 'DynamoDB / RDS',
          gcp: 'Firestore / Cloud SQL',
          azure: 'Cosmos DB / SQL DB',
        },
      },
      {
        id: 'lifecycle',
        label: 'Lifecycle & tiering',
        role: 'Ages cold objects into cheaper storage automatically.',
        detail:
          'Policies move infrequently-accessed objects to colder, cheaper tiers (and eventually archive/delete), which is most of the cost story for large blob stores.',
        providers: {
          agnostic: 'lifecycle rules',
          aws: 'S3 lifecycle / Glacier',
          gcp: 'Storage classes / Autoclass',
          azure: 'Blob tiers / lifecycle mgmt',
        },
      },
    ];
  }

  const stages: InternalStage[] = [
    {
      id: 'primary',
      label: 'Primary / write node',
      role: 'Accepts writes and is the source of truth.',
      detail: isNewSQL
        ? 'Writes are coordinated across a consensus group so the cluster agrees on an ordered log — no single primary bottleneck, but every write pays a quorum round-trip.'
        : 'All writes funnel through one primary node, which orders them and persists to a write-ahead log. This single node is the eventual write ceiling.',
      conceptId: isNewSQL ? 'consensus' : 'b-tree',
      providers: {
        agnostic: isNewSQL ? 'CockroachDB' : 'PostgreSQL',
        aws: isNewSQL ? 'Aurora / Spanner-like' : 'Amazon RDS', // verify: Aurora is not strictly NewSQL
        gcp: isNewSQL ? 'Cloud Spanner' : 'Cloud SQL',
        azure: isNewSQL ? 'Cosmos DB' : 'Azure SQL',
      },
    },
  ];

  if (sig.readHeavy && !isNewSQL) {
    stages.push({
      id: 'replicas',
      label: 'Read replicas',
      role: 'Serve read traffic from copies of the primary.',
      detail:
        'Asynchronous replicas fan reads out across copies while writes still go to the primary — the cheapest way to scale a read-heavy load. Mind replication lag for read-your-writes.',
      conceptId: 'read-replica',
      when: 'read-heavy — reads scale out before writes become the bottleneck',
      providers: {
        agnostic: 'streaming replicas',
        aws: 'RDS read replicas',
        gcp: 'Cloud SQL read replicas',
        azure: 'SQL read scale-out',
      },
    });
  }

  if (sig.massive || (sig.writeHeavy && sig.large)) {
    stages.push({
      id: 'shards',
      label: 'Sharding / partitioning',
      role: 'Splits data across nodes by key so writes scale out.',
      detail:
        'Past one primary’s write ceiling, data is partitioned by a key so each node owns a slice. The cost: cross-shard queries/transactions get expensive and a skewed key creates hot partitions.',
      conceptId: 'sharding',
      when: sig.massive
        ? 'massive scale — a single primary cannot hold the write volume'
        : 'write-heavy at scale — writes must spread across nodes',
      providers: {
        agnostic: 'Vitess / Citus',
        aws: 'DynamoDB partitions / Aurora Limitless', // verify: Aurora Limitless naming
        gcp: 'Spanner / Bigtable',
        azure: 'Cosmos DB partitions',
      },
    });
  }

  if (sig.strongConsistency) {
    stages.push({
      id: 'consensus',
      label: 'Replication & consensus',
      role: 'Keeps replicas in agreement so reads are correct.',
      detail:
        'Synchronous replication or a consensus protocol (Raft/Paxos) ensures a committed write is visible everywhere — the machinery that makes strong consistency real, and the latency you pay for it.',
      conceptId: 'consensus',
      when: 'strong consistency required — replicas must agree before acking',
      providers: {
        agnostic: 'Raft (etcd-style)',
        aws: 'Aurora quorum writes',
        gcp: 'Spanner TrueTime', // verify: TrueTime
        azure: 'Cosmos strong mode',
      },
    });
  }

  if (sig.highDurability) {
    stages.push({
      id: 'backup',
      label: 'Backups & PITR',
      role: 'Snapshots + log archiving for point-in-time recovery.',
      detail:
        'Continuous WAL archiving plus periodic snapshots let you restore to any second before an incident. The difference between "a bad deploy" and "a company-ending data loss."',
      conceptId: 'replication',
      when: 'high durability — data loss is unacceptable',
      providers: {
        agnostic: 'pgBackRest / WAL archiving',
        aws: 'RDS automated backups / PITR',
        gcp: 'Cloud SQL PITR',
        azure: 'SQL automated backups',
      },
    });
  }

  stages.push({
    id: 'pool',
    label: 'Connection pool',
    role: 'Multiplexes many app connections onto few DB sessions.',
    detail:
      'Databases handle a limited number of connections; a pooler in front (or in the driver) reuses sessions so a fleet of stateless app instances does not exhaust them.',
    providers: {
      agnostic: 'PgBouncer',
      aws: 'RDS Proxy',
      gcp: 'Cloud SQL connector / PgBouncer',
      azure: 'connection pooling',
    },
  });

  return stages;
};

// ---- Cache -------------------------------------------------------------
const cache: Builder = (_s, sig) => {
  const stages: InternalStage[] = [
    {
      id: 'store',
      label: 'In-memory store',
      role: 'Holds hot data in RAM for sub-millisecond reads.',
      detail:
        'A key-value store keeps frequently-read values in memory, off the database hot path. Single-digit-millisecond (often microsecond) reads are the whole point.',
      providers: {
        agnostic: 'Redis / Memcached',
        aws: 'ElastiCache',
        gcp: 'Memorystore',
        azure: 'Azure Cache for Redis',
      },
    },
    {
      id: 'pattern',
      label: 'Read/write pattern',
      role: 'How the cache stays in sync with the database.',
      detail: sig.strongConsistency
        ? 'Write-through keeps the cache in lock-step with the DB (no stale reads) at the cost of write latency — the right call when consistency matters.'
        : 'Cache-aside is the resilient default: read cache first, on a miss read the DB and populate. A cache outage degrades to DB reads instead of failing.',
      conceptId: sig.strongConsistency ? 'write-through' : 'cache-aside',
      providers: {
        agnostic: sig.strongConsistency ? 'write-through' : 'cache-aside',
      },
    },
    {
      id: 'eviction',
      label: 'Eviction & TTL',
      role: 'Decides what to drop when memory fills, and when entries expire.',
      detail:
        'An eviction policy (LRU/LFU) reclaims memory under pressure, and per-key TTLs bound staleness. Randomized TTL jitter spreads expiries so keys do not all miss at once.',
      conceptId: 'cache-stampede',
      providers: {
        agnostic: 'LRU/LFU + TTL',
      },
    },
  ];

  if (sig.large || sig.massive) {
    stages.push({
      id: 'cluster',
      label: 'Cluster & replication',
      role: 'Shards keys across nodes and replicates for failover.',
      detail:
        'Cluster mode partitions the keyspace across nodes (scaling memory and throughput) and keeps replicas for HA. Hot keys may still concentrate on one shard — handle them explicitly.',
      conceptId: 'hot-partition',
      when: sig.massive
        ? 'massive scale — the working set exceeds one node’s RAM'
        : 'large scale — one cache node is no longer enough',
      providers: {
        agnostic: 'Redis Cluster',
        aws: 'ElastiCache cluster mode',
        gcp: 'Memorystore Cluster',
        azure: 'Redis clustering',
      },
    });
  }

  return stages;
};

// ---- Messaging ---------------------------------------------------------
const messaging: Builder = (_s, sig, pick) => {
  const streaming = /stream|kafka|kinesis|log/i.test(pick);
  const stages: InternalStage[] = [
    {
      id: 'producer',
      label: 'Producers',
      role: 'Services that publish events/messages.',
      detail:
        'Producers write messages without knowing who consumes them — the decoupling that lets you add consumers later and absorb traffic spikes asynchronously.',
      conceptId: 'backpressure',
      providers: {
        agnostic: 'client SDKs',
      },
    },
    {
      id: 'broker',
      label: streaming ? 'Log / partitions' : 'Queue / topic',
      role: streaming
        ? 'An append-only log split into partitions for parallelism.'
        : 'A durable buffer holding messages until a consumer acks them.',
      detail: streaming
        ? 'A partitioned, append-only commit log retains events for a window so multiple consumer groups can read independently and replay. Partitions are the unit of parallelism and ordering.'
        : 'Messages persist in the queue until processed and acknowledged, so a consumer crash never loses work. The queue also levels bursts so workers drain at a steady rate.',
      conceptId: streaming ? 'fan-out' : 'at-least-once',
      providers: {
        agnostic: streaming ? 'Apache Kafka' : 'RabbitMQ',
        aws: streaming ? 'Amazon Kinesis / MSK' : 'Amazon SQS',
        gcp: streaming ? 'Pub/Sub' : 'Pub/Sub / Cloud Tasks',
        azure: streaming ? 'Event Hubs' : 'Service Bus',
      },
    },
    {
      id: 'consumer',
      label: streaming ? 'Consumer groups' : 'Consumers / workers',
      role: 'Process messages, scaling out across instances.',
      detail:
        'Consumers pull and process messages; adding consumers (up to the partition count, for streams) scales throughput. Because delivery is at-least-once, handlers must be idempotent.',
      conceptId: 'idempotency',
      providers: {
        agnostic: 'worker pool',
      },
    },
  ];

  stages.push({
    id: 'dlq',
    label: 'Dead-letter queue',
    role: 'Catches messages that repeatedly fail to process.',
    detail:
      'After N failed attempts a message is moved to a DLQ instead of blocking the queue or looping forever. You inspect, fix, and replay — the safety valve of any messaging system.',
    providers: {
      agnostic: 'DLQ binding',
      aws: 'SQS redrive policy',
      gcp: 'Pub/Sub dead-letter topic',
      azure: 'Service Bus DLQ',
    },
  });

  if (sig.strongConsistency) {
    stages.push({
      id: 'ordering',
      label: 'Ordering & dedupe',
      role: 'Preserves per-key order and removes duplicates.',
      detail:
        'FIFO topics with a message-group key preserve ordering within a key, and a dedupe id collapses retries — needed when downstream effects are order-sensitive (e.g. account balances).',
      conceptId: 'idempotency',
      when: 'strong consistency — event order and exactly-once effects matter',
      providers: {
        agnostic: 'keyed partitions',
        aws: 'SQS FIFO',
        gcp: 'Pub/Sub ordering keys',
        azure: 'Service Bus sessions',
      },
    });
  }

  return stages;
};

// ---- Search ------------------------------------------------------------
const search: Builder = (s, sig, pick) => {
  const vector = s.dataShape === 'vector' || /vector|semantic|ann/i.test(pick);
  const stages: InternalStage[] = [
    {
      id: 'ingest',
      label: 'Ingestion pipeline',
      role: 'Pulls source data and prepares it for indexing.',
      detail: vector
        ? 'Documents are chunked and run through an embedding model to produce vectors, then upserted into the index. Keeping embeddings in sync with the source is the recurring challenge.'
        : 'Source rows are transformed, denormalized, and pushed into the index — usually via change-data-capture so the index trails the database by seconds.',
      providers: {
        agnostic: 'Logstash / CDC',
        aws: 'OpenSearch Ingestion / DMS',
        gcp: 'Dataflow → index',
        azure: 'Cognitive Search indexers', // verify: now "Azure AI Search"
      },
    },
    {
      id: 'index',
      label: vector ? 'Vector (ANN) index' : 'Inverted index',
      role: vector
        ? 'Stores embeddings in an approximate-nearest-neighbor structure.'
        : 'Maps each term to the documents that contain it.',
      detail: vector
        ? 'An ANN index (HNSW/IVF) finds "close enough" vectors in milliseconds, trading a little recall for huge speed over millions of embeddings. The core of semantic / similarity search.'
        : 'The inverted index maps tokens → posting lists of document ids, making full-text lookup a set intersection rather than a table scan. Analyzers decide how text becomes tokens.',
      conceptId: vector ? 'ann' : undefined,
      providers: {
        agnostic: vector ? 'FAISS / HNSWlib' : 'Apache Lucene',
        aws: vector ? 'OpenSearch k-NN' : 'OpenSearch',
        gcp: vector ? 'Vertex Vector Search' : 'Vertex Search', // verify: product names
        azure: vector ? 'AI Search vectors' : 'Azure AI Search',
      },
    },
    {
      id: 'query',
      label: 'Query & ranking',
      role: 'Parses the query and orders results by relevance.',
      detail: vector
        ? 'A query is embedded and matched by vector similarity, often combined with keyword filters (hybrid search) and re-ranked. Tuning the recall-vs-latency dial is the main knob.'
        : 'A parsed query hits the inverted index; results are scored (BM25) by term frequency and rarity, then optionally re-ranked. Relevance tuning is most of the ongoing work.',
      providers: {
        agnostic: vector ? 'cosine + filters' : 'BM25',
      },
    },
  ];

  if (sig.large || sig.massive) {
    stages.push({
      id: 'shards',
      label: 'Shards & replicas',
      role: 'Splits the index for size and copies it for QPS/HA.',
      detail:
        'The index is sharded so it exceeds one node and replicated so query throughput scales and a node loss is survivable. Query latency is bounded by the slowest shard.',
      conceptId: 'sharding',
      when: sig.massive
        ? 'massive scale — the index is far larger than one node'
        : 'large scale — query volume needs replicas',
      providers: {
        agnostic: 'Elasticsearch shards',
        aws: 'OpenSearch shards/replicas',
        gcp: 'managed sharding',
        azure: 'AI Search partitions/replicas',
      },
    });
  }

  return stages;
};

const BUILDERS: Record<ComponentKey, Builder> = {
  apiLayer,
  cdn,
  loadBalancing,
  scaling,
  database,
  cache,
  messaging,
  search,
};

const SUMMARY: Record<ComponentKey, string> = {
  apiLayer:
    'The front door: every request passes through here for TLS, identity, authorization, and routing before it reaches a service.',
  cdn: 'The edge tier: caches and protects content close to users so most requests never reach your origin.',
  loadBalancing:
    'Spreads traffic across healthy instances and hides individual failures and deploys from users.',
  scaling:
    'The app tier: interchangeable stateless instances that grow and shrink with demand.',
  database:
    'The system of record: where durable state lives, and the part hardest to scale and change.',
  cache:
    'A fast layer in front of slow storage, holding hot data in memory to cut latency and database load.',
  messaging:
    'The asynchronous backbone: decouples producers from consumers, absorbs bursts, and enables fan-out.',
  search:
    'A purpose-built index for queries the primary database answers slowly — full-text or vector similarity.',
};

/** Build the inside-view for a single component, given the scenario. */
export function componentInternals(
  scenario: Scenario,
  arch: Architecture,
  key: ComponentKey,
): InternalView {
  const sig = deriveSignals(scenario);
  const rec = arch.recommendations[key];
  const stages = BUILDERS[key](scenario, sig, rec.pick);
  return {
    component: key,
    title: COMPONENT_META[key].label,
    pick: rec.pick,
    summary: SUMMARY[key],
    stages,
  };
}
