// Shows how anyone can rerun the analysis and check they get the same answer.
// Four commands go from an empty folder to every number on this site.
// The run record lists the input checksum, package versions and settings used.
// A full rerun from scratch produced a byte-identical gene table.
// Checksums and package names get their own tint so they are easy to pick out.
"use client";

import { Fragment } from "react";
import { useStore } from "@/lib/store";

const COMMANDS = ["git clone https://github.com/EshaalB/unsleep", "cd unsleep/pipeline", "pip install -r requirements.txt", "python run_pipeline.py"];

export function Reproduce() {
  const { summary } = useStore();
  if (!summary) return null;
  const pv = summary.provenance;
  const rows: [string, string][] = [
    ["Input file MD5", pv.inputs["GSE237419_counts.txt.gz"]],
    ["Python", pv.python],
    ["Packages", Object.entries(pv.packages).map(([k, v]) => `${k} ${v}`).join(", ")],
    ["Gene annotation", `g:Profiler ${pv.gprofiler}`],
    ...Object.entries(pv.parameters).map(([k, v]) => [k.replace(/_/g, " "), String(v)] as [string, string]),
    ["Run on", pv.date],
  ];
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <div className="flex min-w-0 flex-col gap-4">
        <p className="text-base text-ink">One command downloads the raw data and redoes every step. Running it again from scratch gave a byte-identical gene table</p>
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-4 text-sm leading-relaxed text-ink shadow-soft">
          {COMMANDS.join("\n")}
        </pre>
      </div>
      <dl className="grid min-w-0 grid-cols-[auto_1fr] gap-x-6 self-start text-sm">
        {rows.map(([k, v]) => (
          <Fragment key={k}>
            <dt className="border-t border-line py-2 text-muted first-letter:uppercase">{k}</dt>
            <dd className="break-all border-t border-line py-2 font-medium text-support">{v}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}
