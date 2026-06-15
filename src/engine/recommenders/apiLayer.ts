import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  API / PROXY LAYER RECOMMENDER (NEW)
//  reverse proxy -> API gateway -> service mesh, plus edge
//  functions for ultra-low-latency global logic.
// ============================================================

export function recommendApiLayer(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  if (sig.small) {
    return {
      pick: 'Reverse proxy (Nginx / Caddy) — no gateway yet',
      why: 'A single service behind a reverse proxy gets TLS termination, compression, and basic routing without the cost of a full API gateway.',
      tradeoffs:
        'No built-in auth/rate-limiting/quotas — you add those in the app. Fine until you have multiple services or external API consumers.',
      examples: 'MVPs, monoliths, internal tools.',
      alternatives:
        'Move to an API gateway once you expose APIs to third parties or split into several services.',
      reasons: [
        r(
          'principle',
          'Single service at low scale → a reverse proxy beats a gateway you don’t need yet.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['l7-lb'],
    };
  }

  // Edge functions: global ultra-low-latency, lightweight request logic.
  if (sig.ultraLowLatency && sig.large) {
    return {
      pick: 'Edge functions + API gateway',
      why: 'Global ultra-low latency wants lightweight logic (auth checks, redirects, personalization, A/B) executed at the edge near users, with a central API gateway for the heavier API surface.',
      tradeoffs:
        'Edge runtimes are constrained (limited CPU/time, no long-lived connections, cold data access); not for heavy compute or stateful work.',
      examples:
        'Global SaaS, media, commerce with worldwide users (Cloudflare Workers, Lambda@Edge).',
      alternatives:
        'A regional API gateway alone if your users are concentrated in one region.',
      reasons: [
        r(
          'interaction',
          'Ultra-low latency + large/global scale → run lightweight logic at the edge, near users.',
        ),
        r(
          'latency',
          'Latency budget is tight → avoid a round-trip to a single region for simple request logic.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['api-gateway', 'serverless', 'cdn'],
    };
  }

  // Many services + a strong team -> mesh for east-west, gateway for north-south.
  if (sig.massive && sig.strongTeam) {
    return {
      pick: 'API gateway (north-south) + service mesh (east-west)',
      why: 'At scale with many services, split concerns: an API gateway handles external traffic (auth, rate limits, versioning) while a service mesh handles service-to-service (mTLS, retries, traffic shifting, observability).',
      tradeoffs:
        'Two control planes to operate; a mesh adds sidecar overhead and real debugging complexity. Justified only with the team to run it.',
      examples: 'Large microservice platforms, multi-team orgs.',
      alternatives:
        'Gateway only (no mesh) if east-west concerns are light; library-based resilience (e.g. gRPC interceptors) instead of sidecars.',
      reasons: [
        r(
          'scale',
          'Many services at scale → separate north-south (gateway) from east-west (mesh) concerns.',
        ),
        r(
          'teamMaturity',
          'Strong ops team → a service mesh’s operational weight is affordable.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['api-gateway', 'service-mesh'],
    };
  }

  return {
    pick: 'API gateway (Kong / AWS API Gateway / Envoy)',
    why: 'Multiple services or external consumers → centralize cross-cutting concerns (auth, rate limiting, routing, versioning, quotas) at a gateway instead of duplicating them per service.',
    tradeoffs:
      'A potential bottleneck and single point of failure — make it HA. Per-request pricing on managed gateways adds up; a plain L7 LB is cheaper if you only need routing.',
    examples: 'Public APIs, B2B platforms, multi-service backends.',
    alternatives:
      'Plain L7 LB if you only need routing/TLS; add a service mesh later for east-west traffic at larger scale.',
    reasons: [
      r(
        'scale',
        'Multiple services / external consumers → centralize auth, rate limiting, and routing at a gateway.',
      ),
      ...(sig.massive && !sig.strongTeam
        ? [
            r(
              'teamMaturity',
              'Large scale but lean team → a gateway without a mesh keeps operational load manageable.',
            ),
          ]
        : []),
    ],
    confidence: 'medium',
    capabilities: ['api-gateway'],
  };
}
