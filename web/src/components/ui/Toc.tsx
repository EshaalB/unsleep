// The contents list on the How it works page, pinned beside the blocks on wide screens.
// Clicking a title scrolls smoothly to its block (the browser's own smooth scroll).
// The block currently in view is marked, so readers always know where they are.
// Watches the blocks with an IntersectionObserver instead of listening to every scroll event.
// Hidden on small screens, where the blocks simply follow each other.
"use client";

import { useEffect, useState } from "react";

export function Toc({ items }: { items: { id: string; title: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
      const first = items.find((i) => seen.get(i.id));
      if (first) setActive(first.id);
    }, { rootMargin: "-80px 0px -55% 0px" });
    items.forEach((i) => { const el = document.getElementById(i.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page" className="hidden lg:block">
      <ul className="sticky top-24 flex flex-col gap-0.5 text-sm">
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={active === i.id ? "location" : undefined}
              className={`block rounded-lg px-3 py-1.5 transition-colors ${active === i.id ? "bg-surface font-medium text-ink shadow-soft" : "text-muted hover:text-ink"}`}>
              {i.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
