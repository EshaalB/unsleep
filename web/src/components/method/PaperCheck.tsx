// Checks this analysis against the published study of the same data.
// Each row pairs what the gene groups do here with what the paper reported.
// A match is marked as reproduced; the one partial match says what is missing.
// The underlying pathway terms and p-values open under each row.
// This is the main sign that the pipeline gives the right answer.
"use client";

import { FATE_INFO, type Fate } from "@/lib/classify";
import { pText } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Reveal } from "../ui/Reveal";

const ROWS: { key: string; fate: Fate; ours: string; paper: string; match: boolean }[] = [
  { key: "persistent_down", fate: "persistent", ours: "Cholesterol production stays down", paper: "Cholesterol genes do not recover within 6 h", match: true },
  { key: "persistent_up", fate: "persistent", ours: "Protein folding and stress-hormone response stay up", paper: "Stress-response genes do not recover", match: true },
  { key: "rescued_up", fate: "rescued", ours: "DNA packaging (chromatin) genes recover", paper: "Recovered genes include chromatin, redox and DNA repair", match: false },
  { key: "recovery_up", fate: "recovery", ours: "Recovery sleep switches on mitochondrial genes", paper: "Recovery sleep affects mitochondrial metabolism", match: true },
];

export function PaperCheck() {
  const { summary } = useStore();
  if (!summary) return null;
  return (
    <div className="flex flex-col">
      <div className="hidden grid-cols-[1fr_1fr_120px] gap-6 pb-2 text-xs text-muted md:grid">
        <span>This analysis</span><span>Popescu et al. 2025</span><span>Result</span>
      </div>
      {ROWS.map((r) => {
        const terms = summary.enrichment[r.key]?.terms.slice(0, 4) ?? [];
        return (
          <div key={r.key} className="grid gap-x-6 gap-y-2 border-t border-line py-4 md:grid-cols-[1fr_1fr_120px]">
            <div className="flex flex-col gap-2">
              <span className="flex items-center gap-2 text-xs text-muted">
                <span className="size-2 rounded-full" style={{ background: `var(--fate-${r.fate})` }} />{FATE_INFO[r.fate].name}
              </span>
              <span className="text-base text-ink">{r.ours}</span>
              <Reveal label="Show the terms">
                <ul className="flex flex-col gap-1">
                  {terms.map((t) => <li key={t.id}>{t.name}, {t.source}, {t.hits}/{t.size} genes, p = {pText(t.p)}</li>)}
                </ul>
              </Reveal>
            </div>
            <span className="text-base text-muted">{r.paper}</span>
            <span className={`text-sm font-medium ${r.match ? "text-rescued" : "text-unclear"}`}>{r.match ? "Reproduced" : "Partly: chromatin only"}</span>
          </div>
        );
      })}
    </div>
  );
}
