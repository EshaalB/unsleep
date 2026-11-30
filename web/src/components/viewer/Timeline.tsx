// The timeline under the gene field: 5 hours kept awake, then 2 hours of recovery sleep.
// Two labelled bands sit over the track; ticks read 0 to 5 h awake, then +1 h and +2 h of sleep.
// Play runs the experiment at about 1.4 s per hour; dragging or the arrow keys stop it.
// The readout names the moment and how many genes are significantly changed at that point.
// State lives in the viewer; this component only reports what the user picks.
"use client";

const TICKS = [
  { h: 0, l: "0 h" }, { h: 1, l: "1 h" }, { h: 2, l: "2 h" }, { h: 3, l: "3 h" }, { h: 4, l: "4 h" },
  { h: 5, l: "5 h" }, { h: 6, l: "+1 h" }, { h: 7, l: "+2 h" },
];
const at = (h: number) => `calc(8px + (100% - 16px) * ${h / 7})`;

const span = (x: number) => {
  const m = Math.round(x * 60);
  const hh = Math.floor(m / 60), mm = m % 60;
  return hh && mm ? `${hh} h ${mm} min` : hh ? `${hh} h` : `${mm} min`;
};
export const clock = (h: number) => (h > 5 ? `5 h awake, then ${span(h - 5)} of sleep` : h === 0 ? "Start" : `${span(h)} awake`);

interface Props {
  hours: number;
  setHours: (h: number) => void;
  playing: boolean;
  togglePlay: () => void;
  changed: number;
}

export function Timeline({ hours, setHours, playing, togglePlay, changed }: Props) {
  return (
    <div className="flex items-center gap-4 border-t border-line px-4 py-3">
      <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play the experiment"}
        className="press grid size-9 shrink-0 place-items-center rounded-lg bg-band text-on-band transition-opacity hover:opacity-85">
        {playing ? (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><rect x="2" y="1" width="3" height="10" rx="1" /><rect x="7" y="1" width="3" height="10" rx="1" /></svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><path d="M3.5 1.5v9l7-4.5z" /></svg>
        )}
      </button>
      <div className="min-w-0 flex-1">
        <div className="relative mb-1 h-4 text-xs font-medium" aria-hidden>
          <span className="absolute text-accent" style={{ left: at(0) }}>Kept awake</span>
          <span className="absolute text-muted" style={{ left: at(5) }}>Recovery sleep</span>
        </div>
        <div className="relative">
          <div className="pointer-events-none absolute top-1/2 flex h-1.5 -translate-y-1/2 gap-0.5" style={{ left: 8, right: 8 }}>
            <span className="h-full rounded-l-full bg-[color-mix(in_srgb,var(--accent)_55%,transparent)]" style={{ width: `${(5 / 7) * 100}%` }} />
            <span className="h-full flex-1 rounded-r-full bg-line-strong" />
          </div>
          <input type="range" className="range relative" min={0} max={7} step={0.01} value={hours}
            onChange={(e) => setHours(Number(e.target.value))} aria-label="Time through the experiment" aria-valuetext={clock(hours)} />
        </div>
        <div className="relative h-4 text-[11px] text-faint" aria-hidden>
          {TICKS.map((t) => (
            <span key={t.h} className={`absolute whitespace-nowrap ${t.h === 0 ? "" : t.h === 7 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: at(t.h) }}>{t.l}</span>
          ))}
        </div>
      </div>
      <div className="hidden w-52 shrink-0 text-right sm:block">
        <div className="text-sm font-medium text-ink">{clock(hours)}</div>
        <div className="text-xs text-muted">{changed.toLocaleString("en-US")} genes changed</div>
      </div>
    </div>
  );
}
