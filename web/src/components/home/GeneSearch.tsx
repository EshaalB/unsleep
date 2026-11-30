// Search box for any of the 16,624 genes, by mouse or human gene name.
// Matches symbols that start with the query first, then ones that contain it; results animate in.
// Arrow keys move through suggestions, Enter picks one and Escape closes the list.
// A short row of example genes gives people a place to start.
// Picking a gene selects it everywhere: the card, the mice and the night chart.
"use client";

import { useId, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { AnimatedList } from "../rb/AnimatedList";

const EXAMPLES = ["Homer1", "Arc", "Fkbp5", "Cirbp", "Bdnf"];

export function GeneSearch() {
  const { genes, select, selected } = useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();

  const results = useMemo(() => {
    if (!genes || !q.trim()) return [];
    const Q = q.trim().toUpperCase();
    const starts: number[] = [];
    const contains: number[] = [];
    for (let i = 0; i < genes.n && starts.length < 8; i++) {
      const s = genes.symbol[i].toUpperCase();
      const h = genes.human[i]?.toUpperCase() ?? "";
      if (s.startsWith(Q) || h.startsWith(Q)) starts.push(i);
      else if (contains.length < 8 && s.includes(Q)) contains.push(i);
    }
    const exact = genes.bySymbol.get(Q);
    return [...new Set([...(exact !== undefined ? [exact] : []), ...starts, ...contains])].slice(0, 8);
  }, [genes, q]);

  const choose = (i: number) => {
    select(i);
    setQ("");
    setOpen(false);
  };
  const empty = open && q.trim() && results.length === 0;

  return (
    <div className="relative w-full max-w-md text-left">
      <label htmlFor={`${id}-q`} className="sr-only">Search a gene</label>
      <input id={`${id}-q`} role="combobox" aria-expanded={open && results.length > 0} aria-controls={id} autoComplete="off" spellCheck={false}
        value={q} placeholder="Search a gene, for example Homer1"
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter" && results[active] !== undefined) choose(results[active]);
          else if (e.key === "Escape") setOpen(false);
        }}
        className="w-full rounded-lg border border-line bg-[color-mix(in_srgb,var(--surface)_80%,transparent)] px-4 py-3 text-base text-ink shadow-soft outline-none backdrop-blur-sm transition-colors placeholder:text-muted focus:border-support" />
      {open && results.length > 0 && genes && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-lg border border-line bg-surface shadow-soft">
          <AnimatedList id={id} rows={results.map((i) => ({ key: String(i), main: genes.symbol[i], side: genes.human[i] ? `human ${genes.human[i]}` : undefined }))}
            active={active} onPick={(k) => choose(results[k])} onHover={setActive} />
        </div>
      )}
      {empty && <p className="absolute top-full mt-2 text-sm text-muted">No gene matches “{q.trim()}”</p>}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
        <span className="text-muted">Try</span>
        {EXAMPLES.map((g) => {
          const i = genes?.bySymbol.get(g.toUpperCase());
          return (
            <button key={g} type="button" disabled={i === undefined} onClick={() => i !== undefined && choose(i)}
              className={`press transition-colors ${i === selected ? "text-accent" : "text-support hover:text-ink"}`}>
              {g}
            </button>
          );
        })}
      </div>
    </div>
  );
}
