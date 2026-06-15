import { describe, expect, it } from 'vitest';
import { runEngine } from './index';
import { componentInternals } from './internals';
import { CONCEPT_BY_ID } from '../data/concepts';
import { defaultScenario } from '../data/scenario';
import type { ComponentKey, Scenario } from '../types';

const KEYS: ComponentKey[] = [
  'database',
  'cache',
  'messaging',
  'loadBalancing',
  'scaling',
  'apiLayer',
  'cdn',
  'search',
];

function scenario(overrides: Partial<Scenario>): Scenario {
  return { ...defaultScenario, ...overrides };
}

describe('component internals', () => {
  it('every component yields a non-empty, well-formed internal view', () => {
    const arch = runEngine(defaultScenario);
    for (const key of KEYS) {
      const view = componentInternals(defaultScenario, arch, key);
      expect(view.component).toBe(key);
      expect(view.stages.length).toBeGreaterThan(0);
      expect(view.summary.length).toBeGreaterThan(0);
      for (const st of view.stages) {
        expect(st.label.length).toBeGreaterThan(0);
        expect(st.role.length).toBeGreaterThan(0);
        expect(st.detail.length).toBeGreaterThan(0);
      }
    }
  });

  it('stage ids are unique within each component', () => {
    const arch = runEngine(defaultScenario);
    for (const key of KEYS) {
      const ids = componentInternals(defaultScenario, arch, key).stages.map(
        (s) => s.id,
      );
      expect(new Set(ids).size, key).toBe(ids.length);
    }
  });

  it('every conceptId points at a real concept', () => {
    const arch = runEngine(defaultScenario);
    for (const key of KEYS) {
      for (const st of componentInternals(defaultScenario, arch, key).stages) {
        if (st.conceptId) {
          expect(CONCEPT_BY_ID[st.conceptId], st.conceptId).toBeDefined();
        }
      }
    }
  });

  it('spiky + large traffic adds a rate limiter to the API layer', () => {
    const s = scenario({ burstiness: 90, scale: 85 });
    const arch = runEngine(s);
    const ids = componentInternals(s, arch, 'apiLayer').stages.map((x) => x.id);
    expect(ids).toContain('ratelimit');
  });

  it('steady, small API layer omits the rate limiter', () => {
    const s = scenario({ burstiness: 5, scale: 15, readWrite: 50 });
    const arch = runEngine(s);
    const ids = componentInternals(s, arch, 'apiLayer').stages.map((x) => x.id);
    expect(ids).not.toContain('ratelimit');
  });

  it('massive scale adds sharding to the database', () => {
    const s = scenario({ scale: 95 });
    const arch = runEngine(s);
    const ids = componentInternals(s, arch, 'database').stages.map((x) => x.id);
    expect(ids).toContain('shards');
  });

  it('a vector workload exposes an ANN index in search', () => {
    const s = scenario({ dataShape: 'vector' });
    const arch = runEngine(s);
    const idx = componentInternals(s, arch, 'search').stages.find(
      (x) => x.id === 'index',
    );
    expect(idx?.label).toMatch(/ANN|vector/i);
    expect(idx?.conceptId).toBe('ann');
  });
});
