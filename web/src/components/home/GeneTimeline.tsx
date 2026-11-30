// One gene's journey across the night, measured against the baseline of normal.
// Solid line: the front of the brain (lab A). Dashed line: the wider cortex (lab B).
// Filled dots are reliable changes; hollow dots could be chance.
// The y axis is written as times up or down so it reads without knowing logarithms.
// Kept-awake and catch-up-sleep periods are marked along the bottom.
"use client";

import { scaleLinear } from "d3-scale";
import type { ContrastId } from "@/lib/data";
import { useStore } from "@/lib/store";
import { useSize } from "@/lib/useSize";

const XPOS: Record<ContrastId | "base", number> = { base: 0, sd3: 3, sd5: 5, sd6: 6, rs2: 9, rs6: 13 };
const SERIES = [
  { id: "A", name: "Front of the brain, lab A", points: ["sd5", "rs2"] as ContrastId[], dash: undefined },
  { id: "B", name: "Wider cortex, lab B", points: ["sd3", "sd6", "rs6"] as ContrastId[], dash: "5 4" },
];
const TICK: Record<ContrastId, string> = { sd3: "3 h", sd5: "5 h", sd6: "6 h", rs2: "+2 h", rs6: "+6 h" };

const times = (v: number) => (v === 0 ? "normal" : `${Math.pow(2, Math.abs(v)).toFixed(1)}× ${v > 0 ? "up" : "down"}`);

export function GeneTimeline({ gene }: { gene: number }) {
  const { genes, thresholds } = useStore();
  const [ref, { w }] = useSize<HTMLDivElement>();
  if (!genes) return null;
  const H = 220;
  const m = { l: 72, r: 12, t: 12, b: 44 };
  const vals = (Object.keys(TICK) as ContrastId[]).map((c) => genes.lfc[c][gene]).filter((v) => !Number.isNaN(v));
  const yMax = Math.max(1, ...vals.map(Math.abs)) * 1.15;
  const x = scaleLinear().domain([0, 13]).range([m.l, Math.max(m.l + 10, w - m.r)]);
  const y = scaleLinear().domain([-yMax, yMax]).range([H - m.b, m.t]);
  const cut = -Math.log10(thresholds.alpha);
  const split = x(7.5);

  return (
    <div ref={ref} className="w-full">
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={`Change in ${genes.symbol[gene]} compared with mice that slept normally`}>
          {[y.domain()[1] * 0.8, y.domain()[0] * 0.8].map((v) => (
            <text key={v} x={m.l - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-xs">{times(v)}</text>
          ))}
          <line x1={m.l} x2={x(13)} y1={y(0)} y2={y(0)} stroke="var(--support)" strokeWidth={1.5} />
          <text x={m.l - 8} y={y(0) + 4} textAnchor="end" className="fill-support text-xs">normal</text>
          <line x1={split} x2={split} y1={m.t} y2={H - m.b + 8} stroke="var(--line)" />
          <text x={m.l} y={H - 6} className="fill-muted text-xs">kept awake</text>
          <text x={split + 8} y={H - 6} className="fill-muted text-xs">catch-up sleep</text>
          {(Object.keys(TICK) as ContrastId[]).map((c) => (
            <text key={c} x={x(XPOS[c])} y={H - m.b + 20} textAnchor="middle" className="fill-muted text-xs">{TICK[c]}</text>
          ))}
          {SERIES.map((s) => {
            const pts = [{ c: "base" as const, v: 0, sig: false }, ...s.points.map((c) => ({ c, v: genes.lfc[c][gene], sig: genes.nlp[c][gene] > cut }))].filter((p) => !Number.isNaN(p.v));
            return (
              <g key={s.id}>
                <polyline fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray={s.dash} opacity={s.dash ? 0.6 : 1}
                  points={pts.map((p) => `${x(XPOS[p.c])},${y(p.v)}`).join(" ")} />
                {pts.slice(1).map((p) => (
                  <circle key={p.c} cx={x(XPOS[p.c])} cy={y(p.v)} r={4.5} strokeWidth={1.5} stroke="var(--ink)" fill={p.sig ? "var(--ink)" : "var(--canvas)"} opacity={s.dash ? 0.7 : 1} />
                ))}
              </g>
            );
          })}
        </svg>
      )}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        {SERIES.map((s) => (
          <span key={s.id} className="flex items-center gap-2">
            <svg width="20" height="6" aria-hidden><line x1="0" x2="20" y1="3" y2="3" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray={s.dash} /></svg>
            {s.name}
          </span>
        ))}
        <span className="flex items-center gap-2">
          <svg width="10" height="10" aria-hidden><circle cx="5" cy="5" r="4" fill="var(--ink)" /></svg>reliable change
          <svg width="10" height="10" aria-hidden><circle cx="5" cy="5" r="4" fill="none" stroke="var(--ink)" /></svg>could be chance
        </span>
      </div>
    </div>
  );
}
