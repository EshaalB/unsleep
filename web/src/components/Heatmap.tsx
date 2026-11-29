"use client";

import { useMemo, useState } from "react";
import { FATE_CODE, FATE_INFO, type Fate } from "@/lib/classify";
import { cluster } from "@/lib/cluster";
import { CONTRAST_META, type ContrastId } from "@/lib/data";
import { diverging, readPalette } from "@/lib/palette";
import { Say, useStore } from "@/lib/store";

const COLS: ContrastId[] = ["sd3", "sd5", "sd6", "rs2", "rs6"];
const TABS: Fate[] = ["rescued", "persistent", "recovery", "unclear"];
const N_ROWS = 40;
const ROW_H = 14;
const LIMIT = 1.5; // colour saturates at |log2FC| = 1.5

export function Heatmap() {
  const { genes, early, selected, select, paletteVersion } = useStore();
  const [fate, setFate] = useState<Fate>("rescued");
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);

  const palette = useMemo(
    () => (typeof window === "undefined" ? null : readPalette()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paletteVersion],
  );

  const data = useMemo(() => {
    if (!genes || !early) return null;
    // genes.json is pre-sorted by sleep-loss significance, so the first N in a class are the strongest
    const rank = fate === "recovery" ? "rs2" : "sd5";
    const pool: number[] = [];
    for (let i = 0; i < genes.n; i++) if (early[i] === FATE_CODE[fate]) pool.push(i);
    pool.sort((a, b) => genes.nlp[rank][b] - genes.nlp[rank][a]);
    const rows = pool.slice(0, N_ROWS);
    const mat = rows.map((g) => COLS.map((c) => (Number.isNaN(genes.lfc[c][g]) ? 0 : genes.lfc[c][g])));
    const den = cluster(mat);
    return { rows: den.order.map((k) => rows[k]), den, total: pool.length };
  }, [genes, early, fate]);

  if (!genes || !data || !palette) return <div className="h-[600px]" />;

  const labelW = 96, denW = 56, cellW = 60;
  const W = denW + labelW + COLS.length * cellW;
  const H = data.rows.length * ROW_H + 34;
  const dx = (h: number) => denW - (h / data.den.maxH) * (denW - 4);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div role="tablist" aria-label="Gene group" className="flex flex-wrap gap-1">
        {TABS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={f === fate}
            onClick={() => setFate(f)}
            className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs transition-colors ${f === fate ? "bg-ink text-bg" : "text-ink-2 hover:text-ink"}`}
          >
            <span className="size-2 rounded-full" style={{ background: `var(--fate-${f})` }} />
            {FATE_INFO[f].name}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-2">
        <Say
          plain={`The ${Math.min(N_ROWS, data.total)} strongest of ${data.total.toLocaleString()} genes in this group. Each row is a gene, each column a moment in the night. Orange = turned up, blue = turned down. Genes that behave alike are grouped together by the tree on the left.`}
          sci={`Top ${Math.min(N_ROWS, data.total)} / ${data.total.toLocaleString()} by significance. Cells = log2FC vs time-matched HC (batch-safe: each column is a within-batch contrast). Rows ordered by UPGMA clustering, Euclidean distance.`}
        />
      </p>
      <div className="overflow-x-auto">
        <svg width={W} height={H} className="block" role="img" aria-label={`Clustered heatmap of ${FATE_INFO[fate].name} genes`}>
          {/* dendrogram */}
          <g transform="translate(0,30)" stroke="var(--ink-3)" fill="none" strokeWidth={1}>
            {data.den.links.map((l, i) => {
              const ya = l.ya * ROW_H + ROW_H / 2, yb = l.yb * ROW_H + ROW_H / 2;
              return <path key={i} d={`M${dx(l.a)},${ya}H${dx(l.h)}V${yb}H${dx(l.b)}`} />;
            })}
          </g>
          <text x={denW + labelW} y={9} className="fill-ink-3 font-mono text-[10px]">awake</text>
          <text x={denW + labelW + 3 * cellW + 4} y={9} className="fill-ink-3 font-mono text-[10px]">then sleep</text>
          {COLS.map((c, k) => (
            <text key={c} x={denW + labelW + k * cellW + cellW / 2} y={23} textAnchor="middle" className="fill-ink-2 font-mono text-[10px]">
              {c.startsWith("sd") ? `${CONTRAST_META[c].hours}h` : `+${c.slice(2)}h`}
            </text>
          ))}
          <line x1={denW + labelW + 3 * cellW} x2={denW + labelW + 3 * cellW} y1={24} y2={H} stroke="var(--bg)" strokeWidth={3} />
          <g transform="translate(0,30)">
            {data.rows.map((g, r) => {
              const isSel = g === selected;
              return (
                <g key={g} onClick={() => select(g)} className="cursor-pointer">
                  <text x={denW + labelW - 8} y={r * ROW_H + 10.5} textAnchor="end" className={`font-mono text-[10.5px] ${isSel ? "fill-ink font-semibold" : "fill-ink-2"}`}>
                    {genes.symbol[g]}
                  </text>
                  {COLS.map((c, k) => {
                    const v = genes.lfc[c][g];
                    return (
                      <rect
                        key={c}
                        x={denW + labelW + k * cellW}
                        y={r * ROW_H}
                        width={cellW - 2}
                        height={ROW_H - 2}
                        rx={2}
                        fill={Number.isNaN(v) ? "var(--fate-na)" : diverging(palette, v / LIMIT)}
                        onMouseEnter={() => setHover({ r, c: k })}
                        onMouseLeave={() => setHover(null)}
                      />
                    );
                  })}
                  {isSel && <rect x={denW + labelW - 2} y={r * ROW_H - 1} width={COLS.length * cellW + 2} height={ROW_H} fill="none" stroke="var(--ink)" strokeWidth={1.5} rx={3} />}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="flex items-center gap-3 font-mono text-[11px] text-ink-3">
        <span>−{LIMIT}</span>
        <span className="h-2 w-40 rounded-full" style={{ background: `linear-gradient(90deg, ${palette.down}, ${palette.cell}, ${palette.up})` }} />
        <span>+{LIMIT} log2FC</span>
        <span className="ml-auto min-h-4 text-ink-2">
          {hover && `${genes.symbol[data.rows[hover.r]]} · ${CONTRAST_META[COLS[hover.c]].short}: ${genes.lfc[COLS[hover.c]][data.rows[hover.r]].toFixed(2)}`}
        </span>
      </div>
    </div>
  );
}
