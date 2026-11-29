"use client";

import { useStore } from "@/lib/store";

const NAV = [
  ["#question", "Background"],
  ["#method", "Methods"],
  ["#findings", "Analysis"],
  ["#explorer", "Visuals"],
  ["#limits", "Limits"],
] as const;

export function Header() {
  const { mode, setMode, theme, setTheme } = useStore();
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 md:px-8">
        <a href="#top" className="flex items-center gap-2 text-ink">
          <Logo />
          <span className="font-display text-2xl italic leading-none">unsleep</span>
        </a>
        <nav className="hidden flex-1 gap-5 text-sm text-ink-3 lg:flex" aria-label="Sections">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="transition-colors hover:text-ink">{label}</a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div role="radiogroup" aria-label="Explanation style" className="flex rounded-full border border-line-2 p-0.5 text-xs">
            {(["plain", "sci"] as const).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-full px-3 py-1 transition-colors ${mode === m ? "bg-ink text-bg" : "text-ink-2 hover:text-ink"}`}
              >
                {m === "plain" ? "Plain" : "Scientist"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTheme(theme === "night" ? "day" : "night")}
            className="grid size-8 place-items-center rounded-full border border-line-2 text-ink-2 transition-colors hover:border-ink hover:text-ink"
            aria-label={theme === "night" ? "Switch to day theme" : "Switch to night theme"}
          >
            {theme === "night" ? (
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                <circle cx="8" cy="8" r="3" />
                <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7Z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/** A crescent moon cut by a sunrise line: the night, interrupted. */
export function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.2A7 7 0 0 1 15.5 3.5Z" fill="var(--accent)" />
      <path d="M2 17h20" stroke="var(--bg)" strokeWidth="2.2" />
    </svg>
  );
}
