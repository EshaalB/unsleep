// The gene lookup section of the home page.
// Search on top; below, what the gene is, what happened to it, and every mouse's value.
// The fate after 2 h and after 6 h of sleep is shown in that fate's colour.
// The human version of the gene is named, which is why mouse results can matter for people.
// Exact fold changes and FDRs for all five comparisons sit behind "Show the statistics".
"use client";

import { useEffect, useState } from "react";
import { FATE_INFO, FATE_LIST, type Fate } from "@/lib/classify";
import { CONTRAST_META, CONTRASTS, fdrText, loadDetail, type GeneDetail } from "@/lib/data";
import { useStore } from "@/lib/store";
import { DecryptedText } from "../rb/DecryptedText";
import { Reveal } from "../ui/Reveal";
import { GeneSearch } from "./GeneSearch";
import { GeneTimeline } from "./GeneTimeline";
import { MiceDots } from "./MiceDots";

function FateRow({ when, fate }: { when: string; fate: Fate }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
      <span className="text-sm text-muted">{when}</span>
      <span className="flex items-center gap-2 text-sm font-medium text-ink">
        <span className="size-2 rounded-full" style={{ background: `var(--fate-${fate})` }} />
        {FATE_INFO[fate].name}
      </span>
    </div>
  );
}

export function GeneLookup() {
  const { genes, summary, selected, early, late } = useStore();
  const [detail, setDetail] = useState<{ sym: string; d: GeneDetail | null } | null>(null);
  const sym = genes && selected !== null ? genes.symbol[selected] : null;

  useEffect(() => {
    if (!sym || !summary) return;
    let live = true;
    loadDetail(sym, summary.shards).then((d) => live && setDetail({ sym, d }), () => live && setDetail({ sym, d: null }));
    return () => { live = false; };
  }, [sym, summary]);

  if (!genes || !early || !late) return null;
  const d = detail?.sym === sym ? detail.d : null;

  return (
    <section id="lookup" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 md:px-8">
      <div className="baseline mb-12" />
      <div className="flex flex-col items-center text-center">
        <h2 className="text-2xl text-ink">Look up any gene</h2>
        <p className="mb-6 mt-2 text-base text-muted">Every light has its own story. Mouse or human names both work</p>
        <GeneSearch />
      </div>
      {selected !== null && sym && (
        <div key={sym} className="mt-10 grid gap-10 animate-[app-in_240ms_ease-out] lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <div className="flex flex-col gap-5">
            <div>
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h3 className="text-2xl leading-none text-ink">{sym}</h3>
                <a href={`https://www.ensembl.org/Mus_musculus/Gene/Summary?g=${genes.ensembl[selected]}`} target="_blank" rel="noreferrer"
                  className="text-xs font-medium text-support hover:text-ink">{genes.ensembl[selected]}</a>
              </div>
              <p className="mt-2 min-h-6 text-base text-support">{d?.d ? <DecryptedText text={d.d} speed={18} /> : " "}</p>
              <p className="mt-1 text-sm text-muted">
                {genes.human[selected] ? <>People have it too, as <span className="font-medium text-ink">{genes.human[selected]}</span></> : "No clear human version"}
              </p>
            </div>
            <div className="border-b border-line">
              <FateRow when="After 2 h of catch-up sleep" fate={FATE_LIST[early[selected]]} />
              <FateRow when="After 6 h of catch-up sleep" fate={FATE_LIST[late[selected]]} />
            </div>
            <p className="-mt-2 text-sm text-muted">
              {FATE_INFO[FATE_LIST[early[selected]]].plain}
              {genes.replicated[selected] === 1 && ". Both labs saw it change after sleep loss"}
            </p>
            <GeneTimeline gene={selected} />
          </div>
          <div className="flex flex-col gap-5">
            <div>
              <h3 className="text-lg text-ink">Each dot is one mouse</h3>
              <p className="mt-1 text-sm text-muted">Height shows how active the gene is in that mouse</p>
            </div>
            <MiceDots detail={d} />
            <Reveal>
              <table className="w-full text-left text-xs">
                <thead><tr className="text-muted"><th className="py-1 font-normal">Comparison</th><th className="text-right font-normal">log2 FC</th><th className="text-right font-normal">FDR</th></tr></thead>
                <tbody>
                  {CONTRASTS.map((c) => (
                    <tr key={c} className="border-t border-line text-ink">
                      <td className="py-1.5">{CONTRAST_META[c].stats}</td>
                      <td className="text-right">{Number.isNaN(genes.lfc[c][selected]) ? "n/a" : genes.lfc[c][selected].toFixed(2)}</td>
                      <td className="text-right">{fdrText(genes.nlp[c][selected])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
          </div>
        </div>
      )}
    </section>
  );
}
