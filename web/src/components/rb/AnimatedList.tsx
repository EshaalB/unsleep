// A list whose items arrive one after another with a short rise and fade.
// Adapted from AnimatedList in React Bits by David Haz (reactbits.dev), licence in REACT-BITS-LICENSE.md.
// The active row is highlighted; the parent handles arrow keys and picking.
// Rows grow from 0.97 scale, never from zero, and the stagger stays short.
// Reduced motion shows the rows without the entrance.
"use client";

import { motion, useReducedMotion } from "motion/react";

export interface ListRow {
  key: string;
  main: string;
  side?: string;
}

interface Props {
  id: string;
  rows: ListRow[];
  active: number;
  onPick: (i: number) => void;
  onHover: (i: number) => void;
}

export function AnimatedList({ id, rows, active, onPick, onHover }: Props) {
  const reduce = useReducedMotion();
  return (
    <ul id={id} role="listbox" className="flex flex-col gap-0.5 p-1">
      {rows.map((r, i) => (
        <motion.li key={r.key} role="option" aria-selected={i === active}
          initial={reduce ? false : { opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.22, delay: reduce ? 0 : i * 0.035, ease: [0.2, 0.8, 0.2, 1] }}
          onMouseDown={(e) => { e.preventDefault(); onPick(i); }}
          onMouseEnter={() => onHover(i)}
          className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-md px-3 py-2 text-sm transition-colors ${i === active ? "bg-raised text-ink" : "text-ink"}`}>
          <span className="font-medium">{r.main}</span>
          {r.side && <span className="truncate text-xs text-muted">{r.side}</span>}
        </motion.li>
      ))}
    </ul>
  );
}
