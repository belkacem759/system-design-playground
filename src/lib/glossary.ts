import { CONCEPTS } from '../data/concepts';

// ============================================================
//  GLOSSARY LINKIFIER (pure)
//  Scans prose and wraps known concept terms so the UI can attach
//  popovers. Rules that keep it from being noisy:
//   - longest alias wins (so "eventual consistency" beats "consistency")
//   - each concept is linked only on its FIRST occurrence per string
//   - acronyms (CAP, BASE, ACID…) match case-SENSITIVELY so the word
//     "base" or "cap" in normal prose is not falsely linked
// ============================================================

export type GlossaryToken =
  | { type: 'text'; value: string }
  | { type: 'term'; conceptId: string; value: string };

interface AliasEntry {
  alias: string;
  conceptId: string;
  cased: boolean; // alias contains an uppercase letter → match exactly
}

const ENTRIES: AliasEntry[] = CONCEPTS.flatMap((c) =>
  c.aliases.map((alias) => ({
    alias,
    conceptId: c.id,
    cased: /[A-Z]/.test(alias),
  })),
).sort((a, b) => b.alias.length - a.alias.length);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// One combined matcher; ambiguous casing is resolved per-match below.
const MATCHER = new RegExp(
  `(?<![A-Za-z0-9])(?:${ENTRIES.map((e) => escapeRegex(e.alias)).join('|')})(?![A-Za-z0-9])`,
  'gi',
);

/** Resolve which concept (if any) a matched substring should link to. */
function resolve(matched: string, used: Set<string>): string | null {
  for (const e of ENTRIES) {
    if (used.has(e.conceptId)) continue;
    const hit = e.cased
      ? e.alias === matched
      : e.alias.toLowerCase() === matched.toLowerCase();
    if (hit) return e.conceptId;
  }
  return null;
}

export function linkifyConcepts(text: string): GlossaryToken[] {
  const tokens: GlossaryToken[] = [];
  const used = new Set<string>();
  let last = 0;

  MATCHER.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MATCHER.exec(text)) !== null) {
    const matched = m[0];
    const conceptId = resolve(matched, used);
    if (conceptId) {
      if (m.index > last) {
        tokens.push({ type: 'text', value: text.slice(last, m.index) });
      }
      tokens.push({ type: 'term', conceptId, value: matched });
      used.add(conceptId);
      last = m.index + matched.length;
    }
    // if not resolvable (e.g. cased mismatch / already used), leave as text
  }

  if (last < text.length) {
    tokens.push({ type: 'text', value: text.slice(last) });
  }
  return tokens;
}
