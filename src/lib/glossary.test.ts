import { describe, expect, it } from 'vitest';
import { linkifyConcepts } from './glossary';

function termIds(text: string): string[] {
  return linkifyConcepts(text)
    .filter((t) => t.type === 'term')
    .map((t) => (t.type === 'term' ? t.conceptId : ''));
}

describe('linkifyConcepts', () => {
  it('links a known lowercase term', () => {
    expect(termIds('we use sharding here')).toContain('sharding');
  });

  it('reconstructs the original text from tokens', () => {
    const text = 'NewSQL keeps ACID across nodes via consensus.';
    const joined = linkifyConcepts(text)
      .map((t) => t.value)
      .join('');
    expect(joined).toBe(text);
  });

  it('prefers the longest alias (eventual consistency, not consistency)', () => {
    const tokens = linkifyConcepts('this is eventually consistent at scale');
    const term = tokens.find((t) => t.type === 'term');
    expect(term?.type === 'term' && term.conceptId).toBe(
      'eventual-consistency',
    );
  });

  it('matches acronyms case-sensitively — "BASE" links but "base rate" does not', () => {
    expect(termIds('the BASE model')).toContain('base');
    expect(termIds('the base rate is low')).not.toContain('base');
  });

  it('links each concept only once (first occurrence)', () => {
    const ids = termIds('sharding then more sharding and sharding again');
    expect(ids.filter((id) => id === 'sharding')).toHaveLength(1);
  });

  it('returns a single text token when nothing matches', () => {
    const tokens = linkifyConcepts('the quick brown fox');
    expect(tokens).toEqual([{ type: 'text', value: 'the quick brown fox' }]);
  });
});
