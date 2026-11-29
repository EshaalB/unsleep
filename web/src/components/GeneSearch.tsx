"use client";

import { useId, useMemo, useState } from "react";
import { useStore } from "@/lib/store";

const SUGGESTIONS = ["Homer1", "Arc", "Fos", "Cirbp", "Fkbp5", "Bdnf", "Per2", "Sqle"];

export function GeneSearch() {
  const { genes, select, selected } = useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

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
    // exact match first
    const exact = genes.bySymbol.get(Q);
    const merged = [...(exact !== undefined ? [exact] : []), ...starts, ...contains];
    return [...new Set(merged)].slice(0, 8);
  }, [genes, q]);

  const choose = (i: number) => {
    select(i);
    setQ("");
    setOpen(false);
    document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="relative w-full">
      <label className="sr-only" htmlFor={`${listId}-input`}>Search a gene</label>
      <div className="flex items-center gap-3 border-b border-line-2 pb-2 focus-within:border-ink">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-ink-3" aria-hidden>
          <circle cx="7" cy="7" r="5" />
          <path d="m11 11 3.5 3.5" />
        </svg>
        <input
          id={`${listId}-input`}
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-activedescendant={open && results[active] !== undefined ? `${listId}-${results[active]}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={q}
          placeholder={genes ? `Search ${genes.n.toLocaleString()} genes, e.g. Homer1` : "Loading genes…"}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter" && results[active] !== undefined) choose(results[active]);
            else if (e.key === "Escape") setOpen(false);
          }}
          className="w-full bg-transparent font-mono text-lg text-ink outline-none placeholder:text-ink-3"
        />
      </div>
      {open && results.length > 0 && genes && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-lg border border-line-2 bg-surface shadow-2xl shadow-black/30">
          {results.map((i, k) => (
            <li
              key={i}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={k === active}
              onMouseDown={(e) => { e.preventDefault(); choose(i); }}
              onMouseEnter={() => setActive(k)}
              className={`flex cursor-pointer items-baseline justify-between px-4 py-2 font-mono text-sm ${k === active ? "bg-ink text-bg" : "text-ink"}`}
            >
              <span>{genes.symbol[i]}</span>
              {genes.human[i] && <span className={k === active ? "opacity-70" : "text-ink-3"}>human {genes.human[i]}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-3">
        <span>Try</span>
        {SUGGESTIONS.map((s) => {
          const i = genes?.bySymbol.get(s.toUpperCase());
          return (
            <button
              key={s}
              type="button"
              disabled={i === undefined}
              onClick={() => i !== undefined && choose(i)}
              className={`rounded-full border px-2.5 py-0.5 font-mono transition-colors ${i === selected ? "border-ink bg-ink text-bg" : "border-line-2 text-ink-2 hover:border-ink hover:text-ink"}`}
            >
              {s}
            </button>
          );
        })}
      </div>
    </div>
  );
}
