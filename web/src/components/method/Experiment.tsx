// The experiment behind the data: who was kept awake, for how long, and who they are compared with.
// Every treated group has control mice that slept normally, sampled at the same clock time.
// Each mouse is drawn as a dot so group sizes are visible at a glance.
// The two labs are shown apart because their samples were sequenced separately.
// Also notes why the second dataset from the original plan was not used.
"use client";

import type { GroupId } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Reveal } from "../ui/Reveal";

const LABS: { name: string; rows: { label: string; ctrl: GroupId; trt: GroupId; kind: "awake" | "sleep" }[] }[] = [
  { name: "Lab A, front of the brain", rows: [
    { label: "5 h awake", ctrl: "HC5", trt: "SD5", kind: "awake" },
    { label: "5 h awake, then 2 h sleep", ctrl: "HC7", trt: "RS2", kind: "sleep" },
  ] },
  { name: "Lab B, wider cortex", rows: [
    { label: "3 h awake", ctrl: "HC3", trt: "SD3", kind: "awake" },
    { label: "6 h awake", ctrl: "HC6", trt: "SD6", kind: "awake" },
    { label: "6 h awake, then 6 h sleep", ctrl: "HC12", trt: "RS6", kind: "sleep" },
  ] },
];

function Mice({ n, fill }: { n: number; fill: string | null }) {
  return (
    <span className="inline-flex gap-1" aria-label={`${n} mice`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="size-2 rounded-full" style={fill ? { background: fill } : { boxShadow: "inset 0 0 0 1.5px var(--muted)" }} />
      ))}
    </span>
  );
}

export function Experiment() {
  const { summary } = useStore();
  if (!summary) return null;
  const n = summary.groups;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
      <div className="flex flex-col gap-4 text-base leading-relaxed text-muted">
        <p>42 brain samples from adult male mice, taken from a public gene-activity library (NCBI GEO, dataset GSE237419). Some were kept awake, some were then allowed to sleep, and each group has control mice that slept normally</p>
        <p>Controls were sampled at the same clock time as the group they are compared with, because many genes rise and fall on a daily clock</p>
        <Reveal label="Show the details">
          Bulk RNA-seq, Salmon gene-level counts. The dataset combines two experiments sequenced separately, so each is analysed on its own. The bulk samples in GSE211088 turned out to be the same animals as the 5 h groups here (correlation {summary.gse211088_overlap_r}), so that dataset is not used as independent confirmation; lab B serves that role instead
        </Reveal>
      </div>
      <div className="flex flex-col gap-6">
        {LABS.map((lab) => (
          <table key={lab.name} className="w-full text-sm">
            <caption className="mb-2 text-left text-xs text-muted">{lab.name}</caption>
            <thead className="sr-only"><tr><th>Condition</th><th>Slept normally</th><th>Treated</th></tr></thead>
            <tbody>
              {lab.rows.map((r) => (
                <tr key={r.trt} className="border-t border-line">
                  <td className="py-2.5 pr-4 text-ink">{r.label}</td>
                  <td className="py-2.5 pr-4"><Mice n={n[r.ctrl]} fill={null} /></td>
                  <td className="py-2.5"><Mice n={n[r.trt]} fill={r.kind === "awake" ? "var(--accent)" : "var(--support)"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1.5"><Mice n={1} fill={null} />slept normally</span>
          <span className="flex items-center gap-1.5"><Mice n={1} fill="var(--accent)" />kept awake</span>
          <span className="flex items-center gap-1.5"><Mice n={1} fill="var(--support)" />awake, then slept</span>
        </p>
      </div>
    </div>
  );
}
