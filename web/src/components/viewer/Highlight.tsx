// The side panel of the viewer: what happened to the disrupted genes, and the main pathways.
// The bar shows the split of the 5,076 genes changed by sleep loss after 2 h of recovery sleep.
// Each row is a button that highlights its genes in the field; pressing it again clears it.
// Pathway rows name the enriched term, its gene count and the group it came from.
// Counts follow the thresholds set on the How it works page.
"use client";

import { FATE_INFO, type Fate } from "@/lib/classify";
import type { Team } from "@/lib/data";

export type Pick = { kind: "fate"; id: Fate } | { kind: "team"; id: string } | null;

const SPLIT: Fate[] = ["rescued", "unclear", "persistent", "overshoot"];
const SHORT: Record<string, string> = { repair: "ER protein folding", stress: "Steroid response", cholesterol: "Cholesterol synthesis", packing: "Chromatin remodeling", power: "Mitochondrial translation" };
const num = (n: number) => n.toLocaleString("en-US");

function Row({ on, onClick, color, name, value, meta }: { on: boolean; onClick: () => void; color: string; name: string; value: string; meta: string }) {
  return (
    <li>
      <button type="button" aria-pressed={on} onClick={onClick}
        className={`flex h-9 w-full items-center gap-2.5 rounded-lg border px-2 text-left text-sm transition-colors ${on ? "border-line-strong bg-raised text-ink" : "border-transparent text-muted hover:bg-raised hover:text-ink"}`}>
        <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className="text-xs font-medium text-ink">{value}</span>
        <span className="w-12 text-right text-xs text-faint">{meta}</span>
      </button>
    </li>
  );
}

interface Props { fates: Record<Fate, number>; teams: Team[]; pick: Pick; setPick: (p: Pick) => void }

export function Highlight({ fates, teams, pick, setPick }: Props) {
  const total = SPLIT.reduce((a, f) => a + fates[f], 0);
  const pct = (n: number) => `${((n / total) * 100).toFixed(1)}%`;
  const toggle = (p: NonNullable<Pick>) => setPick(pick?.kind === p.kind && pick.id === p.id ? null : p);

  return (
    <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-5">
      <div>
        <h2 className="text-base font-semibold text-ink">After 2 h of recovery sleep</h2>
        <p className="mt-1 text-xs text-muted">{num(total)} genes changed by 5 h awake, prefrontal cortex</p>
        <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {SPLIT.map((f) => <span key={f} style={{ flex: fates[f], background: `var(--fate-${f})` }} />)}
        </div>
        <ul className="mt-3 flex flex-col gap-0.5">
          {SPLIT.map((f) => (
            <Row key={f} on={pick?.kind === "fate" && pick.id === f} onClick={() => toggle({ kind: "fate", id: f })}
              color={`var(--fate-${f})`} name={FATE_INFO[f].name} value={num(fates[f])} meta={pct(fates[f])} />
          ))}
          <Row on={pick?.kind === "fate" && pick.id === "recovery"} onClick={() => toggle({ kind: "fate", id: "recovery" })}
            color="var(--fate-recovery)" name="Changed only by sleep" value={num(fates.recovery)} meta="" />
        </ul>
      </div>
      <div>
        <h2 className="text-base font-semibold text-ink">Enriched pathways</h2>
        <p className="mt-1 text-xs text-muted">Top g:Profiler term per group</p>
        <ul className="mt-3 flex flex-col gap-0.5">
          {teams.map((t) => (
            <Row key={t.id} on={pick?.kind === "team" && pick.id === t.id} onClick={() => toggle({ kind: "team", id: t.id })}
              color={`var(--fate-${t.fate})`} name={SHORT[t.id] ?? t.term} value={String(t.genes.length)} meta={t.source} />
          ))}
        </ul>
      </div>
    </div>
  );
}
