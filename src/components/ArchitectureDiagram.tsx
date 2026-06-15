import { useState } from 'react';
import type { Architecture, ComponentKey, Scenario } from '../types';
import { COMPONENT_META } from '../engine';
import { componentInternals } from '../engine/internals';
import { ComponentDetail } from './ComponentDetail';

// Lightweight hand-rolled SVG box-and-arrow diagram (no chart lib dependency).
// Pipeline: Client -> CDN -> LB -> API layer -> App(Scaling); App fans out to
// the backing services (Cache / Database / Search / Messaging).
//
// Clicking any component box zooms into its scenario-driven internals.

const VB_W = 820;
const VB_H = 470;
const H = 50;
const COL_X = 330;
const COL_W = 160;
const BACK_ROW = 392;
const BACK_W = 170;

// One layout entry per clickable component. Used for both rendering and to
// anchor the zoom animation's transform-origin to the clicked box.
const LAYOUT: Record<ComponentKey, { x: number; y: number; w: number }> = {
  cdn: { x: COL_X, y: 84, w: COL_W },
  loadBalancing: { x: COL_X, y: 156, w: COL_W },
  apiLayer: { x: COL_X, y: 228, w: COL_W },
  scaling: { x: COL_X, y: 300, w: COL_W },
  cache: { x: 24, y: BACK_ROW, w: BACK_W },
  database: { x: 218, y: BACK_ROW, w: BACK_W },
  search: { x: 412, y: BACK_ROW, w: BACK_W },
  messaging: { x: 606, y: BACK_ROW, w: BACK_W },
};

const PIPELINE: ComponentKey[] = [
  'cdn',
  'loadBalancing',
  'apiLayer',
  'scaling',
];
const BACKING: ComponentKey[] = ['cache', 'database', 'search', 'messaging'];

const appCenterX = COL_X + COL_W / 2;
const appBottom = LAYOUT.scaling.y + H;

function centerPct(key: ComponentKey): { x: number; y: number } {
  const b = LAYOUT[key];
  return { x: ((b.x + b.w / 2) / VB_W) * 100, y: ((b.y + H / 2) / VB_H) * 100 };
}

/** Trim a verbose pick to something that fits in a box. */
function shorten(pick: string): string {
  const head = (pick.split(/\s*[(/]/)[0] ?? pick).trim();
  return head.length > 26 ? head.slice(0, 25) + '…' : head;
}

interface BoxProps {
  x: number;
  y: number;
  w: number;
  label: string;
  pick: string;
  highlighted?: boolean;
  onOpen?: () => void;
}

function Box({ x, y, w, label, pick, highlighted, onOpen }: BoxProps) {
  const interactive = !!onOpen;
  return (
    <g
      onClick={onOpen}
      onKeyDown={
        onOpen
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      tabIndex={interactive ? 0 : undefined}
      className={
        interactive ? 'group cursor-zoom-in focus:outline-none' : undefined
      }
      aria-label={interactive ? `Look inside ${label}` : undefined}
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={H}
        rx={6}
        className={
          highlighted
            ? 'fill-panel2 stroke-accent'
            : 'fill-panel2 stroke-line group-hover:stroke-accent group-focus:stroke-accent'
        }
        strokeWidth={highlighted ? 2 : 1}
      />
      <text
        x={x + w / 2}
        y={y + 19}
        textAnchor="middle"
        className="fill-dim font-mono"
        style={{ fontSize: 9, letterSpacing: 1, textTransform: 'uppercase' }}
      >
        {label}
      </text>
      <text
        x={x + w / 2}
        y={y + 36}
        textAnchor="middle"
        className="fill-ink"
        style={{ fontSize: 11.5, fontWeight: 600 }}
      >
        {shorten(pick)}
      </text>
      {interactive && (
        <text
          x={x + w - 8}
          y={y + 14}
          textAnchor="end"
          className="fill-dim opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100"
          style={{ fontSize: 11 }}
        >
          ⤢
        </text>
      )}
    </g>
  );
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      className="stroke-line"
      strokeWidth={1.5}
      markerEnd="url(#arrowhead)"
    />
  );
}

export function ArchitectureDiagram({
  scenario,
  arch,
  highlighted,
}: {
  scenario: Scenario;
  arch: Architecture;
  highlighted?: Set<ComponentKey>;
}) {
  const pick = (k: ComponentKey) => arch.recommendations[k].pick;
  const hl = (k: ComponentKey) => highlighted?.has(k);

  const [focused, setFocused] = useState<ComponentKey | null>(null);
  const [closing, setClosing] = useState(false);

  function open(key: ComponentKey) {
    setClosing(false);
    setFocused(key);
  }
  function close() {
    setClosing(true);
    setTimeout(() => {
      setFocused(null);
      setClosing(false);
    }, 200);
  }

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="w-full"
        role="img"
        aria-label="Architecture diagram of the recommended components"
      >
        <defs>
          <marker
            id="arrowhead"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L6,3 L0,6 Z" className="fill-line" />
          </marker>
        </defs>

        {/* Client */}
        <Box x={COL_X} y={12} w={COL_W} label="Client" pick="Browser / app" />
        <Arrow x1={appCenterX} y1={62} x2={appCenterX} y2={LAYOUT.cdn.y} />

        {/* pipeline */}
        {PIPELINE.map((key, i) => {
          const b = LAYOUT[key];
          const next = PIPELINE[i + 1];
          return (
            <g key={key}>
              <Box
                x={b.x}
                y={b.y}
                w={b.w}
                label={COMPONENT_META[key].label}
                pick={pick(key)}
                highlighted={hl(key)}
                onOpen={() => open(key)}
              />
              {next && (
                <Arrow
                  x1={appCenterX}
                  y1={b.y + H}
                  x2={appCenterX}
                  y2={LAYOUT[next].y}
                />
              )}
            </g>
          );
        })}

        {/* fan-out from app to backing services */}
        {BACKING.map((key) => {
          const b = LAYOUT[key];
          const bx = b.x + b.w / 2;
          return (
            <g key={key}>
              <Arrow x1={appCenterX} y1={appBottom} x2={bx} y2={BACK_ROW} />
              <Box
                x={b.x}
                y={b.y}
                w={b.w}
                label={COMPONENT_META[key].label}
                pick={pick(key)}
                highlighted={hl(key)}
                onOpen={() => open(key)}
              />
            </g>
          );
        })}
      </svg>

      {focused && (
        <ComponentDetail
          view={componentInternals(scenario, arch, focused)}
          cloud={scenario.cloud}
          originPct={centerPct(focused)}
          closing={closing}
          onClose={close}
        />
      )}
    </div>
  );
}
