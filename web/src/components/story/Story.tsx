// "A night in the brain": a centred scrolling story told on a sky of 16,624 genes.
// The stage stays fixed in the middle of the screen while scrolling moves through nine steps.
// GSAP ScrollTrigger turns scroll into a step; it only re-renders when something visible changes.
// Scrubbing steps tie the sky to scrolling: hours awake, hours of sleep, sky into chart.
// The rail at the bottom shows progress and jumps to any step with the same smooth scroll.
"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMemo, useRef, useState } from "react";
import { countFates } from "@/lib/classify";
import { constellation } from "@/lib/constellation";
import { prepareSky, type SkyState } from "@/lib/skyDraw";
import { useStore } from "@/lib/store";
import { scrollToY } from "../motion/SmoothScroll";
import { SkyCanvas } from "./SkyCanvas";
import { StepPanel } from "./StepPanel";
import { numbers, STEPS } from "./steps";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STEP_VH = 90;
const scrub = (l: number) => Math.min(1, Math.max(0, (l - 0.15) / 0.65));
const SCRUB = new Set(["awake", "sleep", "chart"]);

export function Story() {
  const { genes, summary, early } = useStore();
  const section = useRef<HTMLElement>(null);
  const [place, setPlace] = useState({ index: 0, s: 0 });
  const last = useRef(place);
  const [team, setTeam] = useState("repair");
  const sky = useMemo(() => (genes ? prepareSky(genes) : null), [genes]);

  useGSAP(() => {
    ScrollTrigger.create({
      trigger: section.current, start: "top top", end: "bottom bottom",
      onUpdate: (st) => {
        const p = Math.min(STEPS.length - 0.001, st.progress * STEPS.length);
        const index = Math.floor(p);
        const sv = SCRUB.has(STEPS[index].id) ? scrub(p - index) : 0;
        if (index !== last.current.index || Math.abs(sv - last.current.s) > 0.003 || (sv !== last.current.s && (sv === 0 || sv === 1))) {
          last.current = { index, s: sv };
          setPlace(last.current);
        }
      },
    });
  }, { scope: section });

  const arc = genes?.bySymbol.get("ARC") ?? null;
  const active = summary?.teams?.find((t) => t.id === team);
  const teamSet = useMemo(() => {
    const set = new Set<number>();
    active?.genes.forEach((g) => { const i = genes?.bySymbol.get(g.toUpperCase()); if (i !== undefined) set.add(i); });
    return set;
  }, [active, genes]);
  const lines = useMemo(() => (sky ? constellation(sky, teamSet) : []), [sky, teamSet]);

  const { index, s } = place;
  const step = STEPS[index];

  const view = useMemo(() => {
    const base: SkyState = { t: 1, chart: 0, focus: null, lines: [], selected: null };
    switch (step.id) {
      case "intro": return { target: { ...base, t: 0 }, stat: genes ? { value: genes.n, label: "genes in this sky" } : undefined };
      case "awake": return { target: { ...base, t: s } };
      case "gene": return { target: { ...base, focus: new Set(arc === null ? [] : [arc]), selected: arc }, label: genes && arc !== null ? `Arc, ${Math.pow(2, genes.lfc.sd5[arc]).toFixed(1)}× more active` : undefined };
      case "fair": return { target: { ...base, focus: new Set<number>() } };
      case "night": return { target: base };
      case "sleep": return { target: { ...base, t: 1 + s } };
      case "teams": {
        const first = active ? genes?.bySymbol.get(active.genes[0].toUpperCase()) ?? null : null;
        return { target: { ...base, t: 2, focus: teamSet, lines, selected: first }, label: active?.name, stat: active ? { value: active.genes.length, label: "genes in this team" } : undefined };
      }
      case "chart": return { target: { ...base, t: 2, chart: s } };
      default: return { target: { ...base, t: 2 } };
    }
  }, [step.id, s, arc, genes, active, teamSet, lines]);

  if (!sky || !genes || !summary || !early) return null;
  const n = numbers(summary, countFates(early), arc === null ? 1 : Math.pow(2, genes.lfc.sd5[arc]), Math.floor((genes.human.filter(Boolean).length / genes.n) * 100));
  const jump = (i: number) => {
    const el = section.current!;
    const room = el.offsetHeight - window.innerHeight;
    scrollToY(el.offsetTop + room * ((i + 0.5) / STEPS.length));
  };

  return (
    <section ref={section} aria-label="A night in the brain" className="relative" style={{ height: `${STEPS.length * STEP_VH + 100}svh` }}>
      <div className="sticky top-0 flex h-svh flex-col items-center gap-4 px-4 pb-5 pt-16 md:px-8">
        <div className="relative min-h-0 w-full max-w-5xl flex-1">
          <SkyCanvas sky={sky} target={view.target} label={view.label} stat={view.stat} />
        </div>
        <StepPanel step={step} s={s} n={n} teams={summary.teams ?? []} team={team} setTeam={setTeam} />
        <nav aria-label="Story steps" className="grid w-full max-w-md grid-cols-9 gap-1">
          {STEPS.map((st, i) => (
            <button key={st.id} type="button" onClick={() => jump(i)} aria-label={st.title} aria-current={i === index ? "step" : undefined} className="group py-4">
              <span className={`block h-0.5 rounded-full transition-colors ${i === index ? "bg-accent" : i < index ? "bg-support" : "bg-line-strong group-hover:bg-support"}`} />
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
