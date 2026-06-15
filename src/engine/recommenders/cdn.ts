import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  CDN / EDGE RECOMMENDER (NEW)
//  When is an edge cache worth it, what to cache, and how to
//  invalidate. Cacheability is highest for blob/static + reads.
// ============================================================

export function recommendCdn(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  // Strongest case: read-heavy, cacheable payloads (static assets / blobs),
  // especially at scale or with a tight latency budget.
  const highlyCacheable = s.dataShape === 'blob';

  if (
    (highlyCacheable || sig.readHeavy) &&
    (sig.large || sig.ultraLowLatency)
  ) {
    return {
      pick: 'CDN in front of static/cacheable content (CloudFront / Cloud CDN / Front Door)',
      why: 'Read-heavy, cacheable content at scale benefits enormously from edge caching: serve from a PoP near the user, offload origin bandwidth, and cut latency. Cache static assets, media, and cacheable API GETs (with explicit Cache-Control).',
      tradeoffs:
        'Invalidation is the hard part. Prefer immutable, content-hashed URLs (cache-bust by changing the URL) over purge calls — purges are eventually applied and metered. Never cache per-user/private responses without Vary/scoping.',
      examples:
        'Media sites, e-commerce product pages/images, software downloads, public APIs.',
      alternatives:
        'Origin Shield / a regional cache tier if origin load (not user latency) is the main concern.',
      reasons: [
        ...(highlyCacheable
          ? [
              r(
                'dataShape',
                'Static/blob content is highly cacheable → ideal CDN payload.',
              ),
            ]
          : []),
        ...(sig.readHeavy
          ? [r('readWrite', 'Read-heavy → high cache hit ratio at the edge.')]
          : []),
        r(
          sig.ultraLowLatency ? 'latency' : 'scale',
          sig.ultraLowLatency
            ? 'Tight latency budget → serve from an edge PoP near the user.'
            : 'High scale → offload origin bandwidth to the edge.',
        ),
      ],
      confidence: 'high',
      capabilities: ['cdn'],
    };
  }

  if (sig.writeHeavy || sig.small) {
    return {
      pick: 'No CDN yet (or only for static assets)',
      why: 'Write-heavy, dynamic, or low-scale content has little cacheable surface — a CDN would mostly pass through. Still worth fronting purely-static assets (JS/CSS/images) with one cheaply.',
      tradeoffs:
        'Skipping it means origin serves all traffic — fine at low scale; revisit when read volume or geographic spread grows.',
      examples:
        'Internal apps, write-heavy pipelines, single-region low-traffic services.',
      alternatives:
        'Add a CDN for the static-asset bundle even if the dynamic API stays origin-served.',
      reasons: [
        ...(sig.writeHeavy
          ? [
              r(
                'readWrite',
                'Write-heavy/dynamic → little cacheable content for an edge cache to help with.',
              ),
            ]
          : []),
        ...(sig.small
          ? [
              r(
                'principle',
                'Low scale → origin can serve directly; a CDN is premature beyond static assets.',
              ),
            ]
          : []),
      ],
      confidence: 'medium',
      capabilities: [],
    };
  }

  return {
    pick: 'CDN for static assets; selectively cache dynamic GETs',
    why: 'Moderate read traffic: front your static bundle with a CDN and opt specific cacheable API responses in via Cache-Control. Low effort, clear latency/bandwidth win.',
    tradeoffs:
      'Be deliberate about what is cacheable; private/personalized responses must be excluded. Short TTLs + content-hashed asset URLs keep invalidation simple.',
    examples: 'Typical web apps with a mix of static and dynamic content.',
    alternatives:
      'Skip it if traffic is tiny and single-region; expand edge caching as read volume grows.',
    reasons: [
      r(
        'readWrite',
        'Read-leaning traffic → static assets and some GETs cache well at the edge.',
      ),
      r(
        'principle',
        'Start with static-asset caching; widen the cacheable surface as traffic grows.',
      ),
    ],
    confidence: 'medium',
    capabilities: ['cdn'],
  };
}
