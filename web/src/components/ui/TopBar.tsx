// Top bar shown on every page: logo, page links and the theme switch.
// The logo is a crescent moon resting on the baseline, the site's signature line.
// The current page is marked with a coral underline so people know where they are.
// The theme icon crossfades through a blur instead of swapping abruptly.
// The bar is lightly glassy so the page shows through when scrolling.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";

const LINKS = [
  { href: "/", label: "Story" },
  { href: "/playground", label: "Playground" },
  { href: "/how-it-works", label: "How it works" },
];

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M14.5 3.2a7.6 7.6 0 1 0 5.6 12.6A6.2 6.2 0 0 1 14.5 3.2Z" fill="var(--accent)" />
      <path d="M1 19.5h22" stroke="var(--support)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ThemeIcon({ night }: { night: boolean }) {
  const layer = "absolute inset-0 grid place-items-center transition-[opacity,filter,transform] duration-300";
  return (
    <span className="relative block size-4">
      <span className={layer} style={{ opacity: night ? 1 : 0, filter: night ? "none" : "blur(4px)", transform: night ? "none" : "scale(0.9)" }}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
        </svg>
      </span>
      <span className={layer} style={{ opacity: night ? 0 : 1, filter: night ? "blur(4px)" : "none", transform: night ? "scale(0.9)" : "none" }}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
          <path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7Z" />
        </svg>
      </span>
    </span>
  );
}

export function TopBar() {
  const { theme, setTheme } = useStore();
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_srgb,var(--canvas)_78%,transparent)] backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-5 px-4 sm:gap-8 md:px-8">
        <Link href="/" aria-label="Unsleep home" className="flex items-center gap-2">
          <Logo />
          <span className="hidden font-display text-lg text-ink sm:inline">Unsleep</span>
        </Link>
        <nav className="flex gap-4 whitespace-nowrap text-sm sm:gap-6" aria-label="Pages">
          {LINKS.map((l) => {
            const here = path === l.href;
            return (
              <Link key={l.href} href={l.href} aria-current={here ? "page" : undefined}
                className={`relative py-4 transition-colors ${here ? "text-ink" : "text-muted hover:text-ink"}`}>
                {l.label}
                {here && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={() => setTheme(theme === "night" ? "day" : "night")}
          className="press ml-auto grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink"
          aria-label={theme === "night" ? "Switch to day theme" : "Switch to night theme"}>
          <ThemeIcon night={theme === "night"} />
        </button>
      </div>
    </header>
  );
}
