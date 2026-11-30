// "Show the statistics" control used wherever a plain sentence has a technical version.
// Everyone reads the plain sentence first; scientists open the numbers in place.
// The panel grows smoothly from zero height instead of popping in.
// The chevron flips to show whether the panel is open.
// Content is rendered as text only, never as raw HTML.
"use client";

import { useId, useState } from "react";

export function Reveal({ children, label = "Show the statistics" }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={id}
        className="press inline-flex items-center gap-1.5 text-sm text-support transition-colors hover:text-ink">
        {open ? label.replace("Show", "Hide") : label}
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="transition-transform duration-200" style={{ transform: open ? "rotate(180deg)" : "none" }}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <div id={id} className="reveal" data-open={open}>
        <div>
          <div className="pt-3 text-sm leading-relaxed text-muted">{children}</div>
        </div>
      </div>
    </div>
  );
}
