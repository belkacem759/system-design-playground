import { describe, expect, it } from 'vitest';
import { scn } from '../../test/scenario';
import { recommendCache } from './cache';
import { recommendMessaging } from './messaging';
import { recommendLoadBalancing } from './loadBalancing';
import { recommendScaling } from './scaling';
import { recommendApiLayer } from './apiLayer';
import { recommendCdn } from './cdn';
import { recommendSearch } from './search';

describe('recommendCache', () => {
  it('write-heavy → minimal caching', () => {
    expect(recommendCache(scn({ readWrite: 10 })).pick).toMatch(
      /Minimal caching/,
    );
  });
  it('small + relaxed + not read-heavy → probably no cache yet', () => {
    expect(
      recommendCache(scn({ scale: 15, latency: 20, readWrite: 50 })).pick,
    ).toMatch(/no cache yet/);
  });
  it('ultra-low latency + large → multi-layer CDN + Redis', () => {
    const rec = recommendCache(scn({ latency: 90, scale: 80, readWrite: 80 }));
    expect(rec.pick).toMatch(/Multi-layer/);
    expect(rec.capabilities).toEqual(
      expect.arrayContaining(['inmemory-cache', 'cdn']),
    );
  });
  it('strong consistency (read-leaning) → write-through, notes the tension', () => {
    const rec = recommendCache(scn({ consistency: 90, readWrite: 80 }));
    expect(rec.pick).toMatch(/Write-through/);
    expect(rec.reasons.some((r) => r.dimension === 'interaction')).toBe(true);
  });
  it('default read-leaning → cache-aside', () => {
    expect(
      recommendCache(scn({ readWrite: 70, consistency: 40 })).pick,
    ).toMatch(/Cache-aside/);
  });
});

describe('recommendMessaging', () => {
  it('steady + small → maybe none', () => {
    expect(
      recommendMessaging(scn({ burstiness: 10, scale: 15, readWrite: 70 }))
        .pick,
    ).toMatch(/none yet/);
  });
  it('massive → log streaming', () => {
    expect(recommendMessaging(scn({ scale: 95 })).pick).toMatch(
      /Log-based streaming/,
    );
  });
  it('high durability + write-heavy → log (durable retention reason)', () => {
    const rec = recommendMessaging(
      scn({ durability: 90, readWrite: 20, scale: 50 }),
    );
    expect(rec.pick).toMatch(/Log-based streaming/);
    expect(rec.reasons.some((r) => r.dimension === 'durability')).toBe(true);
  });
  it('spiky (mid scale) → queue', () => {
    expect(
      recommendMessaging(
        scn({ burstiness: 80, scale: 50, readWrite: 70, durability: 40 }),
      ).pick,
    ).toMatch(/Message queue/);
  });
});

describe('recommendLoadBalancing', () => {
  it('small → reverse proxy', () => {
    expect(recommendLoadBalancing(scn({ scale: 15 })).pick).toMatch(
      /reverse proxy/,
    );
  });
  it('ultra-low latency → L4 + anycast', () => {
    expect(
      recommendLoadBalancing(scn({ latency: 90, scale: 60 })).pick,
    ).toMatch(/L4/);
  });
  it('massive + strong team → L7 + service mesh', () => {
    const rec = recommendLoadBalancing(
      scn({ scale: 95, teamMaturity: 90, latency: 40 }),
    );
    expect(rec.pick).toMatch(/service mesh/);
    expect(rec.capabilities).toContain('service-mesh');
  });
  it('massive + WEAK team → plain L7 (mesh would outrun the team)', () => {
    const rec = recommendLoadBalancing(
      scn({ scale: 95, teamMaturity: 10, latency: 40 }),
    );
    expect(rec.pick).toMatch(/L7 load balancer/);
    expect(rec.capabilities).not.toContain('service-mesh');
  });
});

describe('recommendScaling', () => {
  it('small → vertical', () => {
    expect(recommendScaling(scn({ scale: 15 })).pick).toMatch(
      /Vertical scaling/,
    );
  });
  it('spiky + budget ok → autoscaling incl. serverless', () => {
    const rec = recommendScaling(
      scn({ burstiness: 85, scale: 50, budget: 70 }),
    );
    expect(rec.capabilities).toContain('serverless');
  });
  it('spiky + cost-sensitive → autoscaling WITHOUT serverless', () => {
    const rec = recommendScaling(
      scn({ burstiness: 85, scale: 50, budget: 10 }),
    );
    expect(rec.capabilities).not.toContain('serverless');
  });
  it('massive (steady) → sharding + multi-region', () => {
    expect(recommendScaling(scn({ scale: 95, burstiness: 20 })).pick).toMatch(
      /sharding \+ multi-region/,
    );
  });
});

describe('recommendApiLayer', () => {
  it('small → reverse proxy, no gateway', () => {
    expect(recommendApiLayer(scn({ scale: 15 })).pick).toMatch(/Reverse proxy/);
  });
  it('ultra-low latency + large → edge functions', () => {
    expect(recommendApiLayer(scn({ latency: 90, scale: 80 })).pick).toMatch(
      /Edge functions/,
    );
  });
  it('massive + strong team → gateway + mesh', () => {
    const rec = recommendApiLayer(
      scn({ scale: 95, teamMaturity: 90, latency: 40 }),
    );
    expect(rec.capabilities).toEqual(
      expect.arrayContaining(['api-gateway', 'service-mesh']),
    );
  });
  it('mid scale → API gateway', () => {
    expect(
      recommendApiLayer(scn({ scale: 55, latency: 40, teamMaturity: 50 })).pick,
    ).toMatch(/API gateway/);
  });
});

describe('recommendCdn', () => {
  it('blob + large → CDN in front', () => {
    expect(recommendCdn(scn({ dataShape: 'blob', scale: 80 })).pick).toMatch(
      /CDN in front/,
    );
  });
  it('write-heavy → no CDN yet', () => {
    expect(recommendCdn(scn({ readWrite: 10, scale: 50 })).pick).toMatch(
      /No CDN yet/,
    );
  });
  it('read-heavy + large → CDN, high confidence', () => {
    const rec = recommendCdn(
      scn({ readWrite: 90, scale: 80, dataShape: 'relational' }),
    );
    expect(rec.capabilities).toContain('cdn');
    expect(rec.confidence).toBe('high');
  });
});

describe('recommendSearch', () => {
  it('small relational → Postgres FTS (do not over-engineer)', () => {
    const rec = recommendSearch(scn({ dataShape: 'relational', scale: 20 }));
    expect(rec.pick).toMatch(/Postgres full-text/);
    expect(rec.capabilities).toEqual([]);
  });
  it('large → dedicated search engine', () => {
    expect(
      recommendSearch(scn({ dataShape: 'relational', scale: 90 })).pick,
    ).toMatch(/Elasticsearch|OpenSearch/);
  });
  it('vector → vector/hybrid search', () => {
    const rec = recommendSearch(scn({ dataShape: 'vector', scale: 50 }));
    expect(rec.capabilities).toContain('vector-db');
  });
});
