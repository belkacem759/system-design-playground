import { describe, expect, it } from 'vitest';
import { runEngine } from './index';
import { computeCapacity } from './capacity';
import { estimateCost } from './cost';
import { nearbyThresholds } from './thresholds';
import { reviewArchitecture } from './review';
import { buildGrowthPath } from './timeline';
import { scn } from '../test/scenario';
import { defaultCapacity } from '../data/capacity';

describe('estimateCost', () => {
  it('produces line items with a basis and a total band', () => {
    const s = scn({ dataShape: 'relational', scale: 80, cloud: 'aws' });
    const arch = runEngine(s);
    const cap = computeCapacity(defaultCapacity);
    const cost = estimateCost(arch, cap, 'aws');

    expect(cost.lines.length).toBeGreaterThan(0);
    expect(cost.lines.every((l) => l.basis.length > 0)).toBe(true);
    expect(cost.monthlyUsd).toBeGreaterThan(0);
    expect(cost.band).toMatch(/\$|under/);
  });

  it('scales up with traffic', () => {
    const s = scn({ scale: 80 });
    const arch = runEngine(s);
    const small = estimateCost(
      arch,
      computeCapacity({ ...defaultCapacity, dau: 1_000 }),
      'agnostic',
    );
    const big = estimateCost(
      arch,
      computeCapacity({ ...defaultCapacity, dau: 50_000_000 }),
      'agnostic',
    );
    expect(big.monthlyUsd).toBeGreaterThan(small.monthlyUsd);
  });

  it('charges a distributed-SQL premium for NewSQL architectures', () => {
    const newsql = runEngine(
      scn({
        dataShape: 'relational',
        consistency: 95,
        scale: 95,
        readWrite: 20,
      }),
    );
    const plain = runEngine(scn({ dataShape: 'relational', scale: 20 }));
    const cap = computeCapacity(defaultCapacity);
    const dbLine = (a: ReturnType<typeof runEngine>) =>
      estimateCost(a, cap, 'agnostic').lines.find(
        (l) => l.component === 'Database',
      )!;
    expect(dbLine(newsql).monthlyUsd).toBeGreaterThan(dbLine(plain).monthlyUsd);
  });
});

describe('nearbyThresholds', () => {
  it('flags a scale slider sitting just below a cutoff', () => {
    const hints = nearbyThresholds(scn({ scale: 58 }));
    const scaleHint = hints.find(
      (h) => h.dimension === 'scale' && h.direction === 'increase',
    );
    expect(scaleHint).toBeDefined();
    expect(scaleHint!.message).toMatch(/\+2/);
  });

  it('returns nothing when every slider is far from a boundary', () => {
    // 50 is >8 from all defined cutoffs for these dims
    const hints = nearbyThresholds(
      scn({
        scale: 50,
        readWrite: 52,
        consistency: 52,
        latency: 52,
        burstiness: 45,
        durability: 50,
        budget: 50,
        teamMaturity: 50,
      }),
    );
    expect(hints).toHaveLength(0);
  });

  it('sorts nearest-first', () => {
    const hints = nearbyThresholds(scn({ scale: 61 }), 20);
    for (let i = 1; i < hints.length; i++) {
      expect(hints[i]!.distance).toBeGreaterThanOrEqual(hints[i - 1]!.distance);
    }
  });
});

describe('reviewArchitecture', () => {
  it('flags the CAP/PACELC trilemma as critical', () => {
    const s = scn({
      dataShape: 'relational',
      consistency: 95,
      scale: 95,
      readWrite: 30,
      latency: 90,
    });
    const findings = reviewArchitecture(s, runEngine(s));
    expect(findings.some((f) => f.severity === 'critical')).toBe(true);
  });

  it('warns about heavyweight infra at small scale', () => {
    // force a streaming pick at tiny scale via high durability + write-heavy
    const s = scn({ scale: 15, durability: 95, readWrite: 15, burstiness: 70 });
    const findings = reviewArchitecture(s, runEngine(s));
    expect(findings.some((f) => /small scale|Heavyweight/i.test(f.title))).toBe(
      true,
    );
  });

  it('returns a healthy "no anti-patterns" note for a boring small app', () => {
    const s = scn({
      dataShape: 'relational',
      scale: 20,
      readWrite: 60,
      consistency: 50,
      latency: 40,
      burstiness: 20,
    });
    const findings = reviewArchitecture(s, runEngine(s));
    expect(
      findings.some((f) => /no obvious anti-patterns/i.test(f.title)),
    ).toBe(true);
  });
});

describe('buildGrowthPath', () => {
  it('returns one stage per growth step with a headline each', () => {
    const stages = buildGrowthPath(scn({ dataShape: 'relational' }));
    expect(stages.length).toBe(5);
    expect(stages.every((s) => s.headline.length > 0)).toBe(true);
  });

  it('the first stage has no changes; later stages introduce some', () => {
    const stages = buildGrowthPath(
      scn({ dataShape: 'relational', readWrite: 80, consistency: 50 }),
    );
    expect(stages[0]!.changes).toHaveLength(0);
    const totalChanges = stages.reduce((n, s) => n + s.changes.length, 0);
    expect(totalChanges).toBeGreaterThan(0);
  });
});
