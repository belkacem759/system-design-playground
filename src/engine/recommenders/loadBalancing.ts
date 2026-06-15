import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  LOAD BALANCING RECOMMENDER
// ============================================================

export function recommendLoadBalancing(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  if (sig.small) {
    return {
      pick: 'Single instance / simple reverse proxy (Nginx)',
      why: 'Low scale does not need a fleet. Nginx as a reverse proxy handles TLS, basic routing, and gives you room to add backends later.',
      tradeoffs:
        'Single point of failure; no horizontal capacity yet. Fine for an MVP, not for an SLA.',
      examples: 'MVPs, internal tools, early-stage apps.',
      alternatives:
        'Managed PaaS (Render, Fly, App Runner) that bundles the LB for you.',
      reasons: [
        r(
          'principle',
          'Low scale → a reverse proxy is enough; a managed LB fleet is premature.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['l7-lb'],
    };
  }

  if (sig.ultraLowLatency) {
    return {
      pick: 'L4 load balancer + anycast/edge routing',
      why: 'For ultra-low latency, L4 (transport) balancing adds minimal overhead; pair it with geo/anycast routing so users hit the nearest region.',
      tradeoffs:
        'L4 can’t route on HTTP content (paths, headers) — you lose app-aware routing and need it elsewhere (gateway/mesh).',
      examples: 'Gaming, real-time trading, video, RPC backends.',
      alternatives:
        'L7 (ALB/Envoy) if path/host routing matters more than shaving microseconds.',
      reasons: [
        r(
          'latency',
          'Ultra-low latency → L4 passthrough minimizes per-connection overhead.',
        ),
        ...(sig.massive
          ? [
              r(
                'interaction',
                'Massive + low-latency → anycast/edge routing sends each user to the nearest region.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: sig.massive ? ['l4-lb', 'cdn'] : ['l4-lb'],
    };
  }

  if (sig.massive && sig.strongTeam) {
    return {
      pick: 'L7 load balancer + service mesh (Envoy/Istio)',
      why: 'At massive scale with many services, an L7 LB handles north-south traffic while a service mesh manages east-west (mTLS, retries, traffic shifting) — and a strong ops team can run it.',
      tradeoffs:
        'A mesh is significant operational complexity (control plane, sidecar overhead, debugging). Only worth it with the team to operate it.',
      examples: 'Large microservice fleets, multi-team platforms.',
      alternatives:
        'Plain L7 (ALB/Envoy) without a mesh if the service count is modest or the team is small.',
      reasons: [
        r(
          'scale',
          'Massive scale with many services → L7 routing for north-south traffic.',
        ),
        r(
          'teamMaturity',
          'Strong ops team → a service mesh for east-west (mTLS, retries, canaries) is operable.',
        ),
      ],
      confidence: 'medium',
      capabilities: ['l7-lb', 'service-mesh'],
    };
  }

  return {
    pick: 'L7 load balancer (ALB / Nginx / Envoy)',
    why: 'Application-layer balancing routes by path/host/header, terminates TLS, runs health checks, and supports sticky sessions. The default for HTTP services.',
    tradeoffs:
      'Slightly more overhead than L4; another component to scale and monitor.',
    examples:
      'Microservices behind one domain, blue-green deploys, A/B routing.',
    alternatives:
      'L4 (NLB) for raw throughput / protocol-agnostic balancing; add a mesh only when service count and team justify it.',
    reasons: [
      r(
        'scale',
        'Beyond a single box → an L7 LB spreads traffic and enables content-based routing.',
      ),
      ...(sig.massive
        ? [
            r(
              'teamMaturity',
              'Massive scale but without a strong ops team → stay on a plain L7 LB; a mesh would outrun the team.',
            ),
          ]
        : []),
    ],
    confidence: 'high',
    capabilities: ['l7-lb'],
  };
}
