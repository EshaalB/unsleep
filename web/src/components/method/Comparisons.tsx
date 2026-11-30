// Every comparison in the study as an interactive volcano plot.
// Tabs switch between 3, 5 and 6 hours awake and 2 and 6 hours of recovery sleep.
// Hovering shows a gene's fold change, FDR and fate; clicking selects it site-wide.
// Lab A comparisons are coloured by fate after 2 h of sleep, lab B by fate after 6 h.
// The plot follows the thresholds set further down the page.
"use client";

import { useEffect, useRef, useState } from "react";
import { FATE_INFO, FATE_LIST } from "@/lib/classify";
import { CONTRAST_META, CONTRASTS, fdrText, type ContrastId } from "@/lib/data";
import { fitCanvas, readPalette } from "@/lib/palette";
import { useStore } from "@/lib/store";
import { useSize } from "@/lib/useSize";
import { drawVolcano, nearest, type Hit } from "@/lib/volcanoDraw";

export function Comparisons() {
  const { genes, early, late, thresholds, selected, select, paletteVersion } = useStore();
  const [c, setC] = useState<ContrastId>("sd5");
  const [hover, setHover] = useState<{ i: number; x: number; y: number } | null>(null);
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitRef = useRef<Hit | null>(null);
  const codes = CONTRAST_META[c].lab === "A" ? early : late;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !genes || !codes || !size.w) return;
    const ctx = fitCanvas(cv, size.w, size.h);
    hitRef.current = drawVolcano(ctx, size.w, size.h, genes, c, codes, thresholds, readPalette(), [selected, hover?.i ?? null]);
  }, [genes, codes, c, thresholds, selected, hover, size, paletteVersion]);

  if (!genes || !codes) return null;
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Comparison" className="flex flex-wrap gap-1">
        {CONTRASTS.map((id) => (
          <button key={id} role="tab" aria-selected={id === c} onClick={() => setC(id)}
            className={`press rounded-lg px-3 py-1.5 text-sm transition-colors ${id === c ? "bg-raised text-ink" : "text-muted hover:text-ink"}`}>
            {CONTRAST_META[id].short}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">{CONTRAST_META[c].plain}. {CONTRAST_META[c].stats}, coloured by fate after {CONTRAST_META[c].lab === "A" ? "2" : "6"} h of sleep</p>
      <div ref={wrapRef} className="relative h-[440px]">
        <canvas ref={canvasRef} className="absolute inset-0 cursor-crosshair" role="img" aria-label={`Volcano plot, ${CONTRAST_META[c].stats}`}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const hit = hitRef.current;
            const i = hit ? nearest(hit, e.clientX - r.left, e.clientY - r.top) : null;
            setHover(i === null || !hit ? null : { i, x: hit.px[i], y: hit.py[i] });
          }}
          onMouseLeave={() => setHover(null)}
          onClick={() => hover && select(hover.i)} />
        {hover && (
          <div className="pointer-events-none absolute z-10 w-max rounded-lg border border-line bg-[color-mix(in_srgb,var(--surface)_85%,transparent)] px-3 py-2 text-xs shadow-soft backdrop-blur-sm"
            style={{ left: Math.min(hover.x + 12, size.w - 190), top: Math.max(hover.y - 64, 0) }}>
            <div className="text-sm font-medium text-ink">{genes.symbol[hover.i]}</div>
            <div className="text-muted">log2 FC {genes.lfc[c][hover.i].toFixed(2)}, FDR {fdrText(genes.nlp[c][hover.i])}</div>
            <div className="mt-1 flex items-center gap-1.5 text-ink">
              <span className="size-2 rounded-full" style={{ background: `var(--fate-${FATE_LIST[codes[hover.i]]})` }} />
              {FATE_INFO[FATE_LIST[codes[hover.i]]].name}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
