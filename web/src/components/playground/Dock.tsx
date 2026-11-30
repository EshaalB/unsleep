// The control dock at the bottom of the playground: everything that changes the sky.
// A night timeline from 0 to 7 hours (5 awake, then 2 asleep) with a play button.
// A sky or chart switch, and a row of gene teams to light up as constellations.
// Every control works with the keyboard; the dock is the only glassy surface.
// State lives in the playground; the dock only reports what the user picks.
"use client";

import type { Team } from "@/lib/data";

const clock = (h: number) => {
  const awake = Math.min(h, 5), slept = Math.max(0, h - 5);
  const fmt = (x: number) => `${Math.floor(x)}:${String(Math.floor((x % 1) * 60)).padStart(2, "0")}`;
  return slept > 0 ? `5:00 awake, ${fmt(slept)} asleep` : `${fmt(awake)} awake`;
};

interface Props {
  hours: number;
  setHours: (h: number) => void;
  playing: boolean;
  togglePlay: () => void;
  chart: boolean;
  setChart: (c: boolean) => void;
  teams: Team[];
  team: string | null;
  setTeam: (t: string | null) => void;
}

const seg = (on: boolean) => `press rounded-md px-3 py-1.5 text-sm transition-colors ${on ? "bg-raised text-ink" : "text-muted hover:text-ink"}`;

export function Dock({ hours, setHours, playing, togglePlay, chart, setChart, teams, team, setTeam }: Props) {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-3 rounded-2xl border border-line bg-[color-mix(in_srgb,var(--surface)_82%,transparent)] p-4 shadow-soft backdrop-blur-md">
      <div className="flex items-center gap-4">
        <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play the night"}
          className="press grid size-10 shrink-0 place-items-center rounded-full bg-accent text-canvas shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]">
          {playing ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><rect x="2" y="1" width="3" height="10" rx="1" /><rect x="7" y="1" width="3" height="10" rx="1" /></svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><path d="M3.5 1.5v9l7-4.5z" /></svg>
          )}
        </button>
        <div className="flex-1">
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-1/2 flex h-1 -translate-y-1/2 overflow-hidden rounded-full">
              <span className="h-full" style={{ width: `${(5 / 7) * 100}%`, background: "color-mix(in srgb, var(--accent) 35%, transparent)" }} />
              <span className="h-full flex-1" style={{ background: "color-mix(in srgb, var(--support) 35%, transparent)" }} />
            </div>
            <input type="range" className="range relative" min={0} max={7} step={0.01} value={hours}
              onChange={(e) => setHours(Number(e.target.value))} aria-label="Time through the night" aria-valuetext={clock(hours)} />
          </div>
          <div className="flex justify-between text-xs text-muted">
            <span>kept awake</span><span>catch-up sleep</span>
          </div>
        </div>
        <span className="hidden w-44 shrink-0 text-right text-sm text-ink tabular-nums sm:block">{clock(hours)}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="View" className="flex gap-1">
          <button type="button" role="radio" aria-checked={!chart} onClick={() => setChart(false)} className={seg(!chart)}>Sky</button>
          <button type="button" role="radio" aria-checked={chart} onClick={() => setChart(true)} className={seg(chart)}>Chart</button>
        </div>
        <div role="radiogroup" aria-label="Light up a team" className="flex flex-wrap gap-1">
          <button type="button" role="radio" aria-checked={team === null} onClick={() => setTeam(null)} className={seg(team === null)}>All genes</button>
          {teams.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={team === t.id} onClick={() => setTeam(t.id)} className={seg(team === t.id)}>
              {t.name.replace(/ (crew|responders|builders|packers)$/, "")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
