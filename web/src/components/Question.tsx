"use client";

import type { GroupId } from "@/lib/data";
import { Say, useStore } from "@/lib/store";

export const RQS = [
  {
    id: "rq1",
    plain: "How much does staying awake change the brain's genes, and would another lab see the same thing?",
    sci: "How extensively does acute sleep deprivation alter the cortical transcriptome, does the effect scale with time awake, and is it reproducible across independent labs?",
  },
  {
    id: "rq2",
    plain: "Which of those changes does catch-up sleep undo, which ones stick, and why?",
    sci: "Which SD-induced changes return to baseline after 2 h and 6 h of recovery sleep, which persist, and what predicts persistence?",
  },
  {
    id: "rq3",
    plain: "What jobs do the 'fixed' and 'not fixed' genes do in the cell, and do we agree with the original scientists?",
    sci: "Which biological pathways characterise rescued, persistent and recovery-specific genes, and do they reproduce the published findings?",
  },
] as const;

const DESIGN: { lab: { plain: string; sci: string }; rows: { label: string; ctrl: GroupId; trt: GroupId; kind: "SD" | "RS" }[] }[] = [
  {
    lab: { plain: "Lab A · front of the brain", sci: "Lab A · prefrontal cortex (GSE113754 + unpublished)" },
    rows: [
      { label: "5 h awake", ctrl: "HC5", trt: "SD5", kind: "SD" },
      { label: "5 h awake + 2 h sleep", ctrl: "HC7", trt: "RS2", kind: "RS" },
    ],
  },
  {
    lab: { plain: "Lab B · wider cortex", sci: "Lab B · cortex (GSE140345)" },
    rows: [
      { label: "3 h awake", ctrl: "HC3", trt: "SD3", kind: "SD" },
      { label: "6 h awake", ctrl: "HC6", trt: "SD6", kind: "SD" },
      { label: "6 h awake + 6 h sleep", ctrl: "HC12", trt: "RS6", kind: "RS" },
    ],
  },
];

function Dots({ n, filled }: { n: number; filled: boolean }) {
  return (
    <span className="inline-flex gap-1" aria-label={`${n} mice`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="size-2 rounded-full" style={filled ? { background: "var(--accent)" } : { boxShadow: "inset 0 0 0 1.5px var(--ink-3)" }} />
      ))}
    </span>
  );
}

const BACKGROUND = [
  {
    year: "2004",
    cite: "Cirelli, Gutierrez & Tononi · Neuron",
    plain: "Showed that being awake and being asleep switch on very different sets of genes in the brain.",
    sci: "Extensive and divergent effects of sleep and wakefulness on brain gene expression; established the transcriptomic approach.",
  },
  {
    year: "2005",
    cite: "Naidoo et al. · J Neurochem",
    plain: "Found that sleep loss stresses brain cells' protein-folding factory (the ER).",
    sci: "Sleep deprivation induces the unfolded protein response in mouse cerebral cortex.",
  },
  {
    year: "2007",
    cite: "Maret et al. · PNAS",
    plain: "Named Homer1 as the gene that best tracks how much sleep a brain needs.",
    sci: "Homer1a is a core brain molecular correlate of sleep loss.",
  },
  {
    year: "2024",
    cite: "Ford et al. · iScience",
    plain: "Mapped sleep loss gene-by-gene and cell-by-cell. It mostly hits excitatory neurons and switches thousands of genes down.",
    sci: "Bulk + snRNA-seq atlas of SD in frontal cortex; glutamatergic L4/5 neurons most affected; broadly repressive (GSE211088).",
  },
  {
    year: "2025",
    cite: "Popescu et al. · Physiol Genomics",
    plain: "Added recovery sleep: most changes fade after 2 h, but cholesterol and stress genes don't. This is the data Unsleep re-analyses.",
    sci: "SD + RS time course; most DEGs normalise by 2 h RS; cholesterol & stress-response DEGs persist ≥ 6 h (GSE237419).",
  },
];

function Background() {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div className="flex flex-col gap-3">
        <p className="font-mono text-xs text-ink-3"><Say plain="What we already know" sci="Background" /></p>
        <p className="leading-relaxed text-ink-2">
          <Say
            plain="Scientists have known for twenty years that sleep loss changes brain genes. What's newer is asking whether sleep can undo it, and that answer has only been published as tables."
            sci="Sleep-dependent transcription has been studied for two decades; the recovery question was only addressed in 2025, and only as static supplementary data."
          />
        </p>
      </div>
      <ol className="relative flex flex-col gap-5 border-l border-line pl-6">
        {BACKGROUND.map((b) => (
          <li key={b.cite} className="relative">
            <span className="absolute -left-[29px] top-1.5 size-2 rounded-full bg-ink-3" aria-hidden />
            <p className="font-mono text-xs text-ink-3">{b.year} · {b.cite}</p>
            <p className="mt-1 text-ink-2"><Say plain={b.plain} sci={b.sci} /></p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Question() {
  const { summary } = useStore();
  const n = summary?.groups;
  return (
    <div className="flex flex-col gap-14">
      <Background />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-xs text-ink-3"><Say plain="The problem" sci="Problem statement" /></p>
          <p className="font-display text-3xl leading-snug text-ink md:text-4xl">
            <Say
              plain="Everyone knows a bad night makes you feel worse. Nobody knows how much of the damage inside the brain a night of catch-up sleep actually repairs."
              sci="Sleep deprivation reprograms thousands of cortical genes, but which of these changes are reversed by recovery sleep, and which persist, remains unresolved."
            />
          </p>
          <p className="max-w-prose leading-relaxed text-ink-2">
            <Say
              plain="Scientists have measured this in mice, but the answers sit in spreadsheets and static figures that only specialists can read. Unsleep re-runs the analysis from the raw data and turns it into something anyone can explore, gene by gene."
              sci="Published results exist only as supplementary tables and static figures, so gene-level recovery status can't be queried or re-thresholded. Unsleep reproduces the analysis from raw GEO counts and exposes every gene's trajectory interactively."
            />
          </p>
        </div>
        <ol className="flex flex-col divide-y divide-line border-y border-line">
          {RQS.map((q, i) => (
            <li key={q.id}>
              <a href={`#${q.id}`} className="group grid grid-cols-[3.5rem_1fr_auto] items-baseline gap-2 py-5 transition-colors hover:bg-surface">
                <span className="font-mono text-sm text-accent">RQ{i + 1}</span>
                <span className="text-lg leading-snug text-ink"><Say plain={q.plain} sci={q.sci} /></span>
                <span className="pr-2 text-sm text-ink-3 transition-transform group-hover:translate-x-1">answer ↓</span>
              </a>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <div className="flex flex-col gap-3">
          <p className="font-mono text-xs text-ink-3"><Say plain="The data" sci="Data" /></p>
          <p className="leading-relaxed text-ink-2">
            <Say
              plain={<>42 mouse brains from <b className="text-ink">GEO</b>, a public library of gene-activity experiments. Some mice were kept awake, some were then allowed to sleep, and every group has its own control mice that slept normally and were <b className="text-ink">sampled at the same time of day</b>, because many genes follow a daily clock.</>}
              sci={<><b className="text-ink">GSE237419</b> (Popescu et al., 2025): bulk RNA-seq, Salmon gene counts, adult male mice, n = 42. Two independently sequenced experiments; each treatment has a circadian-matched home-cage (HC) control. GSE211088 was checked and found to duplicate the Lab A 5 h samples (r = 0.9999), so it isn&apos;t used as validation.</>}
            />
          </p>
        </div>
        <div className="flex flex-col gap-6">
          {DESIGN.map((block) => (
            <div key={block.lab.sci}>
              <p className="mb-2 text-sm text-ink-3"><Say {...block.lab} /></p>
              <table className="w-full text-sm">
                <thead className="sr-only"><tr><th>Condition</th><th>Control mice</th><th>Treated mice</th></tr></thead>
                <tbody>
                  {block.rows.map((r) => (
                    <tr key={r.trt} className="border-t border-line">
                      <td className="py-2 pr-4 text-ink-2">
                        <span className="mr-2 inline-block w-8 font-mono text-[11px]" style={{ color: r.kind === "SD" ? "var(--accent)" : "var(--fate-recovery)" }}>{r.kind}</span>
                        {r.label}
                      </td>
                      <td className="py-2 pr-4"><span className="mr-2 font-mono text-[11px] text-ink-3">{r.ctrl}</span>{n && <Dots n={n[r.ctrl]} filled={false} />}</td>
                      <td className="py-2"><span className="mr-2 font-mono text-[11px] text-ink-3">{r.trt}</span>{n && <Dots n={n[r.trt]} filled />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-3">
            <span className="flex items-center gap-2"><Dots n={1} filled={false} /> <Say plain="slept normally (control)" sci="home-cage control, time-matched" /></span>
            <span className="flex items-center gap-2"><Dots n={1} filled /> <Say plain="kept awake / recovering" sci="SD or RS" /></span>
          </p>
        </div>
      </div>
    </div>
  );
}
