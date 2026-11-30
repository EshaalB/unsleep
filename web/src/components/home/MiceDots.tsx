// Shows one gene's activity in every individual mouse, one dot per mouse.
// Mice that slept sit beside mice kept awake at the same time of day.
// The short line in each column is that group's average.
// The two labs are drawn separately because they were measured separately.
// Values are normalised expression from the pipeline, never invented.
"use client";

import { scaleLinear } from "d3-scale";
import type { GeneDetail, GroupId } from "@/lib/data";

const LABS: { name: string; groups: { id: GroupId; label: string }[] }[] = [
  { name: "Front of the brain, lab A", groups: [
    { id: "HC5", label: "slept" }, { id: "SD5", label: "5 h awake" }, { id: "HC7", label: "slept" }, { id: "RS2", label: "+2 h sleep" },
  ] },
  { name: "Wider cortex, lab B", groups: [
    { id: "HC3", label: "slept" }, { id: "SD3", label: "3 h awake" }, { id: "HC6", label: "slept" }, { id: "SD6", label: "6 h awake" },
    { id: "HC12", label: "slept" }, { id: "RS6", label: "+6 h sleep" },
  ] },
];

const fill = (id: GroupId) => (id.startsWith("HC") ? "none" : id.startsWith("SD") ? "var(--accent)" : "var(--support)");

export function MiceDots({ detail }: { detail: GeneDetail | null }) {
  if (!detail) return <div className="h-64 rounded-lg bg-surface/40" aria-busy="true" />;
  return (
    <div className="flex flex-col gap-6">
      {LABS.map((lab) => {
        const all = lab.groups.flatMap((g) => detail.s[g.id] ?? []);
        if (!all.length) return <p key={lab.name} className="text-sm text-muted">{lab.name}: too few reads to measure</p>;
        const lo = Math.min(...all), hi = Math.max(...all);
        const y = scaleLinear().domain([lo - 0.1, hi + 0.1]).range([96, 8]);
        const colW = 64;
        return (
          <figure key={lab.name}>
            <figcaption className="mb-2 text-xs text-muted">{lab.name}</figcaption>
            <svg width={lab.groups.length * colW} height={128} viewBox={`0 0 ${lab.groups.length * colW} 128`} className="max-w-full" role="img"
              aria-label={`${lab.name}: activity in each mouse`}>
              {lab.groups.map((g, k) => {
                const vals = detail.s[g.id] ?? [];
                const mean = vals.reduce((a, v) => a + v, 0) / (vals.length || 1);
                const cx = k * colW + colW / 2;
                return (
                  <g key={g.id}>
                    {k % 2 === 0 && k > 0 && <line x1={k * colW} x2={k * colW} y1={4} y2={100} stroke="var(--line)" />}
                    <line x1={cx - 12} x2={cx + 12} y1={y(mean)} y2={y(mean)} stroke="var(--ink)" strokeWidth={1.5} />
                    {vals.map((v, j) => (
                      <circle key={j} cx={cx + (j - (vals.length - 1) / 2) * 5} cy={y(v)} r={3} fill={fill(g.id)}
                        stroke={g.id.startsWith("HC") ? "var(--muted)" : "none"} strokeWidth={1.25} />
                    ))}
                    <text x={cx} y={116} textAnchor="middle" className="fill-muted text-xs">{g.label}</text>
                  </g>
                );
              })}
            </svg>
          </figure>
        );
      })}
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><svg width="8" height="8" aria-hidden><circle cx="4" cy="4" r="3" fill="none" stroke="var(--muted)" /></svg>slept normally</span>
        <span className="flex items-center gap-1.5"><svg width="8" height="8" aria-hidden><circle cx="4" cy="4" r="3" fill="var(--accent)" /></svg>kept awake</span>
        <span className="flex items-center gap-1.5"><svg width="8" height="8" aria-hidden><circle cx="4" cy="4" r="3" fill="var(--support)" /></svg>awake, then slept</span>
      </p>
    </div>
  );
}
