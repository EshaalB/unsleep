// The analysis in six steps, from raw counts to this website.
// Each step says what was done in plain words and why it was done that way.
// The exact settings for scientists open under each step.
// Laid out as a list on hairlines rather than a grid of boxes.
// Settings match the pipeline and its run manifest.
"use client";

import { Reveal } from "../ui/Reveal";

const STEPS = [
  { t: "Download", plain: "Raw read counts for all 42 brain samples come straight from the public GEO library", why: "So anyone can start from the same files", stats: "GSE237419 Salmon gene counts, rounded to integers; Ensembl IDs without version suffixes; input checked by MD5" },
  { t: "Filter", plain: "Genes with too few reads are dropped", why: "Genes with very few reads give unreliable statistics", stats: "At least 10 reads in at least 3 samples, applied per lab; about 19,000 genes kept in each" },
  { t: "Compare", plain: "Each gene in kept-awake mice is compared with mice that slept, sampled at the same time of day", why: "Separates the effect of sleep loss from the daily clock and from lab differences", stats: "PyDESeq2 with design ~group, one model per lab; Wald tests; Benjamini–Hochberg FDR < 0.05; no fold-change cutoff" },
  { t: "Sort", plain: "Every gene is given a fate: rescued, still disrupted, new after sleep, not sure yet or unaffected", why: "Turns two comparisons into one answer per gene", stats: "Sleep loss versus control, then recovery versus control. Rescued also needs the fold change to at least halve, because not significant is not proof of normal" },
  { t: "Explain", plain: "Each group of genes is checked for shared jobs in the cell", why: "Shows what sleep repairs, and lets the result be checked against the published paper", stats: "g:Profiler over-representation (GO, KEGG, Reactome), background of tested genes, BH-FDR < 0.05, terms of 10 to 1,000 genes" },
  { t: "Publish", plain: "Results are saved as small files that this site reads directly", why: "No server does any maths while you browse, so it loads fast", stats: "genes.json about 0.6 MB compressed, plus 64 per-gene files loaded on demand. Next.js, React, D3 scales and Canvas" },
];

export function Steps() {
  return (
    <ol className="flex flex-col">
      {STEPS.map((s) => (
        <li key={s.t} className="grid gap-x-8 gap-y-2 border-t border-line py-5 md:grid-cols-[160px_1fr]">
          <h3 className="text-lg text-ink">{s.t}</h3>
          <div className="flex flex-col gap-2">
            <p className="text-base text-ink">{s.plain}</p>
            <p className="text-sm text-muted">{s.why}</p>
            <Reveal label="Show the settings">{s.stats}</Reveal>
          </div>
        </li>
      ))}
    </ol>
  );
}
