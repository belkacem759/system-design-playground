import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  CACHE RECOMMENDER
//  Caching is a read-side optimization; the read/write ratio and
//  the consistency requirement interact to pick a write strategy.
// ============================================================

export function recommendCache(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  // Don't over-engineer: a small, not-latency-sensitive read path usually
  // doesn't need a cache at all — Postgres + indexes is enough.
  if (sig.small && !sig.ultraLowLatency && !sig.readHeavy) {
    return {
      pick: 'Probably no cache yet',
      why: 'At low scale with relaxed latency, a well-indexed database handles reads directly. A cache adds an invalidation problem you do not yet have.',
      tradeoffs:
        'Skipping the cache means watching DB load as you grow — add one the moment a hot read path appears.',
      examples: 'MVPs, internal tools, early-stage apps.',
      alternatives: 'Add cache-aside (Redis) on the first hot read path.',
      reasons: [
        r(
          'principle',
          'Low scale + relaxed latency → a cache is premature; indexed DB reads suffice.',
        ),
      ],
      confidence: 'medium',
      capabilities: [],
    };
  }

  if (sig.writeHeavy) {
    return {
      pick: 'Minimal caching (only the hot read paths, if any)',
      why: 'Write-heavy workloads get little from read caches and pay the full invalidation cost. Cache only specific hot reads, if they exist.',
      tradeoffs:
        'Caching writes risks stale data and cache-stampede on invalidation; the hit rate may not justify the complexity.',
      examples:
        'Ingestion pipelines, logging, analytics writes, event capture.',
      alternatives:
        'Write-back (Redis) ONLY if you can tolerate a data-loss window on the un-flushed writes.',
      reasons: [
        r(
          'readWrite',
          'Write-heavy → read caches add invalidation cost for little hit-rate benefit.',
        ),
      ],
      confidence: 'high',
      capabilities: [],
    };
  }

  if (sig.ultraLowLatency && sig.large) {
    return {
      pick: 'Multi-layer: CDN (edge) + Redis (cache-aside)',
      why: 'Ultra-low latency at scale needs caching at the edge (CDN for static/semi-static) AND an in-memory app cache (Redis) for dynamic hot data — one layer is not enough.',
      tradeoffs:
        'Invalidation is now distributed across layers; risk of serving stale at the edge. Cache-aside can stampede — add TTL jitter and single-flight locks.',
      examples: 'News feeds, product pages, social timelines.',
      alternatives:
        'Write-through for the Redis layer if reads must always reflect the latest writes.',
      reasons: [
        r(
          'interaction',
          'Ultra-low latency + large scale → cache at the edge (CDN) and in-memory (Redis) together.',
        ),
      ],
      confidence: 'high',
      capabilities: ['inmemory-cache', 'cdn'],
    };
  }

  if (sig.strongConsistency) {
    return {
      pick: 'Write-through cache (Redis)',
      why: 'With a strong-consistency requirement, write to cache and DB together so the cache never serves data older than the last write.',
      tradeoffs:
        'Higher write latency (two writes); caches data that may never be read. A read cache fundamentally fights strong consistency — keep TTLs short and scope it narrowly.',
      examples: 'Inventory counts, account balances shown to users.',
      alternatives:
        'Cache-aside with a short TTL if you can tolerate brief staleness; or skip caching the strongly-consistent fields entirely.',
      reasons: [
        r(
          'consistency',
          'Strong consistency → write-through keeps cache and DB in lock-step (cache-aside would serve stale until TTL).',
        ),
        r(
          'interaction',
          'Read-leaning + strong consistency is a tension: caching helps reads but risks staleness — write-through is the compromise.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['inmemory-cache'],
    };
  }

  return {
    pick: 'Cache-aside with Redis',
    why: 'The default. The app checks the cache; on a miss it reads the DB and populates. Simple, resilient to cache failure, and ideal for read-heavy traffic.',
    tradeoffs:
      'First request per key is a cold miss; data is stale until TTL expires or you invalidate on write. Guard against stampedes with TTL jitter.',
    examples: 'Session data, user profiles, computed results, most web apps.',
    alternatives:
      'Add a CDN layer if much of the content is cacheable at the edge; write-through if staleness is unacceptable.',
    reasons: [
      r(
        'readWrite',
        'Read-leaning traffic → a read cache materially cuts DB load.',
      ),
      r(
        'principle',
        'Cache-aside is the resilient default: a cache outage degrades to DB reads rather than failing.',
      ),
    ],
    confidence: 'high',
    capabilities: ['inmemory-cache'],
  };
}
