import type {
  Architecture,
  CapabilityTag,
  CapacityEstimate,
  Cloud,
  CostEstimate,
  CostLineItem,
} from '../types';

// ============================================================
//  COST ENGINE — ROUGH, order-of-magnitude monthly estimate.
//  NOT a billing calculator. The goal is to teach where the money
//  goes and how it scales with load, not to predict an invoice.
//  Rates below are coarse public-cloud ballparks (USD/month) and
//  are deliberately provider-independent — real prices vary by
//  region, commitment, and tier far more than provider.
//  // verify: rates drift; treat as teaching figures, not quotes.
// ============================================================

const GB = 1_000_000_000;

// coarse unit rates (USD)
const RATE = {
  appInstanceMo: 60, // a modest always-on app instance
  appInstanceRps: 200, // req/s one such instance handles
  dbInstanceMo: 150, // a managed primary/node
  dbNodeWriteQps: 500, // write QPS one node sustains (rough)
  dbStorageGbMo: 0.1, // managed DB storage
  cacheNodeMo: 80,
  cacheNodeReadQps: 5_000,
  objStorageGbMo: 0.023,
  egressGbCdn: 0.05,
  egressGbDirect: 0.09,
  searchBaseMo: 200,
  searchGbMo: 0.05,
  streamShardMo: 30,
  streamShardWriteQps: 1_000,
  queueBaseMo: 20,
  gatewayBaseMo: 35,
  meshBaseMo: 120,
};

function has(arch: Architecture, tag: CapabilityTag): boolean {
  return Object.values(arch.recommendations).some((r) =>
    r.capabilities.includes(tag),
  );
}

export function estimateCost(
  arch: Architecture,
  cap: CapacityEstimate,
  cloud: Cloud,
): CostEstimate {
  const lines: CostLineItem[] = [];
  const storageGb = cap.storageBytesYear1 / GB;
  const egressGbMo = cap.egressBytesPerMonth / GB;

  // --- App / compute tier ---
  const serverless = has(arch, 'serverless');
  const appInstances = Math.max(
    2,
    Math.ceil(cap.peakQps / RATE.appInstanceRps),
  );
  const appCost = appInstances * RATE.appInstanceMo;
  lines.push({
    component: serverless ? 'App tier (sized as containers)' : 'App tier',
    monthlyUsd: appCost,
    basis: `${appInstances} instances × $${RATE.appInstanceMo} (peak ${Math.round(cap.peakQps)} req/s ÷ ~${RATE.appInstanceRps} req/s each)${serverless ? '; serverless may be cheaper if spiky/idle' : ''}`,
  });

  // --- Database ---
  const dbNodes = Math.max(1, Math.ceil(cap.writeQps / RATE.dbNodeWriteQps));
  const dbFamilyMult = has(arch, 'newsql-global') ? 2.5 : 1;
  const dbCompute = dbNodes * RATE.dbInstanceMo * dbFamilyMult;
  const dbStorage = storageGb * RATE.dbStorageGbMo;
  lines.push({
    component: 'Database',
    monthlyUsd: dbCompute + dbStorage,
    basis: `${dbNodes} node(s) × $${RATE.dbInstanceMo}${dbFamilyMult !== 1 ? ` × ${dbFamilyMult} (distributed-SQL premium)` : ''} + ${storageGb.toFixed(1)} GB × $${RATE.dbStorageGbMo}/GB`,
  });

  // --- Cache ---
  if (has(arch, 'inmemory-cache')) {
    const cacheNodes = Math.max(
      1,
      Math.ceil(cap.readQps / RATE.cacheNodeReadQps),
    );
    lines.push({
      component: 'Cache',
      monthlyUsd: cacheNodes * RATE.cacheNodeMo,
      basis: `${cacheNodes} node(s) × $${RATE.cacheNodeMo} (peak read ${Math.round(cap.readQps)} req/s ÷ ~${RATE.cacheNodeReadQps}/s each)`,
    });
  }

  // --- Object storage ---
  if (has(arch, 'object-storage')) {
    lines.push({
      component: 'Object storage',
      monthlyUsd: storageGb * RATE.objStorageGbMo,
      basis: `${storageGb.toFixed(1)} GB × $${RATE.objStorageGbMo}/GB`,
    });
  }

  // --- Egress / CDN ---
  const cdn = has(arch, 'cdn');
  const egressRate = cdn ? RATE.egressGbCdn : RATE.egressGbDirect;
  lines.push({
    component: cdn ? 'CDN egress' : 'Network egress',
    monthlyUsd: egressGbMo * egressRate,
    basis: `${egressGbMo.toFixed(1)} GB/mo × $${egressRate}/GB${cdn ? ' (edge-cached)' : ''}`,
  });

  // --- Search ---
  if (has(arch, 'search')) {
    lines.push({
      component: 'Search cluster',
      monthlyUsd: RATE.searchBaseMo + storageGb * RATE.searchGbMo,
      basis: `$${RATE.searchBaseMo} base + ${storageGb.toFixed(1)} GB × $${RATE.searchGbMo}/GB`,
    });
  }

  // --- Streaming / queue ---
  if (has(arch, 'streaming')) {
    const shards = Math.max(
      1,
      Math.ceil(cap.writeQps / RATE.streamShardWriteQps),
    );
    lines.push({
      component: 'Streaming log',
      monthlyUsd: shards * RATE.streamShardMo,
      basis: `${shards} shard(s)/partition(s) × $${RATE.streamShardMo} (write ${Math.round(cap.writeQps)} req/s)`,
    });
  } else if (has(arch, 'queue')) {
    lines.push({
      component: 'Message queue',
      monthlyUsd: RATE.queueBaseMo,
      basis: `~$${RATE.queueBaseMo} (request-priced; small at this volume)`,
    });
  }

  // --- API gateway / mesh ---
  if (has(arch, 'api-gateway')) {
    lines.push({
      component: 'API gateway',
      monthlyUsd: RATE.gatewayBaseMo,
      basis: `~$${RATE.gatewayBaseMo} base (per-request pricing adds up at high QPS)`,
    });
  }
  if (has(arch, 'service-mesh')) {
    lines.push({
      component: 'Service mesh',
      monthlyUsd: RATE.meshBaseMo,
      basis: `~$${RATE.meshBaseMo} control-plane + sidecar overhead`,
    });
  }

  const monthlyUsd = lines.reduce((sum, l) => sum + l.monthlyUsd, 0);

  return { cloud, lines, monthlyUsd, band: toBand(monthlyUsd) };
}

function toBand(usd: number): string {
  if (usd < 100) return 'under $100/mo';
  if (usd < 1_000) return '$100s/mo';
  if (usd < 10_000) return '$1,000s/mo';
  if (usd < 100_000) return '$10,000s/mo';
  return '$100k+/mo';
}
