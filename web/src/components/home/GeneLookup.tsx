// The record for the selected gene, under the viewer on the home page, laid out as one card.
// Left: name, description, tags for the human gene and its fates, and a plain table of each time point.
// Each row shows the change as a small bar from zero plus words like "1.85× higher", and whether it is reliable.
// Right: every mouse's value in a bordered box, so the table can be checked against the raw animals.
// The description loads from a per-gene file; everything else comes from the main data download.
"use client";

import { useEffect, useState } from "react";
import { FATE_INFO, FATE_LIST, type Fate } from "@/lib/classify";
import { fdrText, loadDetail, type ContrastId, type GeneDetail } from "@/lib/data";
import { useStore } from "@/lib/store";
import { MiceDots } from "./MiceDots";

const ROWS: { c: ContrastId; label: string; lab: string }[] = [
  { c: "sd5", label: "5 h awake", lab: "A" },
  { c: "rs2", label: "5 h awake, then 2 h sleep", lab: "A" },
  { c: "sd3", label: "3 h awake", lab: "B" },
  { c: "sd6", label: "6 h awake", lab: "B" },
  { c: "rs6", label: "6 h awake, then 6 h sleep", lab: "B" },
];

const words = (l: number) => (Number.isNaN(l) ? "not measured" : Math.abs(l) < 0.05 ? "no change" : `${Math.pow(2, Math.abs(l)).toFixed(2)}× ${l > 0 ? "higher" : "lower"}`);

function Bar({ l, sig }: { l: number; sig: boolean }) {
  const w = Number.isNaN(l) ? 0 : Math.min(1, Math.abs(l) / 2) * 50;
  return (
    <span className="relative block h-2 w-28 rounded-full bg-raised" aria-hidden>
      <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
      <span className="absolute inset-y-0 rounded-full" style={{ width: `${w}%`, left: l > 0 ? "50%" : `${50 - w}%`, background: sig ? "var(--accent)" : "var(--faint)" }} />
    </span>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2 py-1 text-xs text-ink">{children}</span>;
}

export function GeneLookup() {
  const { genes, summary, selected, early, late, thresholds } = useStore();
  const [detail, setDetail] = useState<{ sym: string; d: GeneDetail | null } | null>(null);
  const sym = genes && selected !== null ? genes.symbol[selected] : null;

  useEffect(() => {
    if (!sym || !summary) return;
    let live = true;
    loadDetail(sym, summary.shards).then((d) => live && setDetail({ sym, d }), () => live && setDetail({ sym, d: null }));
    return () => { live = false; };
  }, [sym, summary]);

  if (!genes || !early || !late || selected === null || !sym) return null;
  const d = detail?.sym === sym ? detail.d : null;
  const cut = -Math.log10(thresholds.alpha);
  const fate = (f: Fate, when: string) => (
    <Tag><span className="size-2 rounded-full" style={{ background: `var(--fate-${f})` }} />{when}: {FATE_INFO[f].name}</Tag>
  );

  return (
    <section id="lookup" className="mx-auto w-full max-w-[1440px] scroll-mt-20 px-4 md:px-8">
      <div key={sym} className="grid gap-8 rounded-2xl border border-line bg-surface p-6 lg:grid-cols-[1.2fr_1fr] lg:gap-10 lg:p-8">
        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <p className="text-sm text-muted">
              Gene record <span className="text-faint">/</span>{" "}
              <a href={`https://www.ensembl.org/Mus_musculus/Gene/Summary?g=${genes.ensembl[selected]}`} target="_blank" rel="noreferrer"
                className="underline underline-offset-4 transition-colors hover:text-ink">{genes.ensembl[selected]}</a>
            </p>
            <h2 className="mt-2 text-[40px] font-semibold leading-none text-ink">{sym}</h2>
            <p className="mt-3 min-h-6 text-base text-muted">{d?.d ?? " "}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-ink">Tags:</span>
            <Tag>{genes.human[selected] ? `Human gene ${genes.human[selected]}` : "No clear human version"}</Tag>
            {fate(FATE_LIST[early[selected]], "After 2 h sleep")}
            {fate(FATE_LIST[late[selected]], "After 6 h sleep")}
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-muted"><th className="pb-2 font-normal">Moment</th><th className="pb-2 font-normal">Lab</th><th className="pb-2 font-normal">Change vs mice that slept</th><th className="pb-2 text-right font-normal">Reliable</th></tr>
            </thead>
            <tbody>
              {ROWS.map(({ c, label, lab }) => {
                const l = genes.lfc[c][selected], n = genes.nlp[c][selected];
                const sig = !Number.isNaN(n) && n > cut;
                return (
                  <tr key={c} className="border-t border-line">
                    <td className="py-2.5 pr-3 text-ink">{label}</td>
                    <td className="py-2.5 pr-3 text-muted">{lab}</td>
                    <td className="py-2.5 pr-3"><span className="flex items-center gap-3"><Bar l={l} sig={sig} /><span className="text-ink">{words(l)}</span></span></td>
                    <td className="py-2.5 text-right">{sig ? <span className="text-ink">Yes <span className="text-xs text-faint">FDR {fdrText(n)}</span></span> : <span className="text-muted">No</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-sm text-muted">{FATE_INFO[FATE_LIST[early[selected]]].plain}{genes.replicated[selected] === 1 && ". Both labs saw it change after sleep loss"}</p>
        </div>
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-line-strong p-5">
            <h3 className="text-base font-semibold text-ink">Each dot is one mouse</h3>
            <p className="mb-4 mt-1 text-xs text-muted">Normalised expression; the short line is the group average</p>
            <MiceDots detail={d} />
          </div>
          <p className="text-center text-xs text-muted">Values from the DESeq2 normalised counts in GSE237419</p>
        </div>
      </div>
    </section>
  );
}
