import type { CapacityInputs, Cloud, DataShape, Scenario } from '../types';
import { defaultScenario } from '../data/scenario';
import { defaultCapacity } from '../data/capacity';

// ============================================================
//  SHARE URL
//  Encode the full state (scenario + capacity) into a single
//  query param so a design is a shareable link. Pure + validated:
//  a malformed link degrades to defaults rather than throwing.
// ============================================================

export const SHARE_PARAM = 'd';

export interface SharedState {
  scenario: Scenario;
  capacity: CapacityInputs;
}

const DATA_SHAPES: DataShape[] = [
  'relational',
  'document',
  'keyvalue',
  'timeseries',
  'graph',
  'blob',
  'vector',
];
const CLOUDS: Cloud[] = ['agnostic', 'aws', 'gcp', 'azure'];
const SLIDER_KEYS: (keyof Scenario)[] = [
  'readWrite',
  'scale',
  'consistency',
  'latency',
  'burstiness',
  'durability',
  'budget',
  'teamMaturity',
];

export function encodeState(
  scenario: Scenario,
  capacity: CapacityInputs,
): string {
  const json = JSON.stringify({ s: scenario, c: capacity });
  return toBase64Url(json);
}

export function decodeState(encoded: string): SharedState | null {
  try {
    const json = fromBase64Url(encoded);
    const raw = JSON.parse(json) as { s?: unknown; c?: unknown };
    const scenario = validateScenario(raw.s);
    const capacity = validateCapacity(raw.c);
    if (!scenario || !capacity) return null;
    return { scenario, capacity };
  } catch {
    return null;
  }
}

export function buildShareUrl(
  base: string,
  scenario: Scenario,
  capacity: CapacityInputs,
): string {
  const url = new URL(base);
  url.searchParams.set(SHARE_PARAM, encodeState(scenario, capacity));
  return url.toString();
}

export function readStateFromSearch(search: string): SharedState | null {
  const params = new URLSearchParams(search);
  const encoded = params.get(SHARE_PARAM);
  return encoded ? decodeState(encoded) : null;
}

// ---------- validation (defends against hand-edited / stale links) ----------

function validateScenario(v: unknown): Scenario | null {
  if (!isObject(v)) return null;
  const out: Scenario = { ...defaultScenario };
  if (
    typeof v.dataShape === 'string' &&
    DATA_SHAPES.includes(v.dataShape as DataShape)
  ) {
    out.dataShape = v.dataShape as DataShape;
  }
  if (typeof v.cloud === 'string' && CLOUDS.includes(v.cloud as Cloud)) {
    out.cloud = v.cloud as Cloud;
  }
  for (const k of SLIDER_KEYS) {
    const n = v[k];
    if (typeof n === 'number' && Number.isFinite(n)) {
      out[k] = clamp(n, 0, 100) as never;
    }
  }
  return out;
}

function validateCapacity(v: unknown): CapacityInputs | null {
  if (!isObject(v)) return null;
  const out: CapacityInputs = { ...defaultCapacity };
  for (const k of Object.keys(defaultCapacity) as (keyof CapacityInputs)[]) {
    const n = v[k];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 0) {
      out[k] = n;
    }
  }
  return out;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function toBase64Url(s: string): string {
  const b64 = btoa(unescape(encodeURIComponent(s)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(escape(atob(b64)));
}
