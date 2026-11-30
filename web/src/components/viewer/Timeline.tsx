// The timeline under the gene field: 5 hours kept awake, then 2 hours of recovery sleep.
// The track is split into a coral awake band and a cornflower sleep band with hour ticks.
// Play runs the night at about 1.4 s per hour; dragging or the arrow keys stop it.
// The readout names the time and how many genes are significantly changed at that moment.
// State lives in the viewer; this component only reports what the user picks.
"use client";

const TICKS = [0, 1, 2, 3, 4, 5, 6, 7];

export const clock = (h: number) => {
  const fmt = (x: number) => `${Math.floor(x)}:${String(Math.floor((x % 1) * 60)).padStart(2, "0")}`;
  return h > 5 ? `5:00 awake + ${fmt(h - 5)} sleep` : `${fmt(h)} awake`;
};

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
      <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play the night"}
        className="press grid size-9 shrink-0 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:bg-raised">
        {playing ? (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><rect x="2" y="1" width="3" height="10" rx="1" /><rect x="7" y="1" width="3" height="10" rx="1" /></svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><path d="M3.5 1.5v9l7-4.5z" /></svg>
        )}
      </button>
      <div className="min-w-0 flex-1">
        <div className="relative">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 flex h-1 -translate-y-1/2 gap-0.5">
            <span className="h-full rounded-l-full bg-[color-mix(in_srgb,var(--accent)_45%,transparent)]" style={{ width: `${(5 / 7) * 100}%` }} />
            <span className="h-full flex-1 rounded-r-full bg-[color-mix(in_srgb,var(--support)_45%,transparent)]" />
          </div>
          <input type="range" className="range relative" min={0} max={7} step={0.01} value={hours}
            onChange={(e) => setHours(Number(e.target.value))} aria-label="Time through the experiment" aria-valuetext={clock(hours)} />
        </div>
        <div className="relative mt-1 h-4 font-mono text-[11px] text-faint" aria-hidden>
          {TICKS.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `calc(8px + (100% - 16px) * ${t / 7})` }}>{t} h</span>
          ))}
        </div>
      </div>
      <div className="hidden w-48 shrink-0 text-right sm:block">
        <div className="font-mono text-sm text-ink">{clock(hours)}</div>
        <div className="font-mono text-xs text-muted">{changed.toLocaleString("en-US")} genes changed</div>
      </div>
    </div>
  );
}
