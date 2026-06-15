import type { RecommenderResult, Scenario } from '../../types';
import { deriveSignals, r } from '../helpers';

// ============================================================
//  MESSAGING / STREAMING RECOMMENDER
//  Burstiness drives buffering (queues); scale + durability +
//  replay needs drive the jump to a log (Kafka).
// ============================================================

export function recommendMessaging(s: Scenario): RecommenderResult {
  const sig = deriveSignals(s);

  if (sig.steady && (sig.small || sig.growing) && !sig.writeHeavy) {
    return {
      pick: 'Maybe none yet — direct calls or a lightweight queue',
      why: 'Steady, modest traffic rarely justifies a broker. Synchronous calls plus a simple queue (SQS, BullMQ) cover background jobs without new infrastructure.',
      tradeoffs:
        'Coupling: a slow downstream service back-pressures your API. Introduce a broker when that coupling starts to hurt.',
      examples: 'Sending email, generating a PDF, light async work.',
      alternatives:
        'SQS / Redis-backed queue (BullMQ) for simple background tasks.',
      reasons: [
        r(
          'principle',
          'Steady traffic at modest scale → don’t add a broker before you feel the coupling pain.',
        ),
      ],
      confidence: 'medium',
      capabilities: [],
    };
  }

  // Log/streaming earns its keep when you need replay, many independent
  // consumers, durable event history, or very high throughput.
  if (
    sig.massive ||
    (sig.highDurability && sig.writeHeavy) ||
    (sig.writeHeavy && sig.spiky)
  ) {
    const why = sig.highDurability
      ? 'A durable, replayable event log decouples producers from many consumers, retains history, and absorbs huge write bursts. Durability matters here, and a log persists events rather than dropping them after delivery.'
      : 'High-throughput, replayable event log: decouples producers from many consumers, absorbs write bursts, and lets you reprocess history.';
    return {
      pick: 'Log-based streaming (Kafka / Kinesis / Pulsar)',
      why,
      tradeoffs:
        'Operationally heavy; ordering only within a partition; consumers track their own offsets. Overkill for a simple task queue.',
      examples:
        'Event sourcing, analytics pipelines, activity streams, log aggregation, CDC.',
      alternatives:
        'Managed Kinesis/Event Hubs to cut ops; Pulsar if you want queue + log semantics in one.',
      reasons: [
        ...(sig.massive
          ? [
              r(
                'scale',
                'Massive throughput → a partitioned log scales producers and consumers independently.',
              ),
            ]
          : []),
        ...(sig.writeHeavy && sig.spiky
          ? [
              r(
                'interaction',
                'Write-heavy + spiky → a log absorbs bursts and lets consumers catch up at their own pace.',
              ),
            ]
          : []),
        ...(sig.highDurability
          ? [
              r(
                'durability',
                'High durability → a persistent log retains events for replay rather than dropping after ack.',
              ),
            ]
          : []),
      ],
      confidence: 'high',
      capabilities: ['streaming', 'pubsub'],
    };
  }

  if (sig.spiky) {
    return {
      pick: 'Message queue (RabbitMQ / SQS)',
      why: 'A queue buffers spiky load so workers process at a steady rate — classic load-leveling and producer/consumer decoupling.',
      tradeoffs:
        'At-least-once delivery → consumers must be idempotent; not built for replay or stream processing.',
      examples: 'Order processing, image resizing, notification fan-out.',
      alternatives:
        'Kafka if you also need replay or very high throughput; RabbitMQ for complex routing (topics, RPC).',
      reasons: [
        r(
          'burstiness',
          'Spiky traffic → a queue levels the load so downstream workers aren’t overwhelmed.',
        ),
      ],
      confidence: 'high',
      capabilities: ['queue'],
    };
  }

  return {
    pick: 'Managed queue (SQS / Cloud Tasks / Service Bus)',
    why: 'Decouple services and smooth moderate async load with minimal operational burden.',
    tradeoffs:
      'Less control/throughput than self-hosted Kafka; per-message cost adds up at high volume.',
    examples: 'Webhooks, background jobs, service-to-service decoupling.',
    alternatives:
      'RabbitMQ for complex routing (topics, fan-out, RPC); a log if you later need replay.',
    reasons: [
      r(
        'principle',
        'Moderate async load → a managed queue decouples services without broker ops.',
      ),
    ],
    confidence: 'medium',
    capabilities: ['queue'],
  };
}
