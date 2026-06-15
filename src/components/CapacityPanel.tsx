import { useMemo } from 'react';
import type { Architecture, CapacityInputs, Cloud } from '../types';
import { computeCapacity, formatBytes, formatQps } from '../engine/capacity';
import { estimateCost } from '../engine/cost';

function Metric({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-md border border-line bg-panel2 p-3">
      <div className="font-mono text-[9.5px] uppercase tracking-wider text-dim">
        {label}
      </div>
      <div className="mt-1 font-mono text-lg font-bold text-ink">{value}</div>
      {sub && <div className="text-[10.5px] text-dim">{sub}</div>}
    </div>
  );
}

export function CapacityPanel({
  arch,
  capacity,
  cloud,
}: {
  arch: Architecture;
  capacity: CapacityInputs;
  cloud: Cloud;
}) {
  const cap = useMemo(() => computeCapacity(capacity), [capacity]);
  const cost = useMemo(
    () => estimateCost(arch, cap, cloud),
    [arch, cap, cloud],
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 font-mono text-[10.5px] uppercase tracking-[2px] text-dim">
          Back-of-envelope capacity
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Metric
            label="Peak QPS"
            value={formatQps(cap.peakQps)}
            sub={`avg ${formatQps(cap.avgQps)}`}
          />
          <Metric label="Read QPS (peak)" value={formatQps(cap.readQps)} />
          <Metric label="Write QPS (peak)" value={formatQps(cap.writeQps)} />
          <Metric
            label="Ingest / day"
            value={formatBytes(cap.ingestBytesPerDay)}
            sub="new data written"
          />
          <Metric
            label="Storage (year 1)"
            value={formatBytes(cap.storageBytesYear1)}
            sub="retained × replicated"
          />
          <Metric
            label="Egress / month"
            value={formatBytes(cap.egressBytesPerMonth)}
            sub="read bandwidth"
          />
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <div className="font-mono text-[10.5px] uppercase tracking-[2px] text-dim">
            Rough monthly cost — {cost.band}
          </div>
          <div className="font-mono text-sm font-bold text-accent">
            ≈ ${Math.round(cost.monthlyUsd).toLocaleString()}/mo
          </div>
        </div>
        <div className="overflow-hidden rounded-md border border-line">
          {cost.lines.map((line, i) => (
            <div
              key={i}
              className="flex items-start justify-between gap-3 border-b border-line bg-panel2 px-3 py-2 last:border-b-0"
            >
              <div className="min-w-0">
                <div className="font-mono text-[12px] text-ink">
                  {line.component}
                </div>
                <div className="text-[10.5px] leading-snug text-dim">
                  {line.basis}
                </div>
              </div>
              <div className="shrink-0 font-mono text-[12px] text-accent2">
                ${Math.round(line.monthlyUsd).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-dim">
          Order-of-magnitude only — coarse public-cloud rates,
          provider-independent. The point is where the money goes and how it
          scales, not an invoice.
        </p>
      </div>
    </div>
  );
}
