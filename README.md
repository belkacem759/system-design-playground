# System Design Decision Playground

An interactive learning tool for system design. Tune a workload's characteristics
and watch the recommended architecture change — with the **why**, the **tradeoffs**,
**where it's used in the real world**, an honest **confidence** signal, and the
concrete **cloud services** for AWS / GCP / Azure.

The reasoning is the product. The UI is just a renderer over a pure decision engine.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

```bash
npm run build         # type-check (tsc --noEmit) + production build
npm run test          # run the Vitest suite once
npm run test:watch    # watch mode
npm run lint          # eslint, zero warnings allowed
npm run format        # prettier --write
```

## What it does

- **Light / dark theme** — a toggle in the header; the whole palette is CSS-variable
  tokens so both themes share one set of classes. Preference persists (localStorage)
  and is applied before first paint (no flash).
- **Slider Sandbox** — live-tune 8 workload dimensions + data shape and see all 8
  components re-recommend instantly.
- **Guided Wizard** — a step-by-step path that builds the same scenario.
- **What changed?** — when a slider crosses a threshold that flips a recommendation,
  the affected component is highlighted and the before→after is called out. This is
  the key learning moment.
- **Architecture diagram** — an SVG box-and-arrow view of the recommended pipeline.
  **Click any box to zoom inside it**: each component expands (with a zoom
  animation) into the sub-pieces that actually run there — e.g. the API gateway
  opens into TLS termination, authentication, RBAC, rate limiting, routing — each
  with a definition, what it does, and a concrete provider example for the active
  cloud. Which pieces appear is scenario-driven (a rate limiter only shows when
  traffic is spiky/large; read replicas only when read-heavy; sharding only at
  massive scale), and each conditional piece says *why it's present here*.
- **Reasoning trace** — a glass-box list of every rule that fired, in plain English.
- **Cloud toggle** — swap `agnostic → AWS / GCP / Azure` to surface concrete managed
  services, each with a short note on the catch.
- **Capacity & cost** — quantitative back-of-envelope math: enter DAU / requests /
  payload size and get peak QPS, read/write split, storage growth, egress, and a
  rough (order-of-magnitude) monthly cost with every line item's basis shown.
- **Near-threshold hints** — when a slider sits close to a rule boundary, the tool
  says so ("+2 and you hit large scale") — you see *where the cliffs are*.
- **Architecture review** — a cross-component pass that flags anti-patterns and
  mismatches no single recommender can see (over-engineering, CAP trilemmas,
  read-heavy-without-cache, tight-budget-with-premium-components, …).
- **Growth path** — holds the workload fixed and sweeps scale from MVP → 100M users,
  showing what breaks first and what to migrate to at each stage.
- **Case studies** — one-click presets (URL shortener, Twitter feed, Uber, WhatsApp,
  Netflix, e-commerce, IoT, RAG) that pre-fill the scenario and narrate the real design.
- **Share link** — the full scenario + capacity encodes into a `?d=…` URL.
- **Export** — copy the architecture + reasoning + capacity/cost as Markdown (good
  for interview notes).
- **Learn mode** — a learning layer for actually getting good, not just getting answers:
  - **Inline glossary** — concept terms (CAP, PACELC, sharding, quorum, LSM-tree…) are
    clickable wherever they appear, revealing a definition popover.
  - **Concept library** — a searchable reference with full explanations, related concepts,
    and curated resources (DDIA, papers, Wikipedia).
  - **Quiz me** — 100+ retrieval-practice questions across 12 topics (fundamentals,
    databases, storage internals, caching, messaging, scaling, LB/API, CDN, search,
    capacity, reliability, real-world scenarios). Pick a topic + length, predict each
    answer, then reveal + explain. To add questions, append to the relevant array in
    `src/data/quiz.ts`.
  - **"Go deeper"** — each recommendation card expands into the mechanism-level *why* of
    its underlying concepts, with links to read further.

## Architecture

The hard rule: **all decision logic is pure functions in `src/engine/`, with no React.**
The engine takes a `Scenario` and returns an `Architecture`. The UI only renders that
output. This keeps the logic independently unit-testable.

```
src/
  types.ts                    Shared types (Scenario, Recommendation, CapabilityTag, …)
  engine/                     ALL pure, no React, all unit-tested:
    index.ts                  runEngine(scenario) -> Architecture (+ component registry)
    helpers.ts                deriveSignals() — centralized slider thresholds + reason factory
    cloud.ts                  resolveCloudServices(capabilities, cloud)
    capacity.ts               computeCapacity(inputs) -> QPS / storage / bandwidth (+ formatters)
    cost.ts                   estimateCost(arch, capacity, cloud) -> rough monthly $ (with basis)
    thresholds.ts             nearbyThresholds(scenario) -> "you're near a cliff" hints
    review.ts                 reviewArchitecture(scenario, arch) -> cross-component findings
    timeline.ts               buildGrowthPath(scenario) -> MVP→massive evolution + diffs
    internals.ts              componentInternals(scenario, arch, key) -> the scenario-driven
                              sub-pieces inside a component (powers the diagram's zoom-in)
    recommenders/             one pure module per component (+ colocated *.test.ts)
      database · cache · messaging · loadBalancing · scaling · apiLayer · cdn · search
  data/
    cloudServices.ts          capability tag -> per-provider managed services (the knowledge base)
    concepts.ts               concept glossary KB + capability→concepts map (powers Learn mode)
    quiz.ts                   retrieval-practice question bank
    scenario.ts               default scenario, slider/data-shape metadata
    capacity.ts               default capacity inputs + field metadata
    caseStudies.ts            real-world presets (scenario + capacity + narrative)
    wizard.ts                 wizard step definitions
  store/scenarioStore.ts      Zustand store (scenario + capacity); hydrates from ?d=… link
  hooks/
    useArchitecture.ts        memoized engine run
    useWhatChanged.ts         diffs picks across scenario states for the highlight
  lib/
    exportMarkdown.ts         pure scenario+architecture(+capacity) -> Markdown
    shareUrl.ts               encode/decode state to/from a URL param (validated)
    glossary.ts               linkifyConcepts(text) -> tokens (inline glossary, pure)
  components/                 UI (RecCard, ArchitectureDiagram, CapacityPanel,
                              ReviewPanel, GrowthTimeline, ReasoningTrace, Wizard,
                              LearnView, ConceptLibrary, Quiz, Glossarized, DeepDive, …)
```

### How the engine works

1. `runEngine(scenario)` walks the `COMPONENTS` registry, calling each recommender.
2. Each recommender calls `deriveSignals(scenario)` to turn the raw 0–100 sliders into
   named, qualitative booleans (`massive`, `writeHeavy`, `strongConsistency`, …). All
   thresholds live in one place (`engine/helpers.ts`) so bands stay consistent.
3. The recommender selects a pick **based on interactions between signals** (not one
   variable at a time), and returns a `RecommenderResult`:
   - `pick / why / tradeoffs / examples / alternatives` — the prose.
   - `reasons[]` — structured, each tagged with the input that drove it. This feeds both
     the "chosen because" list on each card and the global reasoning trace.
   - `confidence` — `'high' | 'medium' | 'low'`. Set to `'low'` honestly when inputs are
     contradictory or a genuine toss-up (e.g. strong consistency + ultra-low latency +
     massive scale is a CAP/PACELC trilemma).
   - `capabilities[]` — abstract tags (e.g. `'newsql-global'`, `'object-storage'`).
4. `runEngine` resolves `capabilities` to concrete services for the active cloud via
   `resolveCloudServices`, and aggregates all `reasons` into the `trace`.

Design judgment calls are documented in code comments (search for `// `), and any cloud
service name whose currency is uncertain is flagged with `// verify:` rather than guessed.

## Adding a new recommender

1. **Write the module** in `src/engine/recommenders/yourThing.ts`:

   ```ts
   import type { RecommenderResult, Scenario } from '../../types';
   import { deriveSignals, r } from '../helpers';

   export function recommendYourThing(s: Scenario): RecommenderResult {
     const sig = deriveSignals(s);
     // ...interaction-based branching...
     return {
       pick: '…',
       why: '…',
       tradeoffs: '…',
       examples: '…',
       alternatives: '…',
       reasons: [r('scale', 'Massive scale → …')],
       confidence: 'high',
       capabilities: ['l7-lb'], // tags that exist in CapabilityTag / cloudServices.ts
     };
   }
   ```

2. **Register it** in `src/engine/index.ts` by adding to the `COMPONENTS` array
   (`key`, `label`, `icon`, `fn`). Add the new `key` to the `ComponentKey` union in
   `src/types.ts`.

3. **If it introduces a new cloud capability**, add the tag to the `CapabilityTag` union
   in `types.ts` and add an entry for it in `data/cloudServices.ts` (all three providers).

4. **Test it.** Add a colocated `yourThing.test.ts` with table-driven cases — cover the
   dimension interactions and at least one `confidence: 'low'` case if applicable.

The diagram (`ArchitectureDiagram.tsx`) and trace pick up registered components
automatically; only the diagram's box layout needs a tweak if you want a new node drawn.

## Tech

Vite · React · TypeScript (strict, incl. `noUncheckedIndexedAccess`) · Tailwind CSS ·
Zustand · Vitest + React Testing Library · ESLint + Prettier. No backend — the knowledge
base is static TypeScript data; everything runs client-side.

## A note on the recommendations

These are opinionated defaults to *learn from*, not gospel. Real systems have context these
sliders don't capture. The whole point is to make the tradeoffs explicit: read the reasoning
trace, disagree with it, and understand *why* you disagree. "It depends" is the right
instinct — this tool shows what it depends on.
