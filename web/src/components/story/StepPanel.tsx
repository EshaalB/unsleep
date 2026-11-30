// The centred caption under the sky: a short title, one line, and one visual per step.
// Numbers, clocks, dot rows and team buttons carry the meaning instead of paragraphs.
// Each new step rises in with GSAP; titles reveal line by line with SplitText.
// "What does that mean?" opens the detail for anyone who wants it.
// Reduced motion shows every step without the entrance.
"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import Link from "next/link";
import { useRef } from "react";
import type { Team } from "@/lib/data";
import { Counter } from "../rb/Counter";
import { CountUp } from "../rb/CountUp";
import { Reveal } from "../ui/Reveal";
import type { Numbers, Step } from "./steps";

gsap.registerPlugin(useGSAP, SplitText);

const clock = (h: number) => `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
const Dot = ({ c }: { c: string }) => <i className="inline-block size-2.5 rounded-full" style={{ background: c }} />;

interface Props {
  step: Step;
  s: number;
  n: Numbers;
  teams: Team[];
  team: string;
  setTeam: (t: string) => void;
}

function Visual({ step, s, n, teams, team, setTeam }: Props) {
  switch (step.id) {
    case "awake":
      return <Counter value={clock(s * 5)} className="font-display text-[56px] text-ink" />;
    case "sleep":
      return (
        <div className="flex flex-col items-center gap-4">
          <Counter value={`+${clock(s * 2)}`} className="font-display text-[56px] text-ink" />
          <div className={`flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm transition-opacity duration-500 ${s > 0.97 ? "opacity-100" : "opacity-0"}`}>
            <span className="flex items-center gap-2"><Dot c="var(--fate-rescued)" />{n.rescued.toLocaleString("en-US")} settled back</span>
            <span className="flex items-center gap-2"><Dot c="var(--fate-unclear)" />{n.unclear.toLocaleString("en-US")} partly back</span>
            <span className="flex items-center gap-2"><Dot c="var(--fate-persistent)" />{n.persistent.toLocaleString("en-US")} still out</span>
          </div>
        </div>
      );
    case "night":
      return <CountUp to={n.changed} className="font-display text-[64px] leading-none text-accent" />;
    case "gene":
      return (
        <div className="flex flex-col items-center gap-2 text-xs text-muted">
          {[["normal", 3], [`after 5 h awake, ${n.arcX.toFixed(1)}×`, Math.round(3 * n.arcX)]].map(([label, k]) => (
            <div key={label} className="flex items-center gap-3">
              <span className="w-32 text-right">{label}</span>
              <span className="flex w-40 gap-1">{Array.from({ length: k as number }, (_, i) => <Dot key={i} c="var(--accent)" />)}</span>
            </div>
          ))}
        </div>
      );
    case "fair":
      return (
        <div className="flex justify-center gap-10 text-xs">
          {[["kept awake", "var(--accent)"], ["slept", "var(--support)"]].map(([label, c]) => (
            <span key={label} className="flex flex-col items-center gap-2" style={{ color: c }}>
              <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden><circle cx="24" cy="24" r="21" fill="none" stroke={c} strokeWidth="2.5" /><path d="M24 24V10M24 24h11" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" /></svg>
              {label}
            </span>
          ))}
        </div>
      );
    case "teams":
      return (
        <div role="radiogroup" aria-label="Gene teams" className="flex flex-wrap justify-center gap-2">
          {teams.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={t.id === team} onClick={() => setTeam(t.id)}
              className={`press rounded-lg px-3 py-1.5 text-sm transition-colors ${t.id === team ? "bg-raised text-ink" : "text-muted hover:text-ink"}`}>
              {t.name.replace(/ (crew|responders|builders|packers)$/, "")}
            </button>
          ))}
        </div>
      );
    case "meaning":
      return (
        <div className="flex flex-col items-center gap-2 text-base text-ink">
          <span className="flex items-center gap-2"><Dot c="var(--fate-rescued)" />Fast alarm genes settle within hours</span>
          <span className="flex items-center gap-2"><Dot c="var(--fate-persistent)" />Repair, stress and cholesterol genes lag</span>
          <span className="flex items-center gap-2"><Dot c="var(--fate-recovery)" />{n.recovery} genes change only during sleep</span>
        </div>
      );
    default:
      return null;
  }
}

export function StepPanel(props: Props) {
  const { step, n, teams, team } = props;
  const box = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const active = teams.find((t) => t.id === team);

  useGSAP(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const split = SplitText.create(title.current, { type: "lines", mask: "lines" });
    gsap.from(split.lines, { yPercent: 100, duration: 0.6, ease: "power3.out", stagger: 0.06 });
    gsap.from(box.current!.querySelectorAll("[data-rise]"), { y: 14, autoAlpha: 0, duration: 0.5, ease: "power3.out", stagger: 0.06, delay: 0.1 });
    return () => split.revert();
  }, { dependencies: [step.id], scope: box, revertOnUpdate: true });

  return (
    <div ref={box} className="flex w-full max-w-xl flex-col items-center gap-3 text-center">
      <h2 key={step.id} ref={title} className="text-xl leading-tight text-ink sm:text-2xl">{step.title}</h2>
      <div data-rise className="flex min-h-12 items-center justify-center"><Visual {...props} /></div>
      <p data-rise className="text-base text-muted text-balance">
        {step.id === "teams" && active ? `${active.name}: ${active.plain.toLowerCase()}, ${active.genes.length} genes` : step.line(n)}
      </p>
      <div data-rise className="flex items-center gap-5">
        {step.more && <Reveal label="What does that mean?">{step.more(n)}</Reveal>}
        {step.id === "meaning" && <Link href="/how-it-works" className="text-sm text-support hover:text-ink">How we know</Link>}
      </div>
    </div>
  );
}
