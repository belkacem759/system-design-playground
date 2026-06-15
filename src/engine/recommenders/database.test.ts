import { describe, expect, it } from 'vitest';
import { recommendDatabase } from './database';
import { scn } from '../../test/scenario';

describe('recommendDatabase — data shape dominates', () => {
  it('time-series → TSDB', () => {
    expect(recommendDatabase(scn({ dataShape: 'timeseries' })).pick).toMatch(
      /Time-Series DB/,
    );
  });

  it('time-series + massive + write-heavy → wide-column / scaled TSDB', () => {
    const rec = recommendDatabase(
      scn({ dataShape: 'timeseries', scale: 95, readWrite: 10 }),
    );
    expect(rec.pick).toMatch(/Cassandra|Bigtable/);
    expect(rec.capabilities).toContain('wide-column');
  });

  it('graph → graph DB', () => {
    expect(recommendDatabase(scn({ dataShape: 'graph' })).pick).toMatch(
      /Graph DB/,
    );
  });

  it('graph at low scale drops confidence and suggests CTEs', () => {
    const rec = recommendDatabase(scn({ dataShape: 'graph', scale: 10 }));
    expect(rec.confidence).toBe('medium');
    expect(rec.alternatives).toMatch(/CTE/i);
  });

  it('blob → object storage; read-heavy adds CDN capability', () => {
    const rec = recommendDatabase(scn({ dataShape: 'blob', readWrite: 90 }));
    expect(rec.pick).toMatch(/Object Storage/);
    expect(rec.capabilities).toContain('object-storage');
    expect(rec.capabilities).toContain('cdn');
  });
});

describe('recommendDatabase — vector', () => {
  it('small corpus → pgvector (do not over-engineer)', () => {
    const rec = recommendDatabase(scn({ dataShape: 'vector', scale: 15 }));
    expect(rec.pick).toMatch(/pgvector/);
    expect(rec.reasons.some((r) => r.dimension === 'principle')).toBe(true);
  });

  it('large corpus → dedicated vector DB', () => {
    const rec = recommendDatabase(scn({ dataShape: 'vector', scale: 90 }));
    expect(rec.pick).toMatch(/Pinecone|Weaviate|Milvus|Qdrant/);
  });
});

describe('recommendDatabase — key-value', () => {
  it('durable + large → distributed durable KV, not Redis-as-primary', () => {
    const rec = recommendDatabase(
      scn({ dataShape: 'keyvalue', durability: 95, scale: 85 }),
    );
    expect(rec.pick).toMatch(/DynamoDB|Cassandra/);
    expect(rec.capabilities).toContain('keyvalue-db');
  });

  it('ultra-low latency → distributed KV', () => {
    const rec = recommendDatabase(
      scn({ dataShape: 'keyvalue', latency: 90, durability: 20 }),
    );
    expect(rec.pick).toMatch(/Distributed KV/);
  });

  it('small + high durability → Redis fallback flagged low confidence', () => {
    const rec = recommendDatabase(
      scn({ dataShape: 'keyvalue', scale: 10, latency: 20, durability: 95 }),
    );
    expect(rec.pick).toMatch(/Redis/);
    expect(rec.confidence).toBe('low');
  });
});

describe('recommendDatabase — document', () => {
  it('strong consistency → Postgres JSONB', () => {
    const rec = recommendDatabase(
      scn({ dataShape: 'document', consistency: 90 }),
    );
    expect(rec.pick).toMatch(/JSONB/);
    expect(rec.capabilities).toContain('relational-managed');
  });

  it('eventual ok → MongoDB', () => {
    const rec = recommendDatabase(
      scn({ dataShape: 'document', consistency: 20 }),
    );
    expect(rec.pick).toMatch(/MongoDB/);
    expect(rec.capabilities).toContain('document-db');
  });
});

describe('recommendDatabase — relational interactions (the headline cases)', () => {
  it('strong consistency + massive scale → NewSQL, names CAP', () => {
    const rec = recommendDatabase(
      scn({
        dataShape: 'relational',
        consistency: 95,
        scale: 95,
        readWrite: 30,
      }),
    );
    expect(rec.pick).toMatch(/NewSQL|distributed SQL/);
    expect(rec.why).toMatch(/CAP|PACELC/);
    expect(rec.reasons.some((r) => r.dimension === 'interaction')).toBe(true);
  });

  it('strong consistency + large + write-heavy → NewSQL', () => {
    const rec = recommendDatabase(
      scn({
        dataShape: 'relational',
        consistency: 90,
        scale: 70,
        readWrite: 20,
      }),
    );
    expect(rec.pick).toMatch(/NewSQL|distributed SQL/);
  });

  it('strong consistency + massive + ultra-low latency → confidence LOW (CAP/PACELC trilemma)', () => {
    const rec = recommendDatabase(
      scn({
        dataShape: 'relational',
        consistency: 95,
        scale: 95,
        readWrite: 30,
        latency: 90,
      }),
    );
    expect(rec.confidence).toBe('low');
    expect(rec.reasons.some((r) => r.dimension === 'latency')).toBe(true);
  });

  it('weak team + NewSQL case → prefers managed, notes team maturity', () => {
    const rec = recommendDatabase(
      scn({
        dataShape: 'relational',
        consistency: 95,
        scale: 95,
        readWrite: 30,
        teamMaturity: 10,
      }),
    );
    expect(rec.reasons.some((r) => r.dimension === 'teamMaturity')).toBe(true);
  });

  it('massive + write-heavy WITHOUT strong consistency → sharded/NewSQL, not the CP branch', () => {
    const rec = recommendDatabase(
      scn({
        dataShape: 'relational',
        consistency: 30,
        scale: 95,
        readWrite: 15,
      }),
    );
    expect(rec.pick).toMatch(/Sharded Postgres|NewSQL/);
    expect(rec.confidence).toBe('medium');
  });

  it('large + read-heavy → Postgres + read replicas', () => {
    const rec = recommendDatabase(
      scn({
        dataShape: 'relational',
        scale: 75,
        readWrite: 90,
        consistency: 40,
      }),
    );
    expect(rec.pick).toMatch(/read replicas/);
  });

  it('small scale → single Postgres, do-not-over-engineer principle', () => {
    const rec = recommendDatabase(scn({ dataShape: 'relational', scale: 15 }));
    expect(rec.pick).toMatch(/PostgreSQL \(single primary\)/);
    expect(rec.reasons.some((r) => r.dimension === 'principle')).toBe(true);
  });

  it('low budget at small scale surfaces a budget reason', () => {
    const rec = recommendDatabase(
      scn({ dataShape: 'relational', scale: 15, budget: 10 }),
    );
    expect(rec.reasons.some((r) => r.dimension === 'budget')).toBe(true);
  });
});
