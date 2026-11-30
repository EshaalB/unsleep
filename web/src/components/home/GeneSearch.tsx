// Search box for any of the 16,624 genes, by mouse or human gene name.
// Matches symbols that start with the query first, then ones that contain it.
// Arrow keys move through suggestions, Enter picks one and Escape closes the list.
// A short row of example genes gives people a place to start; compact mode tucks it under the box.
// Picking a gene selects it everywhere: the field, the card and the gene record.
"use client";

import { useId, useMemo, useState } from "react";
import { useStore } from "@/lib/store";

const EXAMPLES = ["Homer1", "Arc", "Fkbp5", "Cirbp", "Bdnf"];

export function GeneSearch({ compact = false }: { compact?: boolean }) {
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
    <div className={`relative w-full text-left ${compact ? "" : "max-w-md"}`}>
      <label htmlFor={`${id}-q`} className="sr-only">Search a gene</label>
      <div className="relative">
        <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" strokeLinecap="round" />
        </svg>
        <input id={`${id}-q`} role="combobox" aria-expanded={open && results.length > 0} aria-controls={id} autoComplete="off" spellCheck={false}
          value={q} placeholder="Search a gene"
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter" && results[active] !== undefined) choose(results[active]);
            else if (e.key === "Escape") setOpen(false);
          }}
          className="h-10 w-full rounded-lg border border-line-strong bg-surface pl-9 pr-3 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-ink" />
      </div>
      {open && results.length > 0 && genes && (
        <ul id={id} role="listbox" className="absolute inset-x-0 top-11 z-20 flex flex-col gap-0.5 rounded-lg border border-line-strong bg-raised p-1 shadow-soft">
          {results.map((i, k) => (
            <li key={i} role="option" aria-selected={k === active} onMouseDown={(e) => { e.preventDefault(); choose(i); }} onMouseEnter={() => setActive(k)}
              className={`flex h-8 cursor-pointer items-center justify-between gap-4 rounded-md px-2 text-sm ${k === active ? "bg-surface text-ink" : "text-muted"}`}>
              <span>{genes.symbol[i]}</span>
              {genes.human[i] && <span className="text-xs text-faint">human {genes.human[i]}</span>}
            </li>
          ))}
        </ul>
      )}
      {empty && <p className="absolute top-12 text-sm text-muted">No gene matches “{q.trim()}”</p>}
      <div className={`mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs ${compact ? "" : "justify-center"}`}>
        <span className="mr-1 font-semibold text-ink">Try:</span>
        {EXAMPLES.map((g) => {
          const i = genes?.bySymbol.get(g.toUpperCase());
          return (
            <button key={g} type="button" disabled={i === undefined} onClick={() => i !== undefined && choose(i)}
              className={`rounded-md border px-2 py-1 transition-colors ${i === selected ? "border-band bg-band text-on-band" : "border-line-strong bg-surface text-ink hover:bg-raised"}`}>
              {g}
            </button>
          );
        })}
      </div>
    </div>
  );
}
