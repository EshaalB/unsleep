// The playground: the whole night sky on one screen, with every control within reach.
// Scrub or play the night, switch between sky and chart, light up a team, or search a gene.
// A small card shows the searched gene's numbers; the sky rings it and labels it.
// Space plays and pauses; the arrow keys step through the night.
// Uses the same data, renderer and colours as the story on the home page.
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FATE_INFO, FATE_LIST } from "@/lib/classify";
import { constellation } from "@/lib/constellation";
import { fdrText } from "@/lib/data";
import { prepareSky, type SkyState } from "@/lib/skyDraw";
import { useStore } from "@/lib/store";
import { GeneSearch } from "../home/GeneSearch";
import { SkyCanvas } from "../story/SkyCanvas";
import { Dock } from "./Dock";

export function Playground() {
  const { genes, summary, early, selected } = useStore();
  const [hours, setHours] = useState(5);
  const [playing, setPlaying] = useState(false);
  const [chart, setChart] = useState(false);
  const [team, setTeam] = useState<string | null>(null);
  const raf = useRef(0);
  const sky = useMemo(() => (genes ? prepareSky(genes) : null), [genes]);
  const active = summary?.teams?.find((t) => t.id === team) ?? null;

  const focus = useMemo(() => {
    if (!active || !genes) return null;
    const set = new Set<number>();
    active.genes.forEach((g) => { const i = genes.bySymbol.get(g.toUpperCase()); if (i !== undefined) set.add(i); });
    return set;
  }, [active, genes]);
  const lines = useMemo(() => (sky && focus ? constellation(sky, focus) : []), [sky, focus]);

  const togglePlay = () => {
    if (playing) { cancelAnimationFrame(raf.current); setPlaying(false); return; }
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

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, button, [role=combobox]")) return;
      if (e.key === " ") { e.preventDefault(); document.querySelector<HTMLButtonElement>("[aria-label='Play the night'], [aria-label='Pause']")?.click(); }
      if (e.key === "ArrowRight") setHours((h) => Math.min(7, h + 0.25));
      if (e.key === "ArrowLeft") setHours((h) => Math.max(0, h - 0.25));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  if (!sky || !genes || !summary || !early) return null;
  const t = hours <= 5 ? hours / 5 : 1 + (hours - 5) / 2;
  const target: SkyState = { t, chart: chart ? 1 : 0, focus, lines, selected };
  const g = selected;

  return (
    <div className="flex h-[calc(100svh-3.5rem)] flex-col items-center gap-3 px-4 pb-4 pt-3 md:px-8">
      <div className="w-full max-w-md"><GeneSearch /></div>
      <div className="relative min-h-0 w-full max-w-6xl flex-1">
        <SkyCanvas sky={sky} target={target} stat={active ? { value: active.genes.length, label: active.name } : undefined} />
        {g !== null && (
          <div className="absolute left-2 top-2 hidden w-56 rounded-xl sm:block border border-line bg-[color-mix(in_srgb,var(--surface)_85%,transparent)] p-3 text-xs shadow-soft backdrop-blur-sm">
            <div className="flex items-baseline justify-between"><span className="text-base font-medium text-ink">{genes.symbol[g]}</span><span className="text-muted">{genes.human[g] ?? ""}</span></div>
            <div className="mt-1 flex items-center gap-1.5 text-ink"><i className="inline-block size-2 rounded-full" style={{ background: `var(--fate-${FATE_LIST[early[g]]})` }} />{FATE_INFO[FATE_LIST[early[g]]].name} after 2 h sleep</div>
            <div className="mt-1 text-muted">5 h awake: {Math.pow(2, genes.lfc.sd5[g]).toFixed(2)}× normal, FDR {fdrText(genes.nlp.sd5[g])}</div>
          </div>
        )}
      </div>
      <Dock hours={hours} setHours={(h) => { cancelAnimationFrame(raf.current); setPlaying(false); setHours(h); }} playing={playing} togglePlay={togglePlay}
        chart={chart} setChart={setChart} teams={summary.teams ?? []} team={team} setTeam={setTeam} />
    </div>
  );
}
