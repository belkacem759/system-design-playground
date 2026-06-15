import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  SCALING RECOMMENDER
// ============================================================

export function recommendScaling(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  if (sig.small) {
    return {
      pick: 'Vertical scaling (bigger box) + keep the app stateless',
      why: 'Cheapest path early: scale up. Keep the app stateless from day one so you can scale OUT later without a rewrite.',
      tradeoffs:
        'Hard ceiling on a single machine; resizing usually means a brief restart. State must already live in DB/cache, not the instance.',
      examples: 'Early startups, internal apps.',
      alternatives:
        'A managed autoscaling PaaS to defer the scaling decision entirely.',
      reasons: [
        r(
          'principle',
          'Low scale → scale up first; horizontal infra is premature, but stay stateless to keep the door open.',
        ),
      ],
      confidence: 'medium',
      capabilities: [],
    };
  }

  // Spiky load is the strongest signal for autoscaling / serverless, regardless
  // of absolute scale.
  if (sig.spiky) {
    // Serverless fits very spiky, event-driven, bursty work — unless cost is
    // tightly constrained at sustained high volume (where per-request pricing hurts).
    const serverless = !sig.lowBudget;
    return {
      pick: serverless
        ? 'Autoscaling (stateless services + queue buffer); serverless for the spikiest paths'
        : 'Horizontal autoscaling (stateless services + queue buffer)',
      why:
        'Spiky traffic demands adding/removing instances automatically. Front the work with a queue so a burst fills the buffer instead of overwhelming downstream.' +
        (serverless
          ? ' For the most bursty, event-driven paths, serverless scales to zero between spikes.'
          : ''),
      tradeoffs:
        'Cold-start latency on scale-up; state must live outside instances (cache/DB). Serverless per-request pricing gets expensive under sustained high load.',
      examples: 'Flash sales, viral events, batch spikes, webhook storms.',
      alternatives: serverless
        ? 'Pure container autoscaling (HPA) if cold starts or per-request cost rule out functions.'
        : 'Serverless (Lambda/Cloud Run) for very spiky event-driven loads if the budget allows.',
      reasons: [
        r(
          'burstiness',
          'Spiky traffic → autoscale instances to match, with a queue to absorb the burst.',
        ),
        ...(serverless
          ? [
              r(
                'budget',
                'Budget is not tightly constrained → serverless scale-to-zero suits the spikiest, intermittent paths.',
              ),
            ]
          : [
              r(
                'budget',
                'Cost-sensitive → prefer container autoscaling over per-request serverless pricing at sustained volume.',
              ),
            ]),
      ],
      confidence: 'high',
      capabilities: serverless
        ? ['serverless', 'container-orchestration']
        : ['container-orchestration'],
    };
  }

  if (sig.massive) {
    return {
      pick: 'Horizontal scaling + sharding + multi-region',
      why: 'At massive scale you partition data (sharding), replicate across regions, and run stateless service fleets behind LBs — scaling every tier independently.',
      tradeoffs:
        'Full distributed-systems complexity: cross-shard queries, data locality, multi-region consistency, and the ops cost of all of it.',
      examples: 'Global consumer apps, large SaaS, social networks.',
      alternatives:
        'Lean on NewSQL/managed services to offload some distribution; stay single-region until latency/compliance forces multi-region.',
      reasons: [
        r(
          'scale',
          'Massive scale → partition data and run stateless fleets across regions.',
        ),
        ...(sig.strongConsistency
          ? [
              r(
                'interaction',
                'Massive + strong consistency → multi-region writes pay a latency tax (consensus across regions); pin writes to a home region where you can.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: ['container-orchestration'],
    };
  }

  return {
    pick: 'Horizontal scaling (stateless replicas behind a LB)',
    why: 'Run N identical app instances behind a load balancer; add more as load grows. State lives in the DB/cache, not the instance.',
    tradeoffs:
      'Needs a shared session/state store; the database usually becomes the next bottleneck.',
    examples: 'Most growing web apps and APIs.',
    alternatives:
      'Add read replicas + cache before sharding the database; autoscaling once load becomes spiky.',
    reasons: [
      r('scale', 'Growing load → add stateless replicas behind a LB.'),
      r(
        'principle',
        'Scale out before sharding: replicas + cache buy a lot of headroom cheaply.',
      ),
    ],
    confidence: 'high',
    capabilities: ['container-orchestration'],
  };
}
