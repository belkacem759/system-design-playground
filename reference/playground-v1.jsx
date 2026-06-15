import React, { useState, useMemo } from "react";

// ============================================================
//  SYSTEM DESIGN PLAYGROUND
//  Two modes: Slider sandbox + Guided wizard
//  Covers: Database, Cache, Messaging, Load Balancing, Scaling
// ============================================================

const FONT_DISPLAY = "'Space Mono', 'IBM Plex Mono', monospace";

// ---- Shared scenario shape ----
// readWrite: 0 (write-heavy) .. 100 (read-heavy)
// scale: 0 (small) .. 100 (massive)
// consistency: 0 (eventual ok) .. 100 (strong required)
// latency: 0 (relaxed) .. 100 (ultra-low)
// dataShape: "relational" | "document" | "keyvalue" | "timeseries" | "graph" | "blob"
// burstiness: 0 (steady) .. 100 (very spiky)

const defaultScenario = {
  readWrite: 70,
  scale: 50,
  consistency: 50,
  latency: 40,
  dataShape: "relational",
  burstiness: 30,
};

// ---------- DECISION ENGINE ----------
// Each recommender returns { pick, why, tradeoffs, examples, alts }

function recommendDatabase(s) {
  const { dataShape, scale, consistency, readWrite, latency } = s;

  if (dataShape === "timeseries") {
    return {
      pick: "Time-Series DB (TimescaleDB / InfluxDB)",
      why: "Time-stamped, append-heavy data with range queries over time windows is exactly what TSDBs optimize for — they compress and partition by time automatically.",
      tradeoffs: "Not for general-purpose relational joins. Schema is rigid around the time dimension.",
      examples: "Monitoring (Prometheus), IoT sensor data, financial ticks, app metrics.",
      alts: "Cassandra if you also need massive write scale with looser query needs.",
    };
  }
  if (dataShape === "graph") {
    return {
      pick: "Graph DB (Neo4j / Amazon Neptune)",
      why: "When relationships ARE the data — multi-hop traversals (friends-of-friends, fraud rings) — graph engines beat recursive SQL joins by orders of magnitude.",
      tradeoffs: "Harder to shard horizontally; smaller ecosystem; overkill if you only do 1-2 joins.",
      examples: "Social graphs, recommendation engines, fraud detection, knowledge graphs.",
      alts: "Postgres with recursive CTEs for shallow, low-scale relationship queries.",
    };
  }
  if (dataShape === "blob") {
    return {
      pick: "Object Storage (S3 / GCS) + metadata DB",
      why: "Large binary files (images, video, backups) don't belong in a database. Store bytes in object storage, keep searchable metadata in a real DB.",
      tradeoffs: "Eventually consistent listing; no transactions on the blobs themselves.",
      examples: "Dropbox, YouTube source files, user uploads, data lakes.",
      alts: "CDN in front (CloudFront) for read-heavy public assets.",
    };
  }
  if (dataShape === "keyvalue") {
    if (latency > 70 || scale > 70) {
      return {
        pick: "Distributed KV Store (DynamoDB / Redis)",
        why: "Pure key-based access at high scale/low latency. Single-digit-ms reads, predictable horizontal scaling via partition keys.",
        tradeoffs: "No rich queries or joins — you must design around access patterns up front. Cross-partition scans are painful.",
        examples: "Session stores, shopping carts, feature flags, leaderboards (Redis).",
        alts: "Cassandra for write-heavy KV at petabyte scale.",
      };
    }
    return {
      pick: "Redis (or a simple KV table)",
      why: "Small-to-mid scale key lookups: Redis gives you in-memory speed plus handy data structures.",
      tradeoffs: "Memory-bound; persistence needs configuration; not your source of truth by default.",
      examples: "Caching layer, rate-limit counters, ephemeral state.",
      alts: "Postgres if the data must be durable and relational anyway.",
    };
  }
  // document or relational
  if (dataShape === "document") {
    if (consistency > 70) {
      return {
        pick: "PostgreSQL with JSONB",
        why: "You want document flexibility BUT strong consistency/transactions. Postgres JSONB gives schemaless columns with ACID guarantees.",
        tradeoffs: "Less horizontal write scaling than a native doc store; JSONB indexing needs care.",
        examples: "Product catalogs with transactional integrity, configs, hybrid relational+doc.",
        alts: "MongoDB if you'll truly outgrow a single primary's write capacity.",
      };
    }
    return {
      pick: "MongoDB (document store)",
      why: "Flexible, nested, evolving schemas with high write throughput and easy horizontal sharding. Maps cleanly to app objects.",
      tradeoffs: "Multi-document transactions are newer/heavier; eventual consistency on secondaries; easy to model badly.",
      examples: "Content management, catalogs, user profiles, event logging.",
      alts: "DynamoDB if you're on AWS and want fully managed + predictable scaling.",
    };
  }
  // relational
  if (scale > 75 && readWrite < 40) {
    return {
      pick: "Sharded SQL / NewSQL (Vitess, CockroachDB, Spanner)",
      why: "Relational model + write-heavy at massive scale. NewSQL distributes ACID transactions across nodes so you keep SQL without a single-primary bottleneck.",
      tradeoffs: "Operationally complex; cross-shard transactions cost latency; pricier.",
      examples: "Global fintech ledgers (Spanner), large multi-tenant SaaS (CockroachDB).",
      alts: "Postgres + read replicas + app-level sharding if you can avoid distributed txns.",
    };
  }
  if (scale > 60 && readWrite > 65) {
    return {
      pick: "PostgreSQL + Read Replicas",
      why: "Relational integrity with read-heavy scale: send writes to the primary, fan reads out to replicas. Simple, battle-tested.",
      tradeoffs: "Replication lag means replicas are eventually consistent — route read-your-writes to primary.",
      examples: "Most B2B SaaS, e-commerce catalogs, dashboards.",
      alts: "Add a cache layer (Redis) before scaling replicas further.",
    };
  }
  return {
    pick: "PostgreSQL (single primary)",
    why: "Default for relational, transactional data at small-to-mid scale. ACID, joins, mature tooling, JSON when you need it. Don't distribute until you must.",
    tradeoffs: "Single primary caps write throughput; vertical scaling has a ceiling.",
    examples: "Almost every startup MVP, internal tools, financial records.",
    alts: "MySQL is an equally fine choice; pick by team familiarity.",
  };
}

function recommendCache(s) {
  const { readWrite, latency, scale, consistency } = s;
  if (readWrite < 35) {
    return {
      pick: "Minimal caching (write-through only if needed)",
      why: "Write-heavy workloads get little benefit from read caches and add invalidation complexity. Cache only hot read paths if any exist.",
      tradeoffs: "Caching writes risks stale data and cache-stampede on invalidation.",
      examples: "Ingestion pipelines, logging, analytics writes.",
      alts: "Write-back cache (Redis) ONLY if you can tolerate data-loss windows.",
    };
  }
  if (latency > 70 && scale > 60) {
    return {
      pick: "Multi-layer: CDN + Redis (cache-aside)",
      why: "Ultra-low latency at scale needs caching at the edge (CDN for static/semi-static) AND an in-memory app cache (Redis) for dynamic hot data.",
      tradeoffs: "Invalidation is now a distributed problem; risk of serving stale across layers. Cache-aside can stampede — add TTL jitter / locks.",
      examples: "News feeds, product pages, Twitter timelines.",
      alts: "Write-through if reads must always reflect latest writes.",
    };
  }
  if (consistency > 75) {
    return {
      pick: "Write-through cache (Redis)",
      why: "Strong consistency need: write to cache and DB together so the cache never serves stale data.",
      tradeoffs: "Higher write latency (two writes); cache holds data that may never be read.",
      examples: "Inventory counts, account balances shown to users.",
      alts: "Cache-aside with short TTL if you can tolerate brief staleness.",
    };
  }
  return {
    pick: "Cache-aside with Redis",
    why: "The default. App checks cache, on miss reads DB and populates. Simple, resilient to cache failure, great for read-heavy traffic.",
    tradeoffs: "First request per key is slow (cold miss); stale until TTL expires or you invalidate on write.",
    examples: "Session data, user profiles, computed results, most web apps.",
    alts: "Add a CDN layer if much of the content is cacheable at the edge.",
  };
}

function recommendMessaging(s) {
  const { burstiness, scale, consistency, readWrite } = s;
  const writeHeavy = readWrite < 50;
  if (burstiness < 25 && scale < 40) {
    return {
      pick: "Maybe none yet — direct calls or a simple queue",
      why: "Low burstiness and modest scale rarely justify a broker. Synchronous calls or a lightweight queue (SQS, BullMQ) cover background jobs.",
      tradeoffs: "Coupling: a slow downstream service can back-pressure your API.",
      examples: "Sending email, generating a PDF, light async work.",
      alts: "SQS / Redis-backed queue for simple background tasks.",
    };
  }
  if (scale > 65 || (writeHeavy && burstiness > 60)) {
    return {
      pick: "Kafka (log-based streaming)",
      why: "High-throughput, replayable event log. Decouples producers from many consumers, absorbs huge write bursts, and lets you reprocess history.",
      tradeoffs: "Operationally heavy; ordering only within a partition; consumers must track offsets. Overkill for simple task queues.",
      examples: "Event sourcing, analytics pipelines, activity streams, log aggregation.",
      alts: "AWS Kinesis (managed) or Pulsar as alternatives.",
    };
  }
  if (burstiness > 50) {
    return {
      pick: "Message Queue (RabbitMQ / SQS)",
      why: "A queue buffers spiky load so your workers process at a steady rate — classic load-leveling and decoupling.",
      tradeoffs: "At-least-once delivery means consumers must be idempotent; not built for replay/streaming.",
      examples: "Order processing, image resizing, notification fan-out.",
      alts: "Kafka if you also need event replay or very high throughput.",
    };
  }
  return {
    pick: "Managed queue (SQS / Cloud Tasks)",
    why: "Decouple services and smooth moderate async load with minimal ops burden.",
    tradeoffs: "Less control/throughput than self-hosted Kafka; per-message cost at scale.",
    examples: "Webhooks, background jobs, service-to-service decoupling.",
    alts: "RabbitMQ if you need complex routing (topics, fan-out, RPC).",
  };
}

function recommendLoadBalancing(s) {
  const { scale, latency, consistency } = s;
  if (scale < 30) {
    return {
      pick: "Single instance / simple reverse proxy (Nginx)",
      why: "Low scale doesn't need a fleet. Nginx as a reverse proxy handles TLS, basic routing, and gives you room to add backends later.",
      tradeoffs: "Single point of failure; no horizontal capacity yet.",
      examples: "MVPs, internal tools, early-stage apps.",
      alts: "Managed PaaS (Render, Fly, App Runner) that bundles LB for you.",
    };
  }
  if (latency > 70) {
    return {
      pick: "L4 load balancer + anycast / edge (or L7 with keep-alive)",
      why: "For ultra-low latency, L4 (transport) balancing adds minimal overhead; pair with geo/edge routing so users hit the nearest region.",
      tradeoffs: "L4 can't route on HTTP content (paths, headers); you lose app-aware routing.",
      examples: "Gaming, real-time trading, video.",
      alts: "L7 (ALB / Envoy) if you need path-based routing more than raw latency.",
    };
  }
  return {
    pick: "L7 Load Balancer (ALB / Nginx / Envoy)",
    why: "Application-layer balancing routes by path/host/header, terminates TLS, does health checks and sticky sessions. The default for HTTP services.",
    tradeoffs: "Slightly more overhead than L4; another component to scale and monitor.",
    examples: "Microservices behind one domain, blue-green deploys, A/B routing.",
    alts: "L4 (NLB) when you need raw throughput and protocol-agnostic balancing.",
  };
}

function recommendScaling(s) {
  const { scale, readWrite, burstiness, consistency } = s;
  if (scale < 30) {
    return {
      pick: "Vertical scaling (bigger box) + stateless app",
      why: "Cheapest path early: scale up. Keep the app stateless so you can scale OUT later without rework.",
      tradeoffs: "Hard ceiling on a single machine; vertical scaling means downtime to resize.",
      examples: "Early startups, internal apps.",
      alts: "Managed autoscaling PaaS to defer the decision entirely.",
    };
  }
  if (burstiness > 60) {
    return {
      pick: "Horizontal autoscaling (stateless services + queue buffer)",
      why: "Spiky traffic demands adding/removing instances automatically. Front with a queue so bursts don't overwhelm downstream.",
      tradeoffs: "Cold-start latency on scale-up; state must live outside instances (cache/DB).",
      examples: "Flash sales, viral events, batch spikes.",
      alts: "Serverless (Lambda) for very spiky, event-driven loads.",
    };
  }
  if (scale > 70) {
    return {
      pick: "Horizontal scaling + sharding + multi-region",
      why: "At massive scale you partition data (sharding), replicate across regions, and run stateless service fleets behind LBs. Scale every tier independently.",
      tradeoffs: "Distributed-systems complexity: consistency, cross-shard queries, data locality, ops cost.",
      examples: "Global consumer apps, large SaaS, social networks.",
      alts: "NewSQL/managed services to offload some distributed complexity.",
    };
  }
  return {
    pick: "Horizontal scaling (stateless replicas behind a LB)",
    why: "Run N identical app instances behind a load balancer; add more as load grows. State lives in the DB/cache, not the instance.",
    tradeoffs: "Need shared session/state store; DB often becomes the next bottleneck.",
    examples: "Most growing web apps and APIs.",
    alts: "Add read replicas + cache before sharding the database.",
  };
}

const RECOMMENDERS = [
  { key: "db", label: "Database", icon: "▤", fn: recommendDatabase },
  { key: "cache", label: "Caching", icon: "◈", fn: recommendCache },
  { key: "queue", label: "Messaging", icon: "⇄", fn: recommendMessaging },
  { key: "lb", label: "Load Balancing", icon: "⊟", fn: recommendLoadBalancing },
  { key: "scale", label: "Scaling", icon: "△", fn: recommendScaling },
];

// ---------- UI PRIMITIVES ----------
const C = {
  bg: "#0d0f12",
  panel: "#15181d",
  panel2: "#1b1f26",
  line: "#2a2f38",
  text: "#e6e9ee",
  dim: "#8b94a3",
  accent: "#7dd3a8",
  accent2: "#f0a868",
  accent3: "#6ba8f0",
  danger: "#e0786f",
};

function Slider({ label, value, onChange, left, right, color }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 13, letterSpacing: 0.5, color: C.text, fontFamily: FONT_DISPLAY }}>{label}</span>
        <span style={{ fontSize: 12, color: color, fontFamily: FONT_DISPLAY, fontWeight: 700 }}>{value}</span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: color, height: 4, cursor: "pointer" }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <span style={{ fontSize: 10.5, color: C.dim }}>{left}</span>
        <span style={{ fontSize: 10.5, color: C.dim }}>{right}</span>
      </div>
    </div>
  );
}

function RecCard({ rec, label, icon, color }) {
  return (
    <div
      style={{
        background: C.panel2,
        border: `1px solid ${C.line}`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 6,
        padding: "16px 18px",
        marginBottom: 14,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <span style={{ color, fontSize: 15 }}>{icon}</span>
        <span style={{ fontSize: 10.5, letterSpacing: 2, textTransform: "uppercase", color: C.dim, fontFamily: FONT_DISPLAY }}>{label}</span>
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 10, fontFamily: FONT_DISPLAY, lineHeight: 1.3 }}>
        {rec.pick}
      </div>
      <Row tag="WHY" color={C.accent} text={rec.why} />
      <Row tag="TRADEOFFS" color={C.danger} text={rec.tradeoffs} />
      <Row tag="USED IN" color={C.accent3} text={rec.examples} />
      <Row tag="ALT" color={C.accent2} text={rec.alts} />
    </div>
  );
}

function Row({ tag, color, text }) {
  return (
    <div style={{ display: "flex", gap: 10, marginBottom: 7 }}>
      <span style={{ fontSize: 9.5, letterSpacing: 1, color, minWidth: 64, paddingTop: 2, fontFamily: FONT_DISPLAY, fontWeight: 700 }}>{tag}</span>
      <span style={{ fontSize: 13, color: C.dim, lineHeight: 1.55 }}>{text}</span>
    </div>
  );
}

const DATA_SHAPES = [
  { id: "relational", label: "Relational" },
  { id: "document", label: "Document" },
  { id: "keyvalue", label: "Key-Value" },
  { id: "timeseries", label: "Time-Series" },
  { id: "graph", label: "Graph" },
  { id: "blob", label: "Files/Blobs" },
];

// ---------- WIZARD ----------
const WIZARD_STEPS = [
  {
    key: "dataShape",
    q: "What does your data fundamentally look like?",
    hint: "This is the single biggest driver of database choice.",
    options: [
      { v: "relational", label: "Structured rows with relationships", sub: "users, orders, payments — needs joins" },
      { v: "document", label: "Nested, flexible objects", sub: "profiles, catalogs, evolving schemas" },
      { v: "keyvalue", label: "Lookup by a single key", sub: "sessions, carts, counters" },
      { v: "timeseries", label: "Timestamped measurements", sub: "metrics, IoT, financial ticks" },
      { v: "graph", label: "Relationships are the point", sub: "social, fraud, recommendations" },
      { v: "blob", label: "Large files / binaries", sub: "images, video, backups" },
    ],
  },
  {
    key: "readWrite",
    q: "Read-heavy or write-heavy?",
    hint: "Reads scale with caching + replicas. Writes are harder — they drive sharding decisions.",
    options: [
      { v: 85, label: "Mostly reads", sub: "~90% reads — feeds, catalogs" },
      { v: 65, label: "Read-leaning", sub: "more reads than writes" },
      { v: 50, label: "Balanced", sub: "roughly even" },
      { v: 20, label: "Write-heavy", sub: "ingestion, logging, events" },
    ],
  },
  {
    key: "scale",
    q: "What scale are you designing for?",
    hint: "Don't over-engineer. Design for the next 12–18 months, not hypothetical billions.",
    options: [
      { v: 20, label: "Small", sub: "< 10k users, single region" },
      { v: 50, label: "Growing", sub: "100k–1M users" },
      { v: 80, label: "Large", sub: "10M+ users" },
      { v: 95, label: "Massive / global", sub: "100M+ users, multi-region" },
    ],
  },
  {
    key: "consistency",
    q: "How strict are your consistency needs?",
    hint: "Strong consistency limits availability/scaling under partitions (CAP). Pay for it only where correctness demands.",
    options: [
      { v: 90, label: "Strong required", sub: "money, inventory, bookings" },
      { v: 50, label: "Read-your-writes", sub: "users see their own changes immediately" },
      { v: 20, label: "Eventual is fine", sub: "likes, feeds, view counts" },
    ],
  },
  {
    key: "latency",
    q: "How sensitive is this to latency?",
    hint: "Ultra-low latency pushes you toward in-memory + edge caching and L4 balancing.",
    options: [
      { v: 90, label: "Ultra-low (<50ms)", sub: "gaming, trading, realtime" },
      { v: 50, label: "Snappy", sub: "typical web app responsiveness" },
      { v: 20, label: "Relaxed", sub: "batch, analytics, background" },
    ],
  },
  {
    key: "burstiness",
    q: "How spiky is the traffic?",
    hint: "Burstiness drives queues (buffering) and autoscaling decisions.",
    options: [
      { v: 80, label: "Very spiky", sub: "flash sales, viral, launches" },
      { v: 45, label: "Some peaks", sub: "daily/weekly cycles" },
      { v: 15, label: "Steady", sub: "predictable, flat load" },
    ],
  },
];

export default function App() {
  const [mode, setMode] = useState("sandbox");
  const [scenario, setScenario] = useState(defaultScenario);
  const [wizScenario, setWizScenario] = useState(defaultScenario);
  const [step, setStep] = useState(0);
  const [wizDone, setWizDone] = useState(false);

  const recs = useMemo(
    () => RECOMMENDERS.map((r) => ({ ...r, rec: r.fn(scenario) })),
    [scenario]
  );
  const wizRecs = useMemo(
    () => RECOMMENDERS.map((r) => ({ ...r, rec: r.fn(wizScenario) })),
    [wizScenario]
  );

  const set = (k) => (v) => setScenario((p) => ({ ...p, [k]: v }));

  const colors = [C.accent, C.accent3, C.accent2, C.danger, C.accent];

  function chooseWizard(val) {
    const key = WIZARD_STEPS[step].key;
    setWizScenario((p) => ({ ...p, [key]: val }));
    if (step + 1 < WIZARD_STEPS.length) setStep(step + 1);
    else setWizDone(true);
  }
  function resetWizard() {
    setStep(0);
    setWizDone(false);
    setWizScenario(defaultScenario);
  }

  return (
    <div
      style={{
        background: C.bg,
        minHeight: "100vh",
        color: C.text,
        fontFamily: "'IBM Plex Sans', -apple-system, sans-serif",
        padding: "0 0 60px",
      }}
    >
      <link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ borderBottom: `1px solid ${C.line}`, padding: "26px 28px 22px", background: "linear-gradient(180deg,#13161b,#0d0f12)" }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div style={{ fontSize: 11, letterSpacing: 3, color: C.accent, fontFamily: FONT_DISPLAY, marginBottom: 8 }}>
            ◆ SYSTEM DESIGN PLAYGROUND
          </div>
          <div style={{ fontSize: 25, fontWeight: 700, fontFamily: FONT_DISPLAY, lineHeight: 1.2, marginBottom: 8 }}>
            Tune the requirements. See the architecture change.
          </div>
          <div style={{ fontSize: 13.5, color: C.dim, lineHeight: 1.6, maxWidth: 640 }}>
            Adjust the characteristics of a system and watch the recommended tools update — with the <span style={{ color: C.accent }}>why</span>, the <span style={{ color: C.danger }}>tradeoffs</span>, and <span style={{ color: C.accent3 }}>where it's used</span>. The goal is the reasoning, not memorizing answers.
          </div>

          {/* Mode toggle */}
          <div style={{ display: "flex", gap: 0, marginTop: 20, border: `1px solid ${C.line}`, borderRadius: 6, width: "fit-content", overflow: "hidden" }}>
            {[["sandbox", "◇ Slider Sandbox"], ["wizard", "→ Guided Wizard"]].map(([m, lbl]) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  background: mode === m ? C.accent : "transparent",
                  color: mode === m ? "#0d0f12" : C.dim,
                  border: "none",
                  padding: "9px 18px",
                  fontSize: 12.5,
                  fontFamily: FONT_DISPLAY,
                  fontWeight: 700,
                  cursor: "pointer",
                  letterSpacing: 0.5,
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "26px 28px 0" }}>
        {mode === "sandbox" ? (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(260px, 320px) 1fr", gap: 28, alignItems: "start" }}>
            {/* Controls */}
            <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 8, padding: "20px 20px 8px", position: "sticky", top: 16 }}>
              <div style={{ fontSize: 11, letterSpacing: 2, color: C.dim, fontFamily: FONT_DISPLAY, marginBottom: 18 }}>REQUIREMENTS</div>

              <div style={{ marginBottom: 22 }}>
                <div style={{ fontSize: 13, marginBottom: 8, fontFamily: FONT_DISPLAY }}>Data shape</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {DATA_SHAPES.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => set("dataShape")(d.id)}
                      style={{
                        background: scenario.dataShape === d.id ? C.accent : C.panel2,
                        color: scenario.dataShape === d.id ? "#0d0f12" : C.dim,
                        border: `1px solid ${scenario.dataShape === d.id ? C.accent : C.line}`,
                        borderRadius: 5,
                        padding: "6px 10px",
                        fontSize: 11.5,
                        cursor: "pointer",
                        fontFamily: FONT_DISPLAY,
                        fontWeight: scenario.dataShape === d.id ? 700 : 400,
                      }}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <Slider label="Read vs Write" value={scenario.readWrite} onChange={set("readWrite")} left="write-heavy" right="read-heavy" color={C.accent} />
              <Slider label="Scale" value={scenario.scale} onChange={set("scale")} left="small" right="massive" color={C.accent3} />
              <Slider label="Consistency" value={scenario.consistency} onChange={set("consistency")} left="eventual ok" right="strong" color={C.accent2} />
              <Slider label="Latency sensitivity" value={scenario.latency} onChange={set("latency")} left="relaxed" right="ultra-low" color={C.danger} />
              <Slider label="Burstiness" value={scenario.burstiness} onChange={set("burstiness")} left="steady" right="very spiky" color={C.accent} />
            </div>

            {/* Recommendations */}
            <div>
              <div style={{ fontSize: 11, letterSpacing: 2, color: C.dim, fontFamily: FONT_DISPLAY, marginBottom: 14 }}>RECOMMENDED ARCHITECTURE</div>
              {recs.map((r, i) => (
                <RecCard key={r.key} rec={r.rec} label={r.label} icon={r.icon} color={colors[i % colors.length]} />
              ))}
            </div>
          </div>
        ) : (
          // WIZARD MODE
          <div>
            {!wizDone ? (
              <div style={{ maxWidth: 620, margin: "0 auto" }}>
                {/* progress */}
                <div style={{ display: "flex", gap: 5, marginBottom: 26 }}>
                  {WIZARD_STEPS.map((_, i) => (
                    <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? C.accent : C.line }} />
                  ))}
                </div>
                <div style={{ fontSize: 11, letterSpacing: 2, color: C.dim, fontFamily: FONT_DISPLAY, marginBottom: 12 }}>
                  STEP {step + 1} / {WIZARD_STEPS.length}
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, fontFamily: FONT_DISPLAY, lineHeight: 1.3, marginBottom: 10 }}>
                  {WIZARD_STEPS[step].q}
                </div>
                <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.6, marginBottom: 24, paddingLeft: 12, borderLeft: `2px solid ${C.accent}` }}>
                  {WIZARD_STEPS[step].hint}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {WIZARD_STEPS[step].options.map((o) => (
                    <button
                      key={String(o.v)}
                      onClick={() => chooseWizard(o.v)}
                      style={{
                        background: C.panel,
                        border: `1px solid ${C.line}`,
                        borderRadius: 7,
                        padding: "14px 16px",
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "all .15s",
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.background = C.panel2; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.line; e.currentTarget.style.background = C.panel; }}
                    >
                      <div style={{ fontSize: 14.5, color: C.text, fontWeight: 600, marginBottom: 3, fontFamily: FONT_DISPLAY }}>{o.label}</div>
                      <div style={{ fontSize: 12.5, color: C.dim }}>{o.sub}</div>
                    </button>
                  ))}
                </div>
                {step > 0 && (
                  <button onClick={() => setStep(step - 1)} style={{ marginTop: 18, background: "none", border: "none", color: C.dim, fontSize: 12.5, cursor: "pointer", fontFamily: FONT_DISPLAY }}>
                    ← back
                  </button>
                )}
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                  <div style={{ fontSize: 11, letterSpacing: 2, color: C.dim, fontFamily: FONT_DISPLAY }}>YOUR ARCHITECTURE</div>
                  <button onClick={resetWizard} style={{ background: C.panel2, border: `1px solid ${C.line}`, color: C.text, borderRadius: 5, padding: "7px 14px", fontSize: 12, cursor: "pointer", fontFamily: FONT_DISPLAY }}>
                    ↺ start over
                  </button>
                </div>
                {wizRecs.map((r, i) => (
                  <RecCard key={r.key} rec={r.rec} label={r.label} icon={r.icon} color={colors[i % colors.length]} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ maxWidth: 900, margin: "32px auto 0", padding: "0 28px" }}>
        <div style={{ fontSize: 11.5, color: C.dim, lineHeight: 1.6, borderTop: `1px solid ${C.line}`, paddingTop: 18 }}>
          <span style={{ color: C.accent2, fontFamily: FONT_DISPLAY }}>Interview tip:</span> the slider relationships ARE the talking points. "It depends" is the right instinct — these controls show what it depends <i>on</i>. In a real interview, state your assumptions for each of these dimensions before you pick a tool.
        </div>
      </div>
    </div>
  );
}
