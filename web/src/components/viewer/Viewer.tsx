// The home page viewer: every measured gene in one field, with the whole experiment on one timeline.
// A short header states the main result; the field switches between a sky layout and a volcano plot.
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
import { Plain } from "./Plain";
import { SkyCanvas } from "./SkyCanvas";
import { Timeline } from "./Timeline";

const num = (n: number) => n.toLocaleString("en-US");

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
  const pctBack = ((fates.rescued / hit) * 100).toFixed(1);
  const TAGS = ["RNA-seq", "Sleep deprivation", "Recovery sleep", "PyDESeq2", "g:Profiler"];
  const g = selected;

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 pt-8 md:px-8" aria-label="Gene viewer">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm text-muted">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden><rect x="1" y="1" width="5" height="5" rx="1" /><rect x="8" y="1" width="5" height="5" rx="1" /><rect x="1" y="8" width="5" height="5" rx="1" /><rect x="8" y="8" width="5" height="5" rx="1" /></svg>
            GSE237419 <span className="text-faint">/</span> Mouse cortex
          </p>
          <h1 className="mt-2 text-[36px] font-semibold leading-[1.1] text-ink">What recovery sleep restores in the mouse cortex</h1>
          <p className="mt-2 max-w-3xl text-base text-muted">
            {num(sd5?.sig ?? 0)} of {num(genes.n)} genes changed after 5 hours awake. After 2 hours of recovery sleep, {pctBack}% were back to baseline and {num(fates.persistent)} were still changed
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="mr-1 font-semibold text-ink">Tags:</span>
            {TAGS.map((t) => <span key={t} className="rounded-md border border-line-strong bg-surface px-2 py-1 text-ink">{t}</span>)}
          </div>
          <Plain changedPct={`${Math.round(((sd5?.sig ?? 0) / (sd5?.tested || 1)) * 100)}%`} backPct={`${pctBack}%`}
            backLater={`${summary.findings.recovery_late.rescued ?? 0}%`} />
        </div>
        <div className="w-full shrink-0 lg:w-80"><GeneSearch compact /></div>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex h-14 items-center justify-between gap-3 border-b border-line px-3">
            <div role="radiogroup" aria-label="Layout" className="pair">
              <button type="button" role="radio" aria-checked={!chart} onClick={() => setChart(false)}>Field</button>
              <button type="button" role="radio" aria-checked={chart} onClick={() => setChart(true)}>Volcano plot</button>
            </div>
            <p className="hidden truncate pr-1 text-xs text-muted md:block">
              {chart ? "Across: log2 fold change. Up: −log10 FDR" : `Height: log2 fold change. Coral: FDR below ${thresholds.alpha}`}
            </p>
          </div>
          <div className="relative h-[clamp(340px,calc(100svh-520px),600px)]">
            <SkyCanvas sky={sky} target={target} />
            {g !== null && (
              <a href="#lookup" className="absolute left-3 top-3 hidden w-60 rounded-lg border border-line-strong bg-surface p-3 text-xs shadow-soft transition-colors hover:border-ink sm:block">
                <span className="flex items-baseline justify-between"><span className="text-base font-semibold text-ink">{genes.symbol[g]}</span><span className="text-faint">{genes.human[g] ?? ""}</span></span>
                <span className="mt-1 flex items-center gap-1.5 text-ink"><i className="inline-block size-2 rounded-full" style={{ background: `var(--fate-${FATE_LIST[early[g]]})` }} />{FATE_INFO[FATE_LIST[early[g]]].name} after 2 h sleep</span>
                <span className="mt-1 block text-muted">After 5 h awake: {Math.pow(2, genes.lfc.sd5[g]).toFixed(2)}×, FDR {fdrText(genes.nlp.sd5[g])}</span>
                <span className="mt-2 block font-medium text-ink underline underline-offset-4">Open gene record</span>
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
