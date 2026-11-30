// Top bar shown on every page: a small centered bar with the logo, page links and the theme switch.
// The logo is a crescent moon resting on the baseline, the site's signature line.
// The current page sits on a soft grey surface so people know where they are.
// The theme icon crossfades instead of swapping abruptly.
// Transparent at the top of the page; once scrolled it gains a blurred surface and a hairline.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

const LINKS = [
  { href: "/", label: "Explore" },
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
  const layer = "absolute inset-0 grid place-items-center transition-opacity duration-200";
  return (
    <span className="relative block size-4">
      <span className={layer} style={{ opacity: night ? 1 : 0 }}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
        </svg>
      </span>
      <span className={layer} style={{ opacity: night ? 0 : 1 }}>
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
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="pointer-events-none sticky top-3 z-30 flex justify-center px-4">
      <div className={`pointer-events-auto flex h-12 items-center gap-1 rounded-xl border px-2 transition-[background-color,border-color,box-shadow] duration-200 ${scrolled ? "border-line bg-[color-mix(in_srgb,var(--surface)_72%,transparent)] shadow-soft backdrop-blur-md" : "border-transparent bg-transparent"}`}>
        <Link href="/" aria-label="Unsleep home" className="flex h-9 items-center gap-2 rounded-lg px-2">
          <Logo size={20} />
          <span className="hidden text-sm font-semibold text-ink sm:inline">Unsleep</span>
        </Link>
        <span className="mx-1 h-5 w-px bg-line-strong" aria-hidden />
        <nav className="flex gap-1 whitespace-nowrap text-sm" aria-label="Pages">
          {LINKS.map((l) => {
            const here = path === l.href;
            return (
              <Link key={l.href} href={l.href} aria-current={here ? "page" : undefined}
                className={`flex h-9 items-center rounded-lg px-3 transition-colors ${here ? "bg-raised font-medium text-ink" : "text-muted hover:text-ink"}`}>
                {l.label}
              </Link>
            );
          })}
        </nav>
        <span className="mx-1 h-5 w-px bg-line-strong" aria-hidden />
        <button type="button" onClick={() => setTheme(theme === "night" ? "day" : "night")}
          className="press grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-ink"
          aria-label={theme === "night" ? "Switch to day theme" : "Switch to night theme"}>
          <ThemeIcon night={theme === "night"} />
        </button>
      </div>
    </header>
  );
}
