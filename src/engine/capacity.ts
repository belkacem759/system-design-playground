import type { CapacityEstimate, CapacityInputs } from '../types';

// ============================================================
//  CAPACITY ENGINE — back-of-envelope math.
//  Pure: CapacityInputs -> CapacityEstimate. This is the kind of
//  estimation a system-design interview (and a real design doc)
//  actually runs. Numbers are approximate by nature.
// ============================================================

const SECONDS_PER_DAY = 86_400;
const DAYS_PER_MONTH = 30;
const BYTES_PER_KB = 1024;

export function computeCapacity(input: CapacityInputs): CapacityEstimate {
  const readFraction = clamp01(input.readWritePercent / 100);
  const writeFraction = 1 - readFraction;

  const totalReqPerDay =
    Math.max(0, input.dau) * Math.max(0, input.requestsPerUserPerDay);
  const avgQps = totalReqPerDay / SECONDS_PER_DAY;
  const peakQps = avgQps * Math.max(1, input.peakFactor);
  const readQps = peakQps * readFraction;
  const writeQps = peakQps * writeFraction;

  const writesPerDay = totalReqPerDay * writeFraction;
  const readsPerDay = totalReqPerDay * readFraction;
  const payloadBytes = Math.max(0, input.avgPayloadKB) * BYTES_PER_KB;

  const ingestBytesPerDay = writesPerDay * payloadBytes;

  // Year-1 stored bytes: accumulate up to the retention window (capped at one
  // year of accumulation), times the replication factor for HA/durability.
  const daysRetainedInYear1 = Math.min(
    Math.max(0, input.retentionMonths) * DAYS_PER_MONTH,
    365,
  );
  const storageBytesYear1 =
    ingestBytesPerDay *
    daysRetainedInYear1 *
    Math.max(1, input.replicationFactor);

  const egressBytesPerDay = readsPerDay * payloadBytes;
  const egressBytesPerMonth = egressBytesPerDay * DAYS_PER_MONTH;

  return {
    avgQps,
    peakQps,
    readQps,
    writeQps,
    ingestBytesPerDay,
    storageBytesYear1,
    egressBytesPerDay,
    egressBytesPerMonth,
  };
}

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

// ---------- presentation helpers (also pure, also tested) ----------

export function formatCount(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n >= 1_000_000_000) return `${trim(n / 1_000_000_000)}B`;
  if (n >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (n >= 1_000) return `${trim(n / 1_000)}k`;
  return `${Math.round(n)}`;
}

export function formatQps(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n >= 1000) return `${trim(n / 1000)}k/s`;
  if (n >= 10) return `${Math.round(n)}/s`;
  return `${trim(n)}/s`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const i = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  );
  const value = bytes / Math.pow(1024, i);
  return `${trim(value)} ${units[i]}`;
}

function trim(n: number): string {
  // one decimal place, but drop a trailing ".0"
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? `${r}` : r.toFixed(1);
}
