"use client";

import { scaleLinear, scaleSqrt } from "d3-scale";
import { useEffect, useMemo, useRef, useState } from "react";
import { FATE_CODE, FATE_INFO, FATE_LIST } from "@/lib/classify";
import { CONTRAST_META, CONTRASTS, type ContrastId } from "@/lib/data";
import { fitCanvas, readPalette } from "@/lib/palette";
import { Say, useStore } from "@/lib/store";
import { useSize } from "@/lib/useSize";

const M = { l: 48, r: 16, t: 12, b: 40 };
const CELL = 10; // hover lookup grid in px

export function Volcano() {
  const { genes, early, late, thresholds, selected, select, paletteVersion, mode } = useStore();
  const [contrast, setContrast] = useState<ContrastId>("sd5");
  const [hover, setHover] = useState<number | null>(null);
  const [tipPos, setTipPos] = useState({ x: 0, y: 0 });
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<Map<number, number[]>>(new Map());
  const posRef = useRef<{ x: Float32Array; y: Float32Array } | null>(null);

  // sd5/rs2 are prefrontal (2 h recovery), the rest are cortex (6 h recovery)
  const codes = CONTRAST_META[contrast].region === "pfc" ? early : late;

  const scales = useMemo(() => {
    if (!genes) return null;
    const L = genes.lfc[contrast], N = genes.nlp[contrast];
    let yMax = 10;
    for (let i = 0; i < N.length; i++) if (!Number.isNaN(N[i])) yMax = Math.max(yMax, N[i]);
    let xMax = 0;
    for (let i = 0; i < L.length; i++) if (!Number.isNaN(L[i])) xMax = Math.max(xMax, Math.abs(L[i]));
    xMax = Math.min(Math.max(2, xMax), 4);
    return {
      x: scaleLinear().domain([-xMax, xMax]).range([M.l, size.w - M.r]).clamp(true),
      y: scaleSqrt().domain([0, yMax]).range([size.h - M.b, M.t]).nice(),
    };
  }, [genes, contrast, size]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !genes || !codes || !scales || size.w === 0) return;
    const ctx = fitCanvas(canvas, size.w, size.h);
    const p = readPalette();
    const { x, y } = scales;
    const L = genes.lfc[contrast], N = genes.nlp[contrast];
    const W = size.w, H = size.h;

    // grid + threshold guides
    ctx.strokeStyle = p.line;
    ctx.lineWidth = 1;
    ctx.fillStyle = p.ink3;
    ctx.font = `11px ${p.mono}`;
    ctx.textAlign = "right";
    for (const v of y.ticks(5)) {
      const yy = Math.round(y(v)) + 0.5;
      ctx.beginPath(); ctx.moveTo(M.l, yy); ctx.lineTo(W - M.r, yy); ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillText(String(v), M.l - 8, yy + 4);
    }
    ctx.textAlign = "center";
    for (const v of x.ticks(7)) ctx.fillText(String(v), x(v), H - M.b + 16);
    ctx.fillText(mode === "plain" ? "◂ turned down · turned up ▸" : "log2 fold change vs time-matched control", (M.l + W - M.r) / 2, H - 6);
    ctx.save();
    ctx.translate(12, (M.t + H - M.b) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(mode === "plain" ? "confidence ▸" : "−log10 FDR (√ scale) ▸", 0, 0);
    ctx.restore();

    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = p.ink3;
    const cut = Math.round(y(-Math.log10(thresholds.alpha))) + 0.5;
    ctx.beginPath(); ctx.moveTo(M.l, cut); ctx.lineTo(W - M.r, cut); ctx.stroke();
    if (thresholds.minLfc > 0) {
      for (const s of [-1, 1]) {
        const xx = Math.round(x(s * thresholds.minLfc)) + 0.5;
        ctx.beginPath(); ctx.moveTo(xx, M.t); ctx.lineTo(xx, H - M.b); ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    // points, batched by fate, unaffected first
    const grid = new Map<number, number[]>();
    const px = new Float32Array(genes.n), py = new Float32Array(genes.n);
    const paths = FATE_LIST.map(() => new Path2D());
    const r = 1.8;
    for (let i = 0; i < genes.n; i++) {
      if (Number.isNaN(L[i]) || Number.isNaN(N[i])) { px[i] = NaN; continue; }
      const sx = x(L[i]), sy = y(N[i]);
      px[i] = sx; py[i] = sy;
      paths[codes[i]].moveTo(sx + r, sy);
      paths[codes[i]].arc(sx, sy, r, 0, Math.PI * 2);
      const key = Math.floor(sx / CELL) * 10000 + Math.floor(sy / CELL);
      const cell = grid.get(key);
      if (cell) cell.push(i); else grid.set(key, [i]);
    }
    gridRef.current = grid;
    posRef.current = { x: px, y: py };
    const order = [FATE_CODE.unaffected, FATE_CODE.na, FATE_CODE.unclear, FATE_CODE.recovery, FATE_CODE.persistent, FATE_CODE.overshoot, FATE_CODE.rescued];
    for (const c of order) {
      ctx.globalAlpha = c === FATE_CODE.unaffected || c === FATE_CODE.na ? 1 : 0.75;
      ctx.fillStyle = p.fateByCode[c];
      ctx.fill(paths[c]);
    }
    ctx.globalAlpha = 1;

    // highlight selected + hovered
    for (const [i, strong] of [[selected, true], [hover, false]] as const) {
      if (i === null || Number.isNaN(px[i])) continue;
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = strong ? 1.5 : 1;
      ctx.beginPath(); ctx.arc(px[i], py[i], strong ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
      if (strong) {
        ctx.fillStyle = p.ink;
        ctx.font = `500 15px ${p.mono}`;
        const right = px[i] < W - 100;
        ctx.textAlign = right ? "left" : "right";
        ctx.fillText(genes.symbol[i], px[i] + (right ? 11 : -11), py[i] - 8);
      }
    }
  }, [genes, codes, scales, size, contrast, thresholds, selected, hover, paletteVersion, mode]);

  const find = (mx: number, my: number) => {
    const pos = posRef.current;
    if (!pos) return null;
    const cx = Math.floor(mx / CELL), cy = Math.floor(my / CELL);
    let best: number | null = null, bd = 12 * 12;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        for (const i of gridRef.current.get((cx + dx) * 10000 + cy + dy) ?? []) {
          const d = (pos.x[i] - mx) ** 2 + (pos.y[i] - my) ** 2;
          if (d < bd) { bd = d; best = i; }
        }
      }
    return best;
  };

  const tip = hover;

  return (
    <div className="flex h-full flex-col gap-3">
      <div role="tablist" aria-label="Which comparison to plot" className="flex flex-wrap gap-1">
        {CONTRASTS.map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={c === contrast}
            onClick={() => setContrast(c)}
            className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${c === contrast ? "bg-ink text-bg" : "text-ink-2 hover:text-ink"}`}
          >
            {CONTRAST_META[c].short}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-2">
        <Say plain={CONTRAST_META[contrast].plain} sci={CONTRAST_META[contrast].sci} />
        <span className="text-ink-3">
          {" · "}
          <Say
            plain={CONTRAST_META[contrast].region === "pfc" ? "front of the brain, one lab" : "wider cortex, a different lab"}
            sci={CONTRAST_META[contrast].region === "pfc" ? "colours = fate at 2 h RS" : "colours = fate at 6 h RS"}
          />
        </span>
      </p>
      <div ref={wrapRef} className="relative min-h-[360px] flex-1">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 cursor-crosshair"
          role="img"
          aria-label={`Volcano plot for ${CONTRAST_META[contrast].sci}. Use the search box to select a gene.`}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = find(e.clientX - r.left, e.clientY - r.top);
            setHover(i);
            if (i !== null && posRef.current) setTipPos({ x: posRef.current.x[i], y: posRef.current.y[i] });
          }}
          onMouseLeave={() => setHover(null)}
          onClick={() => hover !== null && select(hover)}
        />
        {tip !== null && genes && codes && (
          <div
            className="pointer-events-none absolute z-10 w-max max-w-56 rounded-md border border-line-2 bg-surface px-3 py-2 text-xs shadow-xl shadow-black/30"
            style={{
              left: Math.min(tipPos.x + 12, size.w - 200),
              top: Math.max(tipPos.y - 56, 0),
            }}
          >
            <div className="font-mono text-sm text-ink">{genes.symbol[tip]}</div>
            <div className="font-mono text-ink-3 tabular">
              log2FC {genes.lfc[contrast][tip].toFixed(2)} · FDR {fdr(genes.nlp[contrast][tip])}
            </div>
            <div className="mt-1" style={{ color: `var(--fate-${FATE_LIST[codes[tip]]})` }}>
              {FATE_INFO[FATE_LIST[codes[tip]]].name}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function fdr(nlp: number) {
  if (Number.isNaN(nlp)) return "n/a";
  const p = Math.pow(10, -nlp);
  return p < 1e-4 ? p.toExponential(1) : p.toPrecision(2);
}
