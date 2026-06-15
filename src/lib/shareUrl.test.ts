import { describe, expect, it } from 'vitest';
import {
  buildShareUrl,
  decodeState,
  encodeState,
  readStateFromSearch,
} from './shareUrl';
import { scn } from '../test/scenario';
import { defaultCapacity } from '../data/capacity';

describe('shareUrl', () => {
  it('round-trips scenario + capacity', () => {
    const scenario = scn({ dataShape: 'vector', scale: 73, cloud: 'gcp' });
    const capacity = { ...defaultCapacity, dau: 1_234_567 };
    const decoded = decodeState(encodeState(scenario, capacity));
    expect(decoded).not.toBeNull();
    expect(decoded!.scenario).toEqual(scenario);
    expect(decoded!.capacity.dau).toBe(1_234_567);
  });

  it('returns null on garbage input', () => {
    expect(decodeState('not-valid-base64!!')).toBeNull();
    expect(decodeState('')).toBeNull();
  });

  it('clamps out-of-range slider values from a tampered link', () => {
    const encoded = encodeState(scn({ scale: 999 as number }), defaultCapacity);
    const decoded = decodeState(encoded);
    expect(decoded!.scenario.scale).toBe(100);
  });

  it('buildShareUrl + readStateFromSearch interop', () => {
    const scenario = scn({ scale: 42 });
    const url = buildShareUrl(
      'https://example.com/',
      scenario,
      defaultCapacity,
    );
    const search = new URL(url).search;
    const back = readStateFromSearch(search);
    expect(back!.scenario.scale).toBe(42);
  });

  it('readStateFromSearch returns null when no param present', () => {
    expect(readStateFromSearch('?foo=bar')).toBeNull();
  });
});
