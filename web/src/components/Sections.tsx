"use client";

import { Fragment, useMemo } from "react";
import { countFates, FATE_INFO, type Fate } from "@/lib/classify";
import { Say, useStore } from "@/lib/store";

/* ---------------------------------------------------------------- fates */

const FATE_EXAMPLES: { fate: Fate; gene: string; story: { plain: string; sci: string } }[] = [
  {
    fate: "rescued",
    gene: "Arc",
    story: {
      plain: "Arc is a ‘the brain has been busy’ alarm. It doubles during sleep loss, then switches off after just 2 hours of sleep.",
      sci: "Immediate-early gene; log2FC +2.1 at SD5, n.s. at RS2. Classic activity-dependent marker.",
    },
  },
  {
    fate: "persistent",
    gene: "Homer1",
    story: {
      plain: "Homer1 is the most famous sleep-loss gene. It rises while awake and is still raised after 2 hours of sleep.",
      sci: "Homer1a is the canonical sleep-need marker; still +0.88 log2FC at RS2 (FDR < 1e-10).",
    },
  },
  {
    fate: "recovery",
    gene: "Neurl1b",
    story: {
      plain: "Staying awake leaves Neurl1b alone. Catch-up sleep is what turns it down. Sleep does its own work, not just undo.",
      sci: "n.s. at SD5 (log2FC −0.11) but −0.51 at RS2, FDR ≈ 1e-15: a recovery-specific response.",
    },
  },
  {
    fate: "unaffected",
    gene: "Gapdh",
    story: {
      plain: "Gapdh is a housekeeping gene: it keeps the lights on in every cell and barely notices the missed sleep.",
      sci: "Housekeeping control; n.s. throughout (SD5 FDR ≈ 0.11).",
    },
  },
];

export function Fates() {
  const { genes, early, select } = useStore();
  const counts = useMemo(() => (early ? countFates(early) : null), [early]);
  const disrupted = counts ? counts.rescued + counts.unclear + counts.persistent + counts.overshoot : 0;

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
      {FATE_EXAMPLES.map(({ fate, gene, story }) => {
        const i = genes?.bySymbol.get(gene.toUpperCase());
        const n = counts?.[fate] ?? 0;
        const share = fate === "rescued" || fate === "persistent" ? ` · ${Math.round((n / (disrupted || 1)) * 100)}% of disrupted` : "";
        return (
          <button
            key={fate}
            type="button"
            onClick={() => {
              if (i === undefined) return;
              select(i);
              document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="group flex flex-col gap-4 bg-bg p-6 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            <div className="flex items-center gap-2 text-sm" style={{ color: fate === "unaffected" ? "var(--ink-2)" : `var(--fate-${fate})` }}>
              <span className="size-2.5 rounded-full" style={{ background: `var(--fate-${fate})`, outline: fate === "unaffected" ? "1px solid var(--line-2)" : undefined }} />
              {FATE_INFO[fate].name}
            </div>
            <div className="font-mono text-4xl tabular text-ink">{counts ? n.toLocaleString() : "—"}</div>
            <div className="-mt-3 font-mono text-[11px] text-ink-3">genes{share}</div>
            <p className="text-sm leading-relaxed text-ink-2"><Say plain={FATE_INFO[fate].plain} sci={FATE_INFO[fate].sci} /></p>
            <div className="mt-auto border-t border-line pt-4">
              <div className="font-mono text-xl font-medium text-ink">
                {gene} <span className="font-sans text-sm text-ink-3 transition-transform group-hover:translate-x-1 inline-block">→</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-ink-2"><Say {...story} /></p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- threshold lab */

const ALPHAS = [0.001, 0.005, 0.01, 0.05, 0.1];
const STACK: Fate[] = ["rescued", "unclear", "persistent", "overshoot", "recovery"];

export function ThresholdLab() {
  const { genes, early, thresholds, setThresholds, mode } = useStore();
  const counts = useMemo(() => (early ? countFates(early) : null), [early]);
  const sdSig = useMemo(() => {
    if (!genes) return 0;
    const cut = -Math.log10(thresholds.alpha);
    let n = 0;
    const L = genes.lfc.sd5, N = genes.nlp.sd5;
    for (let i = 0; i < genes.n; i++) if (N[i] > cut && Math.abs(L[i]) >= thresholds.minLfc) n++;
    return n;
  }, [genes, thresholds]);
  if (!counts) return null;
  const changed = STACK.reduce((s, f) => s + counts[f], 0);
  const tested = genes!.n - counts.na;
  const ai = ALPHAS.indexOf(thresholds.alpha);
  const strict = thresholds.minLfc >= 1;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <div className="flex flex-col gap-8">
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="alpha" className="text-sm text-ink-2">
              <Say plain="How sure must we be?" sci="FDR cutoff (α)" />
            </label>
            <span className="font-mono text-sm tabular text-ink">
              {mode === "plain" ? `${((1 - thresholds.alpha) * 100).toFixed(1)}% sure` : `FDR < ${thresholds.alpha}`}
            </span>
          </div>
          <input id="alpha" type="range" className="range" min={0} max={ALPHAS.length - 1} step={1} value={ai}
            onChange={(e) => setThresholds({ ...thresholds, alpha: ALPHAS[+e.target.value] })}
            aria-valuetext={`FDR below ${thresholds.alpha}`} />
          <div className="flex justify-between font-mono text-[10px] text-ink-3">{ALPHAS.map((a) => <span key={a}>{a}</span>)}</div>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="lfc" className="text-sm text-ink-2">
              <Say plain="How big must the change be?" sci="Minimum |log2 fold change| for SD" />
            </label>
            <span className="font-mono text-sm tabular text-ink">
              {mode === "plain" ? (thresholds.minLfc === 0 ? "any size" : `≥ ${Math.pow(2, thresholds.minLfc).toFixed(1)}× up or down`) : `|log2FC| ≥ ${thresholds.minLfc.toFixed(1)}`}
            </span>
          </div>
          <input id="lfc" type="range" className="range" min={0} max={2} step={0.1} value={thresholds.minLfc}
            onChange={(e) => setThresholds({ ...thresholds, minLfc: +e.target.value })} />
          <div className="flex justify-between font-mono text-[10px] text-ink-3"><span>0</span><span>1 (2×)</span><span>2 (4×)</span></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setThresholds({ alpha: 0.05, minLfc: 0 })}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${!strict && thresholds.alpha === 0.05 && thresholds.minLfc === 0 ? "border-ink bg-ink text-bg" : "border-line-2 text-ink-2 hover:border-ink hover:text-ink"}`}>
            <Say plain="Used here (like the paper)" sci="FDR < 0.05, no fold cutoff" />
          </button>
          <button type="button" onClick={() => setThresholds({ alpha: 0.05, minLfc: 1 })}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${strict && thresholds.alpha === 0.05 && thresholds.minLfc === 1 ? "border-ink bg-ink text-bg" : "border-line-2 text-ink-2 hover:border-ink hover:text-ink"}`}>
            <Say plain="Only big changes (2×)" sci="FDR < 0.05 & |log2FC| ≥ 1" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex items-end gap-6">
          <div>
            <div className="font-mono text-5xl tabular text-ink">{sdSig.toLocaleString()}</div>
            <div className="text-sm text-ink-3"><Say plain="genes knocked off balance by 5 h awake" sci="DEGs, SD5 vs HC5" /></div>
          </div>
          <div className="pb-1 font-mono text-sm text-ink-3">/ {tested.toLocaleString()} <Say plain="measured" sci="tested" /></div>
        </div>
        <div className="flex h-10 w-full overflow-hidden rounded-md bg-[var(--fate-unaffected)]" role="img"
          aria-label={STACK.map((f) => `${FATE_INFO[f].name} ${counts[f]}`).join(", ")}>
          {STACK.map((f) => (
            <div key={f} title={`${FATE_INFO[f].name}: ${counts[f]}`} className="h-full transition-[width] duration-500 ease-out"
              style={{ width: `${(counts[f] / tested) * 100}%`, background: `var(--fate-${f})` }} />
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
          {[...STACK, "unaffected" as Fate].map((f) => (
            <li key={f} className="flex items-center justify-between gap-2 text-ink-2">
              <span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: `var(--fate-${f})`, outline: f === "unaffected" ? "1px solid var(--line-2)" : undefined }} />{FATE_INFO[f].name}</span>
              <span className="font-mono tabular text-ink-3">{counts[f].toLocaleString()}</span>
            </li>
          ))}
        </ul>
        <p className="rounded-xl border border-line p-4 text-sm leading-relaxed text-ink-2">
          {strict ? (
            <Say
              plain={<>With a ‘2× or more’ rule, almost everything disappears: only <b className="text-ink">{sdSig}</b> genes survive. Sleep loss doesn&apos;t flip a few big switches. It nudges <i>thousands</i> of genes a little. That&apos;s why this project, like the original paper, counts every reliable change, whatever its size.</>}
              sci={<>|log2FC| ≥ 1 keeps {sdSig} of {changed.toLocaleString()} classified genes. The SD effect is broad but modest (median |log2FC| of DEGs ≈ 0.3), so a hard fold cutoff discards most of the biology. We therefore use FDR alone, as in Popescu et al. 2025.</>}
            />
          ) : (
            <Say
              plain={<>Stricter = fewer genes, but more certainty about each one. Try the ‘only big changes’ button to see why we didn&apos;t use a size cutoff.</>}
              sci={<>Thresholds re-run the same classification rules as the Python pipeline, live in the browser across {tested.toLocaleString()} genes.</>}
            />
          )}
        </p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- pathways */

const PATHWAY_STORIES: {
  key: string;
  fate: Fate;
  title: { plain: string; sci: string };
  ours: string;
  paper: string;
  match: "yes" | "partial";
  explain: string;
}[] = [
  {
    key: "persistent_down",
    fate: "persistent",
    title: { plain: "Cholesterol making stays switched down", sci: "Persistent ↓ · cholesterol biosynthesis" },
    ours: "Cholesterol biosynthesis (Reactome)",
    paper: "Cholesterol-metabolism DEGs do not normalize within 6 h of RS.",
    match: "yes",
    explain: "The brain makes its own cholesterol to build and repair nerve-cell membranes and insulation. Sleep loss slows that factory, and a short nap doesn't restart it.",
  },
  {
    key: "persistent_up",
    fate: "persistent",
    title: { plain: "The stress & protein-repair crew stays on overtime", sci: "Persistent ↑ · ER protein folding, steroid-hormone response" },
    ours: "Protein processing in ER (KEGG), protein folding, response to steroid hormone",
    paper: "Stress-response DEGs do not normalize; may be non-sleep-specific.",
    match: "yes",
    explain: "Being kept awake is stressful, and stress hormones and misfolded proteins pile up. Genes that clean up after this (like Fkbp5 and Hspa5) are still busy after 2 hours of sleep.",
  },
  {
    key: "rescued_up",
    fate: "rescued",
    title: { plain: "DNA packaging gets put back", sci: "Rescued ↑ · chromatin remodeling" },
    ours: "Chromatin remodeling, chromatin organization, post-transcriptional regulation",
    paper: "Most DEGs normalize after 2 h RS; involved in redox metabolism, chromatin regulation, DNA damage/repair.",
    match: "partial",
    explain: "Chromatin is how DNA is folded up inside each cell. Sleep loss loosens and rearranges it, and sleep tidies it back. (We match the chromatin part; the paper's redox and DNA-repair signals didn't reach significance in our simpler pipeline.)",
  },
  {
    key: "recovery_up",
    fate: "recovery",
    title: { plain: "Sleep builds new power-plant parts", sci: "Recovery-only ↑ · mitochondrial translation" },
    ours: "Mitochondrial translation, mitochondrial ribosome",
    paper: "RS affects mitochondrial metabolism and Wnt signaling.",
    match: "yes",
    explain: "Mitochondria are the cell's power plants. Only during catch-up sleep does the brain ramp up the machinery that builds them, which may be part of why sleep feels restorative.",
  },
];

export function Pathways() {
  const { summary, mode } = useStore();
  if (!summary) return null;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {PATHWAY_STORIES.map((s) => {
        const e = summary.enrichment[s.key];
        const terms = e?.terms.slice(0, 5) ?? [];
        const maxL = Math.max(...terms.map((t) => -Math.log10(t.p)), 1);
        return (
          <article key={s.key} className="flex flex-col gap-4 rounded-2xl border border-line p-6">
            <div className="flex items-center gap-2 text-xs" style={{ color: `var(--fate-${s.fate})` }}>
              <span className="size-2 rounded-full" style={{ background: `var(--fate-${s.fate})` }} />
              {FATE_INFO[s.fate].name} · {e?.n.toLocaleString()} genes
            </div>
            <h3 className="font-display text-3xl leading-tight text-ink"><Say {...s.title} /></h3>
            {mode === "plain" ? (
              <p className="text-sm leading-relaxed text-ink-2">{s.explain}</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {terms.map((t) => (
                  <li key={t.id} className="grid grid-cols-[1fr_auto] items-center gap-3 text-xs">
                    <div className="relative overflow-hidden rounded-sm py-1 pl-2">
                      <div className="absolute inset-y-0 left-0 opacity-20" style={{ width: `${(-Math.log10(t.p) / maxL) * 100}%`, background: `var(--fate-${s.fate})` }} />
                      <span className="relative text-ink-2">{t.name}</span>
                    </div>
                    <span className="font-mono tabular text-ink-3">{t.source} · {t.hits}/{t.size} · {t.p.toExponential(0)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto grid gap-2 border-t border-line pt-4 text-sm">
              <div className="flex gap-3">
                <span className="w-16 shrink-0 text-ink-3">We found</span>
                <span className="text-ink-2">{s.ours}</span>
              </div>
              <div className="flex gap-3">
                <span className="w-16 shrink-0 text-ink-3">Paper</span>
                <span className="text-ink-2">{s.paper}</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs" style={{ color: s.match === "yes" ? "var(--fate-rescued)" : "var(--fate-unclear)" }}>
                {s.match === "yes" ? "✓ reproduced" : "◐ partly reproduced"}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- method */

const STEPS = [
  { k: "01", t: "Download", plain: "Raw read counts for 42 mouse brains from the public GEO database.", sci: "GSE237419 Salmon gene counts → rounded integers; Ensembl IDs de-versioned." },
  { k: "02", t: "Filter", plain: "Drop genes too quiet to measure reliably.", sci: "≥ 10 reads in ≥ 3 samples, per batch. ~19k genes kept per block." },
  { k: "03", t: "Compare", plain: "For each gene, ask: is the sleep-deprived group really different from mice that slept, killed at the same time of day?", sci: "PyDESeq2, ~group, fit separately per batch (PFC / cortex). Wald tests, BH-FDR. Circadian-matched controls." },
  { k: "04", t: "Classify", plain: "Sort every gene into a fate: rescued, still disrupted, changed by sleep, or unaffected.", sci: "Rule-based on SD vs HC and RS vs HC (see Thresholds). Same code runs in Python and TypeScript." },
  { k: "05", t: "Explain", plain: "Check what the gene groups do in the cell, and compare with what the original paper found.", sci: "g:Profiler g:GOSt: GO, KEGG, Reactome; custom background = tested genes; BH-FDR < 0.05." },
  { k: "06", t: "Ship", plain: "Save the results as small files, so the website needs no server and loads instantly.", sci: "Static JSON (genes.json ≈ 0.8 MB gzipped + 64 lazy shards). Next.js 16, React 19, Canvas 2D, D3 scales." },
];

const CAVEATS = [
  { plain: "Mice, and only males. Humans share most of these genes (see each gene's human match), but not necessarily the same response.", sci: "Adult male wild-type mice only; orthology ≠ conserved regulation." },
  { plain: "The 2-hour and 6-hour recovery results come from different labs and slightly different brain areas, so compare them with care.", sci: "RS2 (PFC, Peixoto lab) vs RS6 (cortex, GSE140345): recovery duration is confounded with lab and region." },
  { plain: "‘No longer significant’ isn't the same as ‘back to normal’. That's why there's a ‘Not sure yet’ group.", sci: "Non-significance ≠ equivalence; we require the effect to at least halve before calling a gene rescued." },
  { plain: "We found ~5,100 changed genes; the paper found about half the cortex. They used a more advanced correction for hidden noise.", sci: "DESeq2 median-of-ratios vs the paper's RUVs normalization; DEG counts and up/down balance differ accordingly." },
  { plain: "The second dataset in the original plan (GSE211088) turned out to contain the same mice as the first, so it can't confirm anything independently. The cortex data from a second lab is used instead.", sci: "GSE211088 bulk counts = GSE237419 HC5/SD5 samples (identical values). Replication uses SD5 (PFC) × SD6 (cortex, independent lab)." },
];

export function Method() {
  return (
    <div className="flex flex-col gap-14">
      <ol className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.k} className="flex flex-col gap-2 bg-bg p-6">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-ink-3">{s.k}</span>
              <span className="font-display text-2xl text-ink">{s.t}</span>
            </div>
            <p className="text-sm leading-relaxed text-ink-2"><Say plain={s.plain} sci={s.sci} /></p>
          </li>
        ))}
      </ol>
      <Reproducibility />
    </div>
  );
}

function Reproducibility() {
  const { summary } = useStore();
  const pv = summary?.provenance;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div className="flex flex-col gap-3">
        <h3 className="font-display text-3xl text-ink"><Say plain="Can someone else get the same answer?" sci="Reproducibility" /></h3>
        <p className="leading-relaxed text-ink-2">
          <Say
            plain="Yes. One command downloads the raw data and redoes every step. Running it again from scratch produced a byte-for-byte identical gene table."
            sci="Single entry point (run_pipeline.py) from raw GEO counts; pinned dependencies; deterministic. A full recomputation reproduced classified_genes.csv with an identical MD5."
          />
        </p>
        <pre className="overflow-x-auto rounded-lg border border-line bg-surface p-4 font-mono text-xs leading-relaxed text-ink-2">
{`git clone github.com/EshaalB/unsleep
cd unsleep/pipeline
pip install -r requirements.txt
python run_pipeline.py`}
        </pre>
      </div>
      {pv ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 self-start border-t border-line pt-4 font-mono text-xs">
          <dt className="text-ink-3">input</dt>
          <dd className="break-all text-ink-2">GSE237419 counts · md5 {pv.inputs["GSE237419_counts.txt.gz"]}</dd>
          <dt className="text-ink-3">python</dt>
          <dd className="text-ink-2">{pv.python}</dd>
          <dt className="text-ink-3">packages</dt>
          <dd className="text-ink-2">{Object.entries(pv.packages).map(([k, v]) => `${k} ${v}`).join(" · ")}</dd>
          <dt className="text-ink-3">annotation</dt>
          <dd className="text-ink-2">g:Profiler {pv.gprofiler}</dd>
          {Object.entries(pv.parameters).map(([k, v]) => (
            <Fragment key={k}>
              <dt className="text-ink-3">{k.replace(/_/g, " ")}</dt>
              <dd className="text-ink-2">{String(v)}</dd>
            </Fragment>
          ))}
          <dt className="text-ink-3">run</dt>
          <dd className="text-ink-2">{pv.date}</dd>
        </dl>
      ) : <div />}
    </div>
  );
}

export function Limitations() {
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {CAVEATS.map((c, i) => (
        <li key={i} className="grid gap-2 py-4 text-sm leading-relaxed text-ink-2 sm:grid-cols-[2rem_1fr]">
          <span className="font-mono text-xs text-ink-3">{String(i + 1).padStart(2, "0")}</span>
          <Say {...c} />
        </li>
      ))}
    </ul>
  );
}

