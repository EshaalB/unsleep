"use client";

import { scaleLinear } from "d3-scale";
import { useEffect, useState } from "react";
import { FATE_INFO, FATE_LIST, type Fate } from "@/lib/classify";
import { CONTRAST_META, type ContrastId, type GeneDetail, type GroupId, loadDetail } from "@/lib/data";
import { Say, useStore } from "@/lib/store";
import { useSize } from "@/lib/useSize";
import { fdr } from "./Volcano";

// x position of each measurement on a "hours awake | hours of recovery sleep" axis
const XPOS: Record<ContrastId | "base", number> = { base: 0, sd3: 3, sd5: 5, sd6: 6, rs2: 9, rs6: 13 };
const SERIES: { id: string; plain: string; sci: string; points: ContrastId[]; dash?: string }[] = [
  { id: "pfc", plain: "Front of the brain (lab A)", sci: "PFC · GSE113754 batch", points: ["sd5", "rs2"] },
  { id: "ctx", plain: "Wider cortex (lab B)", sci: "Cortex · GSE140345 batch", points: ["sd3", "sd6", "rs6"], dash: "4 3" },
];

function FateBadge({ fate }: { fate: Fate }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm" style={{ borderColor: `var(--fate-${fate})`, color: fate === "unaffected" || fate === "na" ? "var(--ink-2)" : `var(--fate-${fate})` }}>
      <span className="size-2 rounded-full" style={{ background: `var(--fate-${fate})` }} />
      {FATE_INFO[fate].name}
    </span>
  );
}

function Trajectory({ gene }: { gene: number }) {
  const { genes, thresholds, mode } = useStore();
  const [ref, { w }] = useSize<HTMLDivElement>();
  if (!genes) return null;
  const H = 220;
  const m = { l: 52, r: 12, t: 16, b: 34 };
  const vals = (["sd3", "sd5", "sd6", "rs2", "rs6"] as ContrastId[]).map((c) => genes.lfc[c][gene]).filter((v) => !Number.isNaN(v));
  const yMax = Math.max(1, ...vals.map(Math.abs)) * 1.15;
  const x = scaleLinear().domain([0, 13]).range([m.l, Math.max(m.l + 10, w - m.r)]);
  const y = scaleLinear().domain([-yMax, yMax]).range([H - m.b, m.t]);
  const cut = -Math.log10(thresholds.alpha);
  const breakX = x(7.2);

  return (
    <div ref={ref} className="w-full">
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={`Change in ${genes.symbol[gene]} over time compared with matched controls`}>
          <rect x={m.l} y={m.t} width={breakX - m.l} height={H - m.t - m.b} fill="var(--track-wake)" opacity={0.35} />
          <rect x={breakX} y={m.t} width={x(13) - breakX} height={H - m.t - m.b} fill="var(--track-sleep)" opacity={0.35} />
          <text x={m.l + 6} y={m.t + 14} className="fill-ink-3 font-mono text-[10px]">{mode === "plain" ? "kept awake" : "SD"}</text>
          <text x={breakX + 6} y={m.t + 14} className="fill-ink-3 font-mono text-[10px]">{mode === "plain" ? "catch-up sleep" : "RS"}</text>
          <line x1={m.l} x2={x(13)} y1={y(0)} y2={y(0)} stroke="var(--ink-3)" strokeWidth={1} />
          <text x={m.l - 6} y={y(0) + 3} textAnchor="end" className="fill-ink-3 font-mono text-[10px]">{mode === "plain" ? "normal" : "0"}</text>
          {y.ticks(4).filter((v) => v !== 0).map((v) => (
            <text key={v} x={m.l - 6} y={y(v) + 3} textAnchor="end" className="fill-ink-3 font-mono text-[10px]">{mode === "plain" ? `${v > 0 ? "×" : "÷"}${Math.pow(2, Math.abs(v)).toFixed(1)}` : v}</text>
          ))}
          {(["sd3", "sd5", "sd6", "rs2", "rs6"] as ContrastId[]).map((c) => (
            <text key={c} x={x(XPOS[c])} y={H - 12} textAnchor="middle" className="fill-ink-3 font-mono text-[10px]">{c.startsWith("sd") ? `${CONTRAST_META[c].hours}h` : `+${c.slice(2)}h`}</text>
          ))}
          {SERIES.map((s) => {
            const pts = [{ c: "base" as const, v: 0, sig: false }, ...s.points.map((c) => ({ c, v: genes.lfc[c][gene], sig: genes.nlp[c][gene] > cut }))].filter((p) => !Number.isNaN(p.v));
            return (
              <g key={s.id}>
                <polyline fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray={s.dash} opacity={s.dash ? 0.6 : 1} points={pts.map((p) => `${x(XPOS[p.c])},${y(p.v)}`).join(" ")} />
                {pts.slice(1).map((p) => (
                  <circle key={p.c} cx={x(XPOS[p.c])} cy={y(p.v)} r={4.5} fill={p.sig ? "var(--ink)" : "var(--bg)"} stroke="var(--ink)" strokeWidth={1.5} opacity={s.dash ? 0.7 : 1}>
                    <title>{`${CONTRAST_META[p.c as ContrastId].sci}: log2FC ${p.v.toFixed(2)}, FDR ${fdr(genes.nlp[p.c as ContrastId][gene])}`}</title>
                  </circle>
                ))}
              </g>
            );
          })}
        </svg>
      )}
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-3">
        {SERIES.map((s) => (
          <span key={s.id} className="flex items-center gap-2">
            <svg width="22" height="6" aria-hidden><line x1="0" x2="22" y1="3" y2="3" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray={s.dash} /></svg>
            <Say plain={s.plain} sci={s.sci} />
          </span>
        ))}
        <span className="flex items-center gap-2">
          <svg width="10" height="10" aria-hidden><circle cx="5" cy="5" r="4" fill="var(--ink)" /></svg>
          <Say plain="real change" sci={`FDR < ${thresholds.alpha}`} />
          <svg width="10" height="10" aria-hidden><circle cx="5" cy="5" r="4" fill="none" stroke="var(--ink)" /></svg>
          <Say plain="could be chance" sci="n.s." />
        </span>
      </div>
    </div>
  );
}

const BLOCKS: GroupId[][] = [["HC5", "SD5", "HC7", "RS2"], ["HC3", "SD3", "HC6", "SD6", "HC12", "RS6"]];

function SampleStrip({ detail }: { detail: GeneDetail }) {
  return (
    <div className="grid grid-cols-[4fr_6fr] gap-4">
      {BLOCKS.map((groups, b) => {
        const all = groups.flatMap((g) => detail.s[g] ?? []);
        if (!all.length) return <div key={b} />;
        const lo = Math.min(...all), hi = Math.max(...all);
        const y = scaleLinear().domain([lo - 0.1, hi + 0.1]).range([90, 6]);
        return (
          <div key={b}>
            <div className="mb-1 font-mono text-[10px] text-ink-3">{b === 0 ? "PFC" : "Cortex"} · VST expression</div>
            <svg viewBox={`0 0 ${groups.length * 40} 110`} className="w-full" role="img" aria-label="Per-sample normalised expression">
              {groups.map((g, k) => {
                const vals = detail.s[g] ?? [];
                const mean = vals.reduce((a, v) => a + v, 0) / (vals.length || 1);
                const treated = !g.startsWith("HC");
                return (
                  <g key={g} transform={`translate(${k * 40 + 20},0)`}>
                    <line x1={-10} x2={10} y1={y(mean)} y2={y(mean)} stroke="var(--ink)" strokeWidth={1.5} />
                    {vals.map((v, j) => (
                      <circle key={j} cx={(j - (vals.length - 1) / 2) * 3.5} cy={y(v)} r={2.6} fill={treated ? "var(--accent)" : "var(--ink-3)"} opacity={0.9} />
                    ))}
                    <text y={106} textAnchor="middle" className="fill-ink-3 font-mono text-[9px]">{g}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        );
      })}
    </div>
  );
}

export function GeneCard() {
  const { genes, summary, selected, early, late, mode } = useStore();
  const [detail, setDetail] = useState<{ sym: string; d: GeneDetail | null } | null>(null);

  useEffect(() => {
    if (!genes || !summary || selected === null) return;
    const sym = genes.symbol[selected];
    let live = true;
    loadDetail(sym, summary.shards).then((d) => live && setDetail({ sym, d }));
    return () => { live = false; };
  }, [genes, summary, selected]);

  if (!genes || selected === null || !early || !late) {
    return <div className="grid h-full min-h-80 place-items-center text-ink-3">Search for a gene to see its night.</div>;
  }
  const sym = genes.symbol[selected];
  const d = detail?.sym === sym ? detail.d : null;
  const fe = FATE_LIST[early[selected]];
  const fl = FATE_LIST[late[selected]];
  const human = genes.human[selected];

  return (
    <article className="flex min-w-0 flex-col gap-5" aria-live="polite">
      <header>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h3 className="font-mono text-5xl font-medium tracking-tight leading-none text-ink">{sym}</h3>
          <a
            href={`https://www.ensembl.org/Mus_musculus/Gene/Summary?g=${genes.ensembl[selected]}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-xs text-ink-3 underline decoration-line-2 underline-offset-4 hover:text-ink"
          >
            {genes.ensembl[selected]}
          </a>
        </div>
        <p className="mt-3 min-h-5 text-ink-2">{d?.d || " "}</p>
        <p className="mt-2 text-sm text-ink-3">
          {human ? (
            <Say
              plain={<>Humans have this gene too: <span className="font-mono text-ink-2">{human}</span>. That&apos;s why mouse results can tell us something about people.</>}
              sci={<>Human ortholog (g:Orth): <span className="font-mono text-ink-2">{human}</span></>}
            />
          ) : (
            <Say plain="No clear human version of this gene." sci="No 1:1 human ortholog found (g:Orth)." />
          )}
        </p>
      </header>

      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <dt className="text-xs text-ink-3"><Say plain="After 2 h of catch-up sleep" sci="Fate at RS2 · PFC" /></dt>
          <dd><FateBadge fate={fe} /></dd>
        </div>
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <dt className="text-xs text-ink-3"><Say plain="After 6 h of catch-up sleep" sci="Fate at RS6 · cortex" /></dt>
          <dd><FateBadge fate={fl} /></dd>
        </div>
      </dl>
      <p className="-mt-2 text-sm text-ink-2">{mode === "plain" ? FATE_INFO[fe].plain : FATE_INFO[fe].sci}</p>
      {genes.replicated[selected] === 1 && (
        <p className="flex items-start gap-2 text-sm text-ink-2">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="var(--fate-rescued)" strokeWidth="1.8" className="mt-0.5 shrink-0" aria-hidden><path d="m3 8.5 3 3 7-7" /></svg>
          <Say
            plain="Confirmed by two separate labs: both saw this gene change after sleep loss."
            sci="Replicated: FDR < 0.05, same sign in SD5 (PFC, lab A) and SD6 (cortex, lab B)."
          />
        </p>
      )}

      <Trajectory gene={selected} />

      {mode === "sci" && (
        <>
          <table className="w-full font-mono text-xs tabular">
            <thead className="text-ink-3">
              <tr><th className="py-1 text-left font-normal">contrast</th><th className="text-right font-normal">log2FC</th><th className="text-right font-normal">FDR</th></tr>
            </thead>
            <tbody>
              {(["sd3", "sd5", "sd6", "rs2", "rs6"] as ContrastId[]).map((c) => (
                <tr key={c} className="border-t border-line text-ink-2">
                  <td className="py-1">{CONTRAST_META[c].sci}</td>
                  <td className="text-right">{Number.isNaN(genes.lfc[c][selected]) ? "n/a" : genes.lfc[c][selected].toFixed(3)}</td>
                  <td className="text-right">{fdr(genes.nlp[c][selected])}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {d && <SampleStrip detail={d} />}
        </>
      )}
    </article>
  );
}
