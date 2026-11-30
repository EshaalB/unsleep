// Third finding: what the genes that stay off actually do, and what that suggests.
// Names the core set still off after both 2 h and 6 h of sleep, with example genes to open.
// Gives four readings of the results, each tied to the data or earlier studies.
// States plainly that these are interpretations, not proof of cause.
// Clicking an example gene opens it on the home page lookup.
"use client";

import Link from "next/link";
import { pText } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Reveal } from "../ui/Reveal";

const READINGS = [
  { t: "Fast genes reset fast", d: "Genes that react to how busy the brain is, like Arc and Fos, calm down within hours of sleep" },
  { t: "Slow repairs take longer", d: "Protein repair and cholesterol production stay off. Earlier work tied both to sleep (Naidoo 2005, Mackiewicz 2007)" },
  { t: "Part of it may be stress", d: "Stress-hormone genes like Fkbp5 stay up, so some of the still-off group may come from the stress of being kept awake, as the original authors also suggest" },
  { t: "Sleep does its own work", d: "685 genes change only during catch-up sleep, with a clear group that builds parts of mitochondria" },
];

export function FindingsMeaning() {
  const { summary, genes, select } = useStore();
  if (!summary || !genes) return null;
  const core = summary.findings.core_persistent;
  const terms = summary.enrichment.core_persistent?.terms ?? [];
  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-3">
          <p className="text-base text-ink">{core.n} genes are still off after both 2 h and 6 h of sleep. The clearest group among them folds and repairs proteins</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {core.top.map((g) => {
              const i = genes.bySymbol.get(g.toUpperCase());
              return i === undefined ? null : (
                <Link key={g} href="/#lookup" onClick={() => select(i)} className="text-support transition-colors hover:text-ink">{g}</Link>
              );
            })}
          </div>
        </div>
        <Reveal>
          Persistent at both RS2 (lab A) and RS6 (lab B). Top terms: {terms.slice(0, 3).map((t) => `${t.name} (${t.source}, ${t.hits}/${t.size}, p = ${pText(t.p)})`).join("; ")}
        </Reveal>
      </div>
      <div>
        <p className="mb-4 text-sm text-muted">What it suggests, read alongside earlier studies. These fit the data but do not prove cause</p>
        <dl className="grid gap-x-10 md:grid-cols-2">
          {READINGS.map((r) => (
            <div key={r.t} className="border-t border-line py-4">
              <dt className="text-base font-medium text-ink">{r.t}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted">{r.d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
