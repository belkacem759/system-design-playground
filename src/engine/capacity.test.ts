import { describe, expect, it } from 'vitest';
import {
  computeCapacity,
  formatBytes,
  formatCount,
  formatQps,
} from './capacity';
import { defaultCapacity } from '../data/capacity';

describe('computeCapacity', () => {
  it('derives QPS from DAU × requests/day', () => {
    // 86,400 users × 1 req/day = exactly 1 req/s average
    const cap = computeCapacity({
      ...defaultCapacity,
      dau: 86_400,
      requestsPerUserPerDay: 1,
      peakFactor: 1,
    });
    expect(cap.avgQps).toBeCloseTo(1, 5);
    expect(cap.peakQps).toBeCloseTo(1, 5);
  });

  it('applies the peak factor', () => {
    const cap = computeCapacity({
      ...defaultCapacity,
      dau: 86_400,
      requestsPerUserPerDay: 1,
      peakFactor: 5,
    });
    expect(cap.peakQps).toBeCloseTo(5, 5);
  });

  it('splits read/write QPS by the read percentage', () => {
    const cap = computeCapacity({
      ...defaultCapacity,
      dau: 86_400,
      requestsPerUserPerDay: 10,
      peakFactor: 1,
      readWritePercent: 90,
    });
    expect(cap.readQps).toBeCloseTo(9, 5);
    expect(cap.writeQps).toBeCloseTo(1, 5);
  });

  it('storage grows with retention and replication', () => {
    const base = computeCapacity({
      ...defaultCapacity,
      retentionMonths: 1,
      replicationFactor: 1,
    });
    const more = computeCapacity({
      ...defaultCapacity,
      retentionMonths: 1,
      replicationFactor: 3,
    });
    expect(more.storageBytesYear1).toBeCloseTo(base.storageBytesYear1 * 3, 5);
  });

  it('caps year-1 storage accumulation at one year regardless of retention', () => {
    const twoYears = computeCapacity({
      ...defaultCapacity,
      retentionMonths: 24,
    });
    const tenYears = computeCapacity({
      ...defaultCapacity,
      retentionMonths: 120,
    });
    expect(twoYears.storageBytesYear1).toBeCloseTo(
      tenYears.storageBytesYear1,
      5,
    );
  });

  it('handles zero traffic without NaN', () => {
    const cap = computeCapacity({ ...defaultCapacity, dau: 0 });
    expect(cap.avgQps).toBe(0);
    expect(cap.storageBytesYear1).toBe(0);
  });
});

describe('formatters', () => {
  it('formatCount uses k/M/B', () => {
    expect(formatCount(950)).toBe('950');
    expect(formatCount(2_500)).toBe('2.5k');
    expect(formatCount(3_000_000)).toBe('3M');
    expect(formatCount(1_200_000_000)).toBe('1.2B');
  });
  it('formatBytes scales units', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
  });
  it('formatQps switches units', () => {
    expect(formatQps(2)).toBe('2/s');
    expect(formatQps(2500)).toBe('2.5k/s');
  });
});
