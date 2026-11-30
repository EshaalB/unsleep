// The home page viewer: every measured gene in one field, with the whole experiment on one timeline.
// Four headline figures sit above; the field switches between a sky layout and a volcano plot.
// The side panel highlights a fate or an enriched pathway; search picks a single gene.
// Space plays and pauses the timeline; the left and right arrows step through it by 15 minutes.
// Uses the same classification and data as the How it works page.
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { countFates, FATE_INFO, FATE_LIST } from "@/lib/classify";
import { constellation } from "@/lib/constellation";
import { fdrText } from "@/lib/data";
import { litCount, prepareSky, type SkyState } from "@/lib/skyDraw";
import { useStore } from "@/lib/store";
import { GeneSearch } from "../home/GeneSearch";
import { Highlight, type Pick } from "./Highlight";
import { SkyCanvas } from "./SkyCanvas";
import { Timeline } from "./Timeline";

const num = (n: number) => n.toLocaleString("en-US");
const seg = (on: boolean) => `h-8 rounded-md px-3 text-sm transition-colors ${on ? "bg-raised text-ink" : "text-muted hover:text-ink"}`;

export function Viewer() {
  const { genes, summary, early, selected, thresholds } = useStore();
  const [hours, setHours] = useState(5);
  const [playing, setPlaying] = useState(false);
  const [chart, setChart] = useState(false);
  const [pick, setPick] = useState<Pick>(null);
  const raf = useRef(0);
  const sky = useMemo(() => (genes ? prepareSky(genes) : null), [genes]);
  const fates = useMemo(() => (early ? countFates(early) : null), [early]);
  const team = pick?.kind === "team" ? summary?.teams?.find((t) => t.id === pick.id) ?? null : null;

  const focus = useMemo(() => {
    if (!pick || !genes || !early) return null;
    const set = new Set<number>();
    if (pick.kind === "fate") early.forEach((c, i) => { if (FATE_LIST[c] === pick.id) set.add(i); });
    else team?.genes.forEach((g) => { const i = genes.bySymbol.get(g.toUpperCase()); if (i !== undefined) set.add(i); });
    return set;
  }, [pick, team, genes, early]);
  const lines = useMemo(() => (sky && focus && team ? constellation(sky, focus) : []), [sky, focus, team]);

  const stop = () => { cancelAnimationFrame(raf.current); setPlaying(false); };
  const togglePlay = () => {
    if (playing) return stop();
    let h = hours >= 7 ? 0 : hours, last = performance.now();
    setPlaying(true);
    const tick = (now: number) => {
      h = Math.min(7, h + ((now - last) / 1000) * 0.7);
      last = now;
      setHours(h);
      if (h < 7) raf.current = requestAnimationFrame(tick); else setPlaying(false);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const play = useRef(togglePlay);
  useEffect(() => { play.current = togglePlay; });

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, button, a, [role=combobox]")) return;
      if (e.key === " ") { e.preventDefault(); play.current(); }
      if (e.key === "ArrowRight") { cancelAnimationFrame(raf.current); setPlaying(false); setHours((h) => Math.min(7, h + 0.25)); }
      if (e.key === "ArrowLeft") { cancelAnimationFrame(raf.current); setPlaying(false); setHours((h) => Math.max(0, h - 0.25)); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const t = hours <= 5 ? hours / 5 : 1 + (hours - 5) / 2;
  const changed = useMemo(() => (sky ? litCount(sky, t, thresholds.alpha) : 0), [sky, t, thresholds.alpha]);
  if (!sky || !genes || !summary || !early || !fates) return null;
  const target: SkyState = { t, chart: chart ? 1 : 0, focus, lines, selected, tone: pick?.kind === "fate" ? pick.id : team?.fate };
  const sd5 = summary.contrasts.find((c) => c.id === "sd5");
  const hit = fates.rescued + fates.unclear + fates.persistent + fates.overshoot;
  const stats = [
    { v: num(genes.n), l: "genes measured", c: "var(--faint)" },
    { v: num(sd5?.sig ?? 0), l: "changed after 5 h awake", c: "var(--accent)" },
    { v: `${((fates.rescued / hit) * 100).toFixed(1)}%`, l: "back to baseline after 2 h sleep", c: "var(--fate-rescued)" },
    { v: num(fates.persistent), l: "still changed after 2 h sleep", c: "var(--fate-persistent)" },
    { v: num(fates.recovery), l: "changed only by sleep", c: "var(--fate-recovery)" },
  ];
  const g = selected;

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 pt-8 md:px-8" aria-label="Gene viewer">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl leading-tight text-ink">What recovery sleep restores in the mouse cortex</h1>
          <p className="mt-2 text-sm text-muted">RNA-seq of 42 mice kept awake, then allowed to sleep. Re-analysis of GEO GSE237419</p>
        </div>
        <div className="w-full lg:w-80"><GeneSearch compact /></div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.l} className="flex flex-col-reverse bg-surface px-4 py-3 first:col-span-2 sm:first:col-span-1">
            <dt className="mt-1 flex items-center gap-2 text-xs text-muted"><span className="size-1.5 rounded-full" style={{ background: s.c }} />{s.l}</dt>
            <dd className="font-mono text-xl text-ink">{s.v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex h-12 items-center justify-between gap-3 border-b border-line px-2">
            <div role="radiogroup" aria-label="Layout" className="flex gap-1">
              <button type="button" role="radio" aria-checked={!chart} onClick={() => setChart(false)} className={seg(!chart)}>Field</button>
              <button type="button" role="radio" aria-checked={chart} onClick={() => setChart(true)} className={seg(chart)}>Volcano plot</button>
            </div>
            <p className="hidden truncate pr-2 font-mono text-xs text-faint md:block">
              {chart ? "x log2 fold change  ·  y −log10 FDR" : `height = log2 fold change  ·  coral = FDR < ${thresholds.alpha}`}
            </p>
          </div>
          <div className="relative h-[clamp(320px,calc(100svh-430px),640px)]">
            <SkyCanvas sky={sky} target={target} />
            {g !== null && (
              <a href="#lookup" className="absolute left-3 top-3 hidden w-60 rounded-xl border border-line-strong bg-raised p-3 text-xs transition-colors hover:border-support sm:block">
                <span className="flex items-baseline justify-between"><span className="text-base text-ink">{genes.symbol[g]}</span><span className="font-mono text-faint">{genes.human[g] ?? ""}</span></span>
                <span className="mt-1 flex items-center gap-1.5 text-ink"><i className="inline-block size-2 rounded-full" style={{ background: `var(--fate-${FATE_LIST[early[g]]})` }} />{FATE_INFO[FATE_LIST[early[g]]].name} after 2 h sleep</span>
                <span className="mt-1 block font-mono text-muted">5 h awake {Math.pow(2, genes.lfc.sd5[g]).toFixed(2)}×, FDR {fdrText(genes.nlp.sd5[g])}</span>
              </a>
            )}
          </div>
          <Timeline hours={hours} setHours={(h) => { stop(); setHours(h); }} playing={playing} togglePlay={togglePlay} changed={changed} />
        </div>
        <Highlight fates={fates} teams={summary.teams ?? []} pick={pick} setPick={setPick} />
      </div>
    </section>
  );
}
