// "What does this mean for me?": the findings in plain words, for people with no biology background.
// One quiet button in the viewer header; it opens four short cards and closes again.
// Each card is one idea with one number from the data, and the last one says what this cannot tell you.
// Figures are passed in from the viewer so they always match the analysis and the thresholds.
// Nothing here is medical advice; the cards say that the results come from mice.
"use client";

import { useId, useState } from "react";

interface Props { changedPct: string; backPct: string; backLater: string }

export function Plain({ changedPct, backPct, backLater }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const cards = [
    { n: "1", t: "Losing sleep changes the brain fast", b: `After 5 hours kept awake, about ${changedPct} of the genes measured in the mouse brain were working at a different level` },
    { n: "2", t: "A short catch-up sleep fixes only part", b: `After 2 hours of sleep, ${backPct} of those changes were back to normal. Genes for repairing proteins and making cholesterol were not` },
    { n: "3", t: "A longer sleep fixes more", b: `In the second experiment, 6 hours of sleep put back ${backLater}. It was a different lab, so treat this as a rough comparison` },
    { n: "4", t: "What you can take from it", b: "A nap after a short night helps but does not undo it. Regular sleep matters more than catching up. These are mice and gene activity, not medical advice" },
  ];
  return (
    <div className="mt-4">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={id}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-raised">
        What does this mean for me?
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="transition-transform duration-200" style={{ transform: open ? "rotate(180deg)" : "none" }}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <div id={id} className="reveal" data-open={open}>
        <div>
          <ol className="grid gap-3 pt-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((c) => (
              <li key={c.n} className="rounded-xl border border-line bg-surface p-4">
                <span className="grid size-6 place-items-center rounded-md bg-band text-xs font-semibold text-on-band">{c.n}</span>
                <p className="mt-3 text-sm font-semibold text-ink">{c.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{c.b}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
