// Second finding: how much of the damage catch-up sleep undoes.
// Two bars split the disrupted genes by fate after 2 hours and after 6 hours of sleep.
// A small column chart shows that bigger changes are less likely to be undone.
// Notes that the 2 h and 6 h data come from different labs.
// Test details sit behind "Show the statistics".
"use client";

import { FATE_INFO, type Fate } from "@/lib/classify";
import { num, pText } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Reveal } from "../ui/Reveal";

const STACK: Fate[] = ["rescued", "unclear", "persistent", "overshoot"];

function Split({ label, data }: { label: string; data: Partial<Record<Fate, number>> }) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="text-ink">{label}</span>
        <span className="text-muted">{data.rescued}% rescued, {data.persistent}% still off</span>
      </div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={STACK.map((f) => `${FATE_INFO[f].name} ${data[f] ?? 0}%`).join(", ")}>
        {STACK.map((f) => <div key={f} style={{ width: `${data[f] ?? 0}%`, background: `var(--fate-${f})` }} />)}
      </div>
    </div>
  );
}

export function FindingsRecovery() {
  const { summary } = useStore();
  if (!summary) return null;
  const f = summary.findings;
  return (
    <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-5">
        <p className="text-base text-ink">Two hours of sleep puts back about a third of the disrupted genes</p>
        <Split label="After 2 h of sleep, lab A" data={f.recovery_early} />
        <Split label="After 6 h of sleep, lab B" data={f.recovery_late} />
        <p className="text-sm text-muted">The 6 h result comes from a different lab and brain area, so part of the difference may be the lab rather than the extra sleep</p>
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-base text-ink">The bigger the change, the less likely sleep undoes it</p>
        <div className="grid grid-cols-4 items-end gap-3" style={{ height: 132 }}>
          {f.effect_size.bins.map((b) => (
            <div key={b.label} className="flex h-full flex-col justify-end gap-1">
              <span className="text-center text-sm text-ink">{b.persistent}%</span>
              <div className="rounded-t" style={{ height: `${b.persistent * 1.6}px`, background: "var(--fate-persistent)" }} />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-3 text-center text-xs text-muted">
          {f.effect_size.bins.map((b) => <span key={b.label}>{b.label.replace("-", " to ")}</span>)}
        </div>
        <p className="text-sm text-muted">Share still off after 2 h, grouped by how far the gene moved while awake. Genes turned down are also harder to fix ({f.direction.downPersistent}% still off) than genes turned up ({f.direction.upPersistent}%)</p>
        <Reveal>
          Median |log2 fold change| {f.effect_size.medianPersistent} for persistent versus {f.effect_size.medianRescued} for rescued genes, Mann–Whitney p = {pText(f.effect_size.p)}. Direction: odds ratio {f.direction.odds}, Fisher p = {pText(f.direction.p)}. Bin sizes: {f.effect_size.bins.map((b) => num(b.n)).join(", ")}
        </Reveal>
      </div>
    </div>
  );
}
