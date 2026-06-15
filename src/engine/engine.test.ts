import { describe, expect, it } from 'vitest';
import { COMPONENTS, runEngine } from './index';
import { resolveCloudServices } from './cloud';
import { scn } from '../test/scenario';

describe('runEngine', () => {
  it('produces a recommendation for every registered component', () => {
    const arch = runEngine(scn());
    for (const comp of COMPONENTS) {
      expect(arch.recommendations[comp.key]).toBeDefined();
      expect(arch.recommendations[comp.key].pick.length).toBeGreaterThan(0);
    }
  });

  it('builds a non-empty reasoning trace tagged by component', () => {
    const arch = runEngine(scn());
    expect(arch.trace.length).toBeGreaterThan(0);
    expect(arch.trace[0]).toHaveProperty('component');
    expect(arch.trace[0]).toHaveProperty('reason');
    // every trace entry references a real component
    const keys = new Set(COMPONENTS.map((c) => c.key));
    expect(arch.trace.every((t) => keys.has(t.component))).toBe(true);
  });

  it('omits cloudServices when agnostic', () => {
    const arch = runEngine(scn({ cloud: 'agnostic' }));
    expect(arch.recommendations.database.cloudServices).toBeUndefined();
  });

  it('populates cloudServices for a concrete provider', () => {
    const arch = runEngine(
      scn({ cloud: 'aws', dataShape: 'relational', scale: 15 }),
    );
    const svcs = arch.recommendations.database.cloudServices;
    expect(svcs).toBeDefined();
    expect(svcs!.every((s) => s.provider === 'AWS')).toBe(true);
    expect(svcs!.some((s) => /RDS|Aurora/.test(s.service))).toBe(true);
  });
});

describe('resolveCloudServices', () => {
  it('returns undefined for agnostic', () => {
    expect(
      resolveCloudServices(['relational-managed'], 'agnostic'),
    ).toBeUndefined();
  });

  it('maps relational-managed to GCP Cloud SQL/AlloyDB', () => {
    const svcs = resolveCloudServices(['relational-managed'], 'gcp');
    expect(svcs!.some((s) => /Cloud SQL|AlloyDB/.test(s.service))).toBe(true);
  });

  it('newsql-global → Spanner on GCP', () => {
    const svcs = resolveCloudServices(['newsql-global'], 'gcp');
    expect(svcs!.some((s) => /Spanner/.test(s.service))).toBe(true);
  });

  it('de-dupes when two capabilities map to the same service', () => {
    // Azure Cosmos appears under both; ensure no duplicate service entries.
    const svcs = resolveCloudServices(['document-db', 'keyvalue-db'], 'azure')!;
    const names = svcs.map((s) => s.service);
    expect(new Set(names).size).toBe(names.length);
  });

  it('returns undefined when no capabilities map (empty capability list)', () => {
    expect(resolveCloudServices([], 'aws')).toBeUndefined();
  });
});
