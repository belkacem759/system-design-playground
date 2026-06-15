import type { CapabilityTag } from '../types';

// ============================================================
//  CLOUD SERVICE KNOWLEDGE BASE
//  Maps an abstract capability tag -> concrete managed services per provider.
//
//  Cloud service names CHURN. Where a name/availability is uncertain or in
//  active migration, there is a `// verify:` comment. Per project constraint,
//  we flag rather than invent. `note` is the user-facing "catch".
//  Last reviewed against provider docs: knowledge cutoff Jan 2026.
// ============================================================

type ProviderKey = 'aws' | 'gcp' | 'azure';

export const PROVIDER_LABEL: Record<ProviderKey, 'AWS' | 'GCP' | 'Azure'> = {
  aws: 'AWS',
  gcp: 'GCP',
  azure: 'Azure',
};

interface ServiceEntry {
  service: string;
  note: string;
}

type CapabilityEntry = Record<ProviderKey, ServiceEntry[]>;

export const CLOUD_SERVICES: Record<CapabilityTag, CapabilityEntry> = {
  'relational-managed': {
    aws: [
      {
        service: 'Amazon RDS (PostgreSQL/MySQL)',
        note: 'Managed single-primary; you still pick instance size and manage read replicas.',
      },
      {
        service: 'Amazon Aurora',
        note: 'Auto-scaling storage, faster failover; pricier than RDS and somewhat AWS-locked.',
      },
    ],
    gcp: [
      {
        service: 'Cloud SQL (PostgreSQL/MySQL)',
        note: 'Managed single-primary; HA is a config toggle.',
      },
      {
        service: 'AlloyDB for PostgreSQL',
        note: 'Postgres-compatible, faster for analytics/HTAP; more expensive than Cloud SQL.',
      },
    ],
    azure: [
      {
        service: 'Azure Database for PostgreSQL/MySQL',
        note: 'Flexible Server tier is the current default; Single Server is retiring.',
      }, // verify: Single Server retirement timeline
      {
        service: 'Azure SQL Database',
        note: 'Only if you want SQL Server / T-SQL specifically.',
      },
    ],
  },
  'newsql-global': {
    aws: [
      {
        service: 'Aurora Global Database',
        note: 'Cross-region READ replicas with a single write region — not true multi-master SQL. No first-party Spanner equivalent; for distributed SQL, self-run CockroachDB.',
      },
    ],
    gcp: [
      {
        service: 'Cloud Spanner',
        note: 'The reference globally-distributed strongly-consistent SQL DB. Expensive; SQL dialect has limits; minimum node cost.',
      },
    ],
    azure: [
      {
        service: 'Azure Cosmos DB',
        note: 'Globally distributed with tunable consistency, but NoSQL — not relational SQL. RU-based pricing surprises the unprepared.',
      },
    ],
  },
  'document-db': {
    aws: [
      {
        service: 'Amazon DynamoDB',
        note: 'Serverless KV/document; model around access patterns up front. Not Mongo-compatible.',
      },
      {
        service: 'Amazon DocumentDB',
        note: 'MongoDB-API-compatible, but not 100% — verify feature parity for your driver version.',
      },
    ],
    gcp: [
      {
        service: 'Firestore',
        note: 'Serverless document DB with realtime listeners; query model is restrictive (no arbitrary joins/aggregations).',
      },
    ],
    azure: [
      {
        service: 'Azure Cosmos DB (MongoDB API)',
        note: 'Mongo wire-protocol compatible; RU pricing and partition-key choice are make-or-break.',
      },
    ],
  },
  'keyvalue-db': {
    aws: [
      {
        service: 'Amazon DynamoDB',
        note: 'Single-digit-ms KV at any scale; cross-partition queries are painful by design.',
      },
    ],
    gcp: [
      {
        service: 'Firestore',
        note: 'Good for app KV/document with realtime; not for heavy analytical scans.',
      },
      {
        service: 'Cloud Bigtable',
        note: 'Wide-column KV for huge throughput; no secondary indexes, single-row transactions only.',
      },
    ],
    azure: [
      {
        service: 'Azure Cosmos DB (Table API) / Table Storage',
        note: 'Table Storage is cheap+simple; Cosmos Table adds global distribution at higher cost.',
      },
    ],
  },
  'wide-column': {
    aws: [
      {
        service: 'Amazon Keyspaces (for Cassandra)',
        note: 'Serverless Cassandra-compatible; some CQL features unsupported — verify your queries.',
      },
    ],
    gcp: [
      {
        service: 'Cloud Bigtable',
        note: 'Massive write throughput, low latency; design row keys carefully — no joins/secondary indexes.',
      },
    ],
    azure: [
      {
        service: 'Azure Cosmos DB (Cassandra API)',
        note: 'CQL-compatible front end over Cosmos; RU pricing model still applies.',
      },
    ],
  },
  'timeseries-db': {
    aws: [
      {
        service: 'Amazon Timestream',
        note: 'Purpose-built TSDB with tiered storage; SQL-ish query language with quirks.',
      },
    ],
    gcp: [
      {
        service: 'Cloud Bigtable (time-series schema)',
        note: 'No dedicated managed TSDB on GCP — Bigtable with a time-bucketed row key is the common pattern.',
      },
    ], // verify: GCP still has no first-party managed TSDB
    azure: [
      {
        service: 'Azure Data Explorer (Kusto)',
        note: 'Excellent for telemetry/log time-series and ad-hoc analytics; KQL is its own query language.',
      },
    ],
  },
  'graph-db': {
    aws: [
      {
        service: 'Amazon Neptune',
        note: 'Managed Gremlin/SPARQL/openCypher; harder to scale writes; smaller ecosystem than Neo4j.',
      },
    ],
    gcp: [
      {
        service: 'Spanner Graph',
        note: 'Newer graph layer on Spanner. No standalone managed Neo4j; otherwise self-host on GKE.',
      },
    ], // verify: Spanner Graph GA status & feature set
    azure: [
      {
        service: 'Azure Cosmos DB (Gremlin API)',
        note: 'Gremlin graph over Cosmos; fine for moderate graphs, not a Neo4j replacement for deep traversals.',
      },
    ],
  },
  'object-storage': {
    aws: [
      {
        service: 'Amazon S3',
        note: 'The industry default. Listing is eventually consistent; no transactions on objects.',
      },
    ],
    gcp: [
      {
        service: 'Cloud Storage (GCS)',
        note: 'Strong read-after-write consistency; pick storage class per access pattern.',
      },
    ],
    azure: [
      {
        service: 'Azure Blob Storage',
        note: 'Hot/Cool/Archive tiers; lifecycle rules matter for cost.',
      },
    ],
  },
  'vector-db': {
    aws: [
      {
        service: 'pgvector on RDS/Aurora PostgreSQL',
        note: 'Simplest if already on Postgres; tune index (HNSW/IVFFlat) and recall.',
      },
      {
        service: 'Amazon OpenSearch (k-NN)',
        note: 'Vector + lexical hybrid search; heavier to operate.',
      },
    ],
    gcp: [
      {
        service: 'Vertex AI Vector Search',
        note: 'Managed ANN (formerly Matching Engine); strong at scale, less convenient for small datasets.',
      }, // verify: current product name
      {
        service: 'AlloyDB / Cloud SQL pgvector',
        note: 'Postgres-native vectors when you want them next to relational data.',
      },
    ],
    azure: [
      {
        service: 'Azure AI Search (vector)',
        note: 'Vector + keyword hybrid in one service; tiered pricing by replicas/partitions.',
      },
    ],
  },
  'inmemory-cache': {
    aws: [
      {
        service: 'Amazon ElastiCache (Redis/Memcached)',
        note: 'Standard managed cache; not durable by default — treat as a cache, not source of truth.',
      },
      {
        service: 'Amazon MemoryDB for Redis',
        note: 'Durable Redis (multi-AZ log) if you need it as a primary store; costs more.',
      },
    ],
    gcp: [
      {
        service: 'Memorystore (Redis/Memcached)',
        note: 'Managed Redis; cluster mode and HA are config choices.',
      },
    ],
    azure: [
      {
        service: 'Azure Cache for Redis',
        note: 'Managed Redis; Enterprise tiers add modules/active-geo-replication.',
      },
    ],
  },
  cdn: {
    aws: [
      {
        service: 'Amazon CloudFront',
        note: 'Tight S3/ALB integration; invalidations are eventually applied and metered.',
      },
    ],
    gcp: [
      {
        service: 'Cloud CDN / Media CDN',
        note: 'Cloud CDN fronts the global LB; Media CDN for large-scale streaming.',
      },
    ],
    azure: [
      {
        service: 'Azure Front Door',
        note: 'CDN + global L7 routing + WAF. The classic Azure CDN (Microsoft) is being retired — prefer Front Door.',
      },
    ], // verify: Azure CDN Standard from Microsoft retirement (~2027)
  },
  queue: {
    aws: [
      {
        service: 'Amazon SQS',
        note: 'Dead-simple managed queue; standard is at-least-once (make consumers idempotent), FIFO is rate-limited.',
      },
    ],
    gcp: [
      {
        service: 'Cloud Tasks',
        note: 'Task/HTTP-target queue with scheduling & rate control.',
      },
      {
        service: 'Pub/Sub',
        note: 'Doubles as a queue with pull subscriptions; at-least-once delivery.',
      },
    ],
    azure: [
      {
        service: 'Azure Service Bus (Queues)',
        note: 'Rich queue (sessions, dead-letter, transactions); Storage Queues for the cheap/simple case.',
      },
    ],
  },
  streaming: {
    aws: [
      {
        service: 'Amazon Kinesis Data Streams',
        note: 'Managed log; shard-based throughput you must provision/manage (or on-demand mode).',
      },
      {
        service: 'Amazon MSK',
        note: 'Managed Apache Kafka if you need real Kafka APIs/ecosystem; more ops than Kinesis.',
      },
    ],
    gcp: [
      {
        service: 'Pub/Sub (+ Dataflow)',
        note: 'Serverless ingest; pair with Dataflow/Beam for stream processing. Not a replayable partitioned log like Kafka by default.',
      },
      {
        service: 'Managed Service for Apache Kafka',
        note: 'First-party managed Kafka on GCP.',
      }, // verify: GA status of GCP managed Kafka
    ],
    azure: [
      {
        service: 'Azure Event Hubs',
        note: 'Kafka-protocol-compatible event log; partitions + consumer groups like Kafka.',
      },
    ],
  },
  pubsub: {
    aws: [
      {
        service: 'Amazon SNS (+ SQS fan-out)',
        note: 'Topic fan-out to many subscribers; pair with SQS for durable per-consumer queues.',
      },
      {
        service: 'Amazon EventBridge',
        note: 'Event bus with content-based routing and SaaS integrations.',
      },
    ],
    gcp: [
      {
        service: 'Pub/Sub',
        note: 'One service covers queue + pub/sub; push or pull subscriptions.',
      },
    ],
    azure: [
      {
        service: 'Azure Service Bus (Topics)',
        note: 'Topic/subscription pub-sub with filtering.',
      },
      {
        service: 'Azure Event Grid',
        note: 'Lightweight event routing for reactive/serverless flows.',
      },
    ],
  },
  'l4-lb': {
    aws: [
      {
        service: 'Network Load Balancer (NLB)',
        note: 'L4 TCP/UDP, ultra-low overhead, static IPs; no HTTP-aware routing.',
      },
    ],
    gcp: [
      {
        service: 'External passthrough Network LB',
        note: 'L4 passthrough; pair with the global LB only if you need L7 features.',
      },
    ],
    azure: [
      {
        service: 'Azure Load Balancer',
        note: 'L4 only; use Application Gateway/Front Door for L7.',
      },
    ],
  },
  'l7-lb': {
    aws: [
      {
        service: 'Application Load Balancer (ALB)',
        note: 'Path/host/header routing, TLS, health checks; per-LCU pricing.',
      },
    ],
    gcp: [
      {
        service: 'External Application Load Balancer',
        note: 'Global anycast L7 with a single VIP; great for multi-region.',
      },
    ],
    azure: [
      {
        service: 'Azure Application Gateway',
        note: 'Regional L7 + WAF; use Front Door for global/edge L7.',
      },
    ],
  },
  'api-gateway': {
    aws: [
      {
        service: 'Amazon API Gateway',
        note: 'Auth, throttling, usage plans; per-request cost adds up — consider ALB for plain HTTP.',
      },
    ],
    gcp: [
      {
        service: 'API Gateway',
        note: 'Lightweight managed gateway for serverless backends.',
      },
      {
        service: 'Apigee',
        note: 'Full API lifecycle/monetization; heavy and expensive — overkill unless you sell APIs.',
      },
    ],
    azure: [
      {
        service: 'Azure API Management',
        note: 'Comprehensive gateway + developer portal; Consumption tier for serverless-scale.',
      },
    ],
  },
  'service-mesh': {
    aws: [
      {
        service: 'EKS + Istio (or ECS Service Connect)',
        note: 'AWS App Mesh is on a deprecation path — prefer Istio on EKS or ECS Service Connect for service-to-service.',
      },
    ], // verify: App Mesh end-of-support date
    gcp: [
      {
        service: 'Cloud Service Mesh',
        note: 'Managed Istio (formerly Anthos Service Mesh / Traffic Director).',
      },
    ],
    azure: [
      {
        service: 'AKS Istio-based add-on',
        note: 'Microsoft-supported Istio add-on for AKS (Open Service Mesh was retired).',
      },
    ], // verify: OSM retirement / Istio add-on GA
  },
  search: {
    aws: [
      {
        service: 'Amazon OpenSearch Service',
        note: 'Managed OpenSearch (Elasticsearch fork); cluster sizing & shard strategy are on you. Serverless option exists.',
      },
    ],
    gcp: [
      {
        service: 'Elastic Cloud on GCP (marketplace)',
        note: 'No first-party Elasticsearch on GCP — run Elastic Cloud, or use Vertex AI Search for app/site search.',
      },
      {
        service: 'Vertex AI Search',
        note: 'Managed retrieval/search with built-in relevance & vectors; less control than raw ES.',
      }, // verify: product naming
    ],
    azure: [
      {
        service: 'Azure AI Search',
        note: 'Formerly Cognitive Search; full-text + vector + semantic ranking in one service.',
      },
    ],
  },
  serverless: {
    aws: [
      {
        service: 'AWS Lambda',
        note: 'Event-driven functions; watch cold starts and the 15-min ceiling.',
      },
      {
        service: 'AWS Fargate',
        note: 'Serverless containers when you outgrow a function shape.',
      },
    ],
    gcp: [
      {
        service: 'Cloud Run',
        note: 'Serverless containers, scale-to-zero, request-based; the easy default on GCP.',
      },
      {
        service: 'Cloud Functions',
        note: 'Function-level granularity (2nd gen runs on Cloud Run).',
      },
    ],
    azure: [
      {
        service: 'Azure Functions',
        note: 'Consumption plan scales to zero; Premium plan removes cold starts.',
      },
      {
        service: 'Azure Container Apps',
        note: 'Serverless containers with KEDA-based autoscaling.',
      },
    ],
  },
  'container-orchestration': {
    aws: [
      {
        service: 'Amazon EKS / ECS (+ Fargate)',
        note: 'EKS = managed Kubernetes; ECS = simpler AWS-native scheduler; Fargate removes node management.',
      },
    ],
    gcp: [
      {
        service: 'GKE (Autopilot) / Cloud Run',
        note: 'GKE Autopilot manages nodes for you; Cloud Run if you do not need full k8s.',
      },
    ],
    azure: [
      {
        service: 'AKS / Container Apps',
        note: 'AKS = managed Kubernetes; Container Apps for a lighter serverless-container model.',
      },
    ],
  },
};
