import { describe, expect, it } from 'vitest';
import { CAPABILITY_CONCEPTS, CONCEPTS, CONCEPT_BY_ID } from './concepts';
import { QUIZ, QUIZ_CATEGORIES, countByCategory } from './quiz';

describe('concept knowledge base integrity', () => {
  it('every related id references a real concept', () => {
    for (const c of CONCEPTS) {
      for (const rid of c.related) {
        expect(CONCEPT_BY_ID[rid], `${c.id} → ${rid}`).toBeDefined();
      }
    }
  });

  it('every CAPABILITY_CONCEPTS id references a real concept', () => {
    for (const ids of Object.values(CAPABILITY_CONCEPTS)) {
      for (const id of ids ?? []) {
        expect(CONCEPT_BY_ID[id], id).toBeDefined();
      }
    }
  });

  it('every concept has at least one alias and a non-empty short/long', () => {
    for (const c of CONCEPTS) {
      expect(c.aliases.length).toBeGreaterThan(0);
      expect(c.short.length).toBeGreaterThan(0);
      expect(c.long.length).toBeGreaterThan(0);
    }
  });

  it('resource URLs are absolute', () => {
    for (const c of CONCEPTS) {
      for (const res of c.resources) {
        expect(res.url).toMatch(/^https?:\/\//);
      }
    }
  });
});

describe('quiz bank integrity', () => {
  it('every question has a valid correctIndex within its options', () => {
    for (const q of QUIZ) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      expect(q.explanation.length).toBeGreaterThan(0);
    }
  });

  it('question ids are unique', () => {
    const ids = QUIZ.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every question has a category that exists, and every category has questions', () => {
    const known = new Set(QUIZ_CATEGORIES.map((c) => c.id));
    for (const q of QUIZ) expect(known.has(q.category), q.id).toBe(true);
    const counts = countByCategory();
    for (const c of QUIZ_CATEGORIES) {
      expect(counts[c.id], c.id).toBeGreaterThan(0);
    }
  });

  it('has a substantial bank', () => {
    expect(QUIZ.length).toBeGreaterThanOrEqual(100);
  });
});
