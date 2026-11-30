// First finding: how much sleep loss changes, and whether a second lab agrees.
// Bars show the share of genes changed after 3, 5 and 6 hours awake.
// The effect roughly doubles from 3 to 5 hours, then levels off.
// Three figures show agreement between the two independent labs.
// Test details sit behind "Show the statistics".
"use client";

import { num, pText } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Reveal } from "../ui/Reveal";

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-display text-xl text-ink">{value}</span>
      <span className="text-sm leading-snug text-muted">{label}</span>
    </div>
  );
}

export function FindingsAwake() {
  const { summary } = useStore();
  if (!summary) return null;
  const f = summary.findings;
  const max = Math.max(...f.dose.map((d) => d.pct));
  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-3">
        <p className="text-base text-ink">About a third of measured genes change, more the longer the mice stay awake</p>
        {f.dose.map((d) => (
          <div key={d.id} className="grid grid-cols-[88px_1fr_56px] items-center gap-3">
            <span className="text-sm text-muted">{d.hours} h awake</span>
            <div className="h-2 rounded-full bg-[var(--cell)]">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(d.pct / max) * 100}%` }} />
            </div>
            <span className="text-right text-sm text-ink">{d.pct}%</span>
          </div>
        ))}
        <p className="text-sm text-muted">It almost doubles between 3 and 5 hours, then levels off, the same shape as the build-up of tiredness seen in brain waves</p>
      </div>
      <div className="flex flex-col gap-5">
        <p className="text-base text-ink">A second, independent lab sees the same genes move</p>
        <div className="grid grid-cols-3 gap-4">
          <Figure value={num(f.replication.n)} label="genes changed the same way in both labs" />
          <Figure value={`${f.replication.sameDirection}%`} label="of genes changed in both agree in direction" />
          <Figure value={String(f.replication.odds)} label="odds ratio for the overlap" />
        </div>
        <Reveal>
          Genes significant at 5 h (lab A) and at 6 h (lab B) with the same sign: {num(f.replication.n)} of {num(f.replication.of)}. Fisher&apos;s exact test on the overlap: odds ratio {f.replication.odds}, p = {pText(f.replication.p)}
        </Reveal>
      </div>
    </div>
  );
}
