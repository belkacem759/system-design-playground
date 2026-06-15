import { useState } from 'react';
import {
  QUIZ,
  QUIZ_CATEGORIES,
  countByCategory,
  type QuizCategory,
  type QuizQuestion,
} from '../data/quiz';
import { Glossarized } from './Glossarized';

type Phase = 'config' | 'running' | 'done';
type CategoryFilter = QuizCategory | 'all';
type Length = 10 | 25 | 'all';

// Fisher-Yates shuffle (Math.random is fine in a React component).
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const CATEGORY_LABEL: Record<QuizCategory, string> = Object.fromEntries(
  QUIZ_CATEGORIES.map((c) => [c.id, c.label]),
) as Record<QuizCategory, string>;

// Retrieval practice: pick a topic, predict each answer, then reveal + explain.
export function Quiz() {
  const counts = countByCategory();
  const total = QUIZ.length;

  const [phase, setPhase] = useState<Phase>('config');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [length, setLength] = useState<Length>(10);

  const [session, setSession] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const poolSize = category === 'all' ? total : counts[category];

  function start() {
    const pool =
      category === 'all' ? QUIZ : QUIZ.filter((q) => q.category === category);
    const take = length === 'all' ? pool.length : Math.min(length, pool.length);
    setSession(shuffle(pool).slice(0, take));
    setIndex(0);
    setSelected(null);
    setScore(0);
    setPhase('running');
  }

  function choose(i: number) {
    if (selected !== null) return;
    setSelected(i);
    if (i === session[index]!.correctIndex) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 < session.length) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      setPhase('done');
    }
  }

  // ---------- config ----------
  if (phase === 'config') {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="mb-1 text-center font-mono text-[11px] tracking-[2px] text-dim">
          QUIZ ME — TEST YOUR KNOWLEDGE
        </div>
        <p className="mb-5 text-center text-[13px] text-dim">
          {total} questions across {QUIZ_CATEGORIES.length} topics. Pick one or
          go mixed.
        </p>

        <div className="mb-2 font-mono text-[10.5px] uppercase tracking-wider text-dim">
          topic
        </div>
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <CategoryChip
            active={category === 'all'}
            label="Mixed (all)"
            count={total}
            onClick={() => setCategory('all')}
          />
          {QUIZ_CATEGORIES.map((c) => (
            <CategoryChip
              key={c.id}
              active={category === c.id}
              label={c.label}
              count={counts[c.id]}
              onClick={() => setCategory(c.id)}
            />
          ))}
        </div>

        <div className="mb-2 font-mono text-[10.5px] uppercase tracking-wider text-dim">
          length
        </div>
        <div className="mb-6 flex gap-2">
          {([10, 25, 'all'] as Length[]).map((l) => {
            const n = l === 'all' ? poolSize : Math.min(l, poolSize);
            const disabled = l !== 'all' && poolSize <= (l === 10 ? 0 : 10);
            return (
              <button
                key={String(l)}
                onClick={() => setLength(l)}
                disabled={disabled}
                className={`rounded-md border px-3 py-1.5 font-mono text-xs transition-colors disabled:opacity-40 ${
                  length === l
                    ? 'border-accent bg-accent font-bold text-bg'
                    : 'border-line bg-panel2 text-dim hover:text-ink'
                }`}
              >
                {l === 'all' ? `All (${poolSize})` : `${n} questions`}
              </button>
            );
          })}
        </div>

        <button
          onClick={start}
          className="w-full rounded-lg border border-accent bg-accent py-2.5 font-mono text-sm font-bold text-bg transition-opacity hover:opacity-90"
        >
          Start quiz →
        </button>
      </div>
    );
  }

  // ---------- done ----------
  if (phase === 'done') {
    const pct = session.length ? Math.round((score / session.length) * 100) : 0;
    return (
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-2 font-mono text-[11px] tracking-[2px] text-dim">
          QUIZ COMPLETE
        </div>
        <div className="mb-2 font-mono text-3xl font-bold text-accent">
          {score} / {session.length}
        </div>
        <p className="mb-5 text-[13px] text-dim">
          {pct >= 80
            ? 'Strong — you can defend these tradeoffs. Now go build one.'
            : pct >= 50
              ? 'Solid start. Review the misses and read the linked sources.'
              : 'Early days — read the explanations, then run it again.'}
        </p>
        <div className="flex justify-center gap-2">
          <button
            onClick={start}
            className="rounded border border-line bg-panel2 px-4 py-2 font-mono text-xs text-ink hover:border-accent"
          >
            ↺ same topic again
          </button>
          <button
            onClick={() => setPhase('config')}
            className="rounded border border-line bg-panel2 px-4 py-2 font-mono text-xs text-ink hover:border-accent"
          >
            ← change topic
          </button>
        </div>
      </div>
    );
  }

  // ---------- running ----------
  const q = session[index]!;
  const answered = selected !== null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex gap-1" aria-hidden>
        {session.map((_, i) => (
          <div
            key={i}
            className={`h-[3px] flex-1 rounded ${
              i < index ? 'bg-accent' : i === index ? 'bg-accent2' : 'bg-line'
            }`}
          />
        ))}
      </div>

      <div className="mb-3 flex items-center justify-between font-mono text-[11px] tracking-[2px] text-dim">
        <span>
          QUESTION {index + 1} / {session.length}
        </span>
        <span className="rounded bg-panel px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider text-accent3">
          {CATEGORY_LABEL[q.category]}
        </span>
        <span>score {score}</span>
      </div>

      <h2 className="mb-4 font-mono text-lg font-bold leading-snug text-ink">
        {q.prompt}
      </h2>

      <div className="flex flex-col gap-2">
        {q.options.map((opt, i) => {
          const isCorrect = i === q.correctIndex;
          const isChosen = i === selected;
          let cls = 'border-line bg-panel hover:border-dim';
          if (answered) {
            if (isCorrect) cls = 'border-accent bg-accent/10';
            else if (isChosen) cls = 'border-danger bg-danger/10';
            else cls = 'border-line bg-panel opacity-60';
          }
          return (
            <button
              key={i}
              onClick={() => choose(i)}
              disabled={answered}
              className={`rounded-lg border p-3 text-left text-[13.5px] text-ink transition-colors ${cls}`}
            >
              <span className="mr-2 font-mono text-dim">
                {String.fromCharCode(65 + i)}
              </span>
              {opt}
              {answered && isCorrect && (
                <span className="ml-2 font-mono text-[11px] text-accent">
                  ✓ correct
                </span>
              )}
              {answered && isChosen && !isCorrect && (
                <span className="ml-2 font-mono text-[11px] text-danger">
                  ✕ your pick
                </span>
              )}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="mt-4 rounded-md border border-line bg-panel2 p-3.5">
          <div className="mb-1 font-mono text-[9.5px] uppercase tracking-wider text-accent">
            why
          </div>
          <p className="text-[13px] leading-relaxed text-dim">
            <Glossarized text={q.explanation} />
          </p>
          <button
            onClick={next}
            className="mt-3 rounded border border-line bg-panel px-4 py-1.5 font-mono text-xs text-ink hover:border-accent hover:text-accent"
          >
            {index + 1 < session.length ? 'next →' : 'see score'}
          </button>
        </div>
      )}
    </div>
  );
}

function CategoryChip({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left font-mono text-[12px] transition-colors ${
        active
          ? 'border-accent bg-accent/10 text-ink'
          : 'border-line bg-panel2 text-dim hover:border-dim hover:text-ink'
      }`}
    >
      <span>{label}</span>
      <span className="text-[10px] text-accent3">{count}</span>
    </button>
  );
}
