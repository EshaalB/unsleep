// Heatmap of the 40 strongest genes in one fate, grouped by how they behave over the night.
// Each row is a gene, each column a moment; orange is turned up, teal is turned down.
// The tree on the left comes from average-linkage clustering of the rows.
// Columns are within-lab comparisons, so no raw values are compared across labs.
// Clicking a row selects that gene across the site.
"use client";

import { useMemo, useState } from "react";
import { FATE_CODE, FATE_INFO, type Fate } from "@/lib/classify";
import { cluster } from "@/lib/cluster";
import type { ContrastId } from "@/lib/data";
import { diverging, readPalette } from "@/lib/palette";
import { useStore } from "@/lib/store";

const COLS: { id: ContrastId; label: string }[] = [
  { id: "sd3", label: "3 h" }, { id: "sd5", label: "5 h" }, { id: "sd6", label: "6 h" }, { id: "rs2", label: "+2 h" }, { id: "rs6", label: "+6 h" },
];
const TABS: Fate[] = ["rescued", "persistent", "recovery", "unclear"];
const ROWS = 40, ROW_H = 14, LIMIT = 1.5, LABEL_W = 96, TREE_W = 56, CELL_W = 60;

export function Heatmap() {
  const { genes, early, selected, select } = useStore();
  const [fate, setFate] = useState<Fate>("rescued");
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);

  const data = useMemo(() => {
    if (!genes || !early) return null;
    const rank = fate === "recovery" ? "rs2" : "sd5";
    const pool: number[] = [];
    for (let i = 0; i < genes.n; i++) if (early[i] === FATE_CODE[fate]) pool.push(i);
    pool.sort((a, b) => genes.nlp[rank][b] - genes.nlp[rank][a]);
    const rows = pool.slice(0, ROWS);
    const den = cluster(rows.map((g) => COLS.map((c) => (Number.isNaN(genes.lfc[c.id][g]) ? 0 : genes.lfc[c.id][g]))));
    return { rows: den.order.map((k) => rows[k]), den, total: pool.length };
  }, [genes, early, fate]);

  if (!genes || !data) return null;
  const pal = readPalette();
  const W = TREE_W + LABEL_W + COLS.length * CELL_W;
  const H = data.rows.length * ROW_H + 34;
  const dx = (h: number) => TREE_W - (h / data.den.maxH) * (TREE_W - 4);
  const x0 = TREE_W + LABEL_W;
  const tip = hover ? `${genes.symbol[data.rows[hover.r]]}, ${COLS[hover.c].label}: ${genes.lfc[COLS[hover.c].id][data.rows[hover.r]].toFixed(2)} log2 FC` : "";

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div role="tablist" aria-label="Gene group" className="flex flex-wrap gap-1">
        {TABS.map((f) => (
          <button key={f} role="tab" aria-selected={f === fate} onClick={() => setFate(f)}
            className={`press flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors ${f === fate ? "bg-raised text-ink" : "text-muted hover:text-ink"}`}>
            <span className="size-2 rounded-full" style={{ background: `var(--fate-${f})` }} />{FATE_INFO[f].name}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">The {Math.min(ROWS, data.total)} strongest of {data.total.toLocaleString("en-US")} genes in this group</p>
      <div className="overflow-x-auto">
        <svg width={W} height={H} className="block" role="img" aria-label={`Clustered heatmap of ${FATE_INFO[fate].name} genes`}>
          <g transform="translate(0,30)" stroke="var(--muted)" fill="none" strokeWidth={1}>
            {data.den.links.map((l, i) => (
              <path key={i} d={`M${dx(l.a)},${l.ya * ROW_H + ROW_H / 2}H${dx(l.h)}V${l.yb * ROW_H + ROW_H / 2}H${dx(l.b)}`} />
            ))}
          </g>
          <text x={x0} y={10} className="fill-muted text-xs">awake</text>
          <text x={x0 + 3 * CELL_W + 4} y={10} className="fill-muted text-xs">then sleep</text>
          {COLS.map((c, k) => (
            <text key={c.id} x={x0 + k * CELL_W + CELL_W / 2} y={25} textAnchor="middle" className="fill-ink text-xs">{c.label}</text>
          ))}
          <g transform="translate(0,30)">
            {data.rows.map((g, r) => (
              <g key={g} onClick={() => select(g)} className="cursor-pointer">
                <text x={x0 - 8} y={r * ROW_H + 10.5} textAnchor="end" className={`text-[11px] ${g === selected ? "fill-accent font-medium" : "fill-muted"}`}>{genes.symbol[g]}</text>
                {COLS.map((c, k) => {
                  const v = genes.lfc[c.id][g];
                  return (
                    <rect key={c.id} x={x0 + k * CELL_W} y={r * ROW_H} width={CELL_W - 2} height={ROW_H - 2} rx={2}
                      fill={Number.isNaN(v) ? "var(--fate-na)" : diverging(pal, v / LIMIT)}
                      onMouseEnter={() => setHover({ r, c: k })} onMouseLeave={() => setHover(null)} />
                  );
                })}
              </g>
            ))}
          </g>
        </svg>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
        <span>down</span>
        <span className="h-1.5 w-32 rounded-full" style={{ background: `linear-gradient(90deg, ${pal.down}, ${pal.cell}, ${pal.up})` }} />
        <span>up</span>
        <span className="ml-auto min-h-4 text-ink">{tip}</span>
      </div>
    </div>
  );
}
