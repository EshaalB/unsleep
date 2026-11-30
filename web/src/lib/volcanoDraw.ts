// Draws a volcano plot for one comparison onto a canvas.
// x is the log2 fold change, y is −log10 FDR on a square-root scale.
// Dots take the colour of each gene's fate, with the rescued genes drawn on top.
// Dashed guides mark the current significance and fold-change thresholds.
// Returns screen positions in a grid so the pointer can find the nearest gene quickly.
import { scaleLinear, scaleSqrt } from "d3-scale";
import { FATE_CODE, FATE_LIST, type Thresholds } from "./classify";
import type { ContrastId, GeneData } from "./data";
import type { Palette } from "./palette";

export const CELL = 10;
const M = { l: 44, r: 12, t: 12, b: 40 };

export interface Hit {
  px: Float32Array;
  py: Float32Array;
  grid: Map<number, number[]>;
}

export function drawVolcano(ctx: CanvasRenderingContext2D, W: number, H: number, g: GeneData, c: ContrastId, codes: Uint8Array, th: Thresholds, p: Palette, marks: (number | null)[]): Hit {
  const L = g.lfc[c], N = g.nlp[c];
  let yMax = 10, xMax = 2;
  for (let i = 0; i < g.n; i++) {
    if (!Number.isNaN(N[i])) yMax = Math.max(yMax, N[i]);
    if (!Number.isNaN(L[i])) xMax = Math.max(xMax, Math.abs(L[i]));
  }
  xMax = Math.min(xMax, 4);
  const x = scaleLinear().domain([-xMax, xMax]).range([M.l, W - M.r]).clamp(true);
  const y = scaleSqrt().domain([0, yMax]).range([H - M.b, M.t]).nice();
  ctx.clearRect(0, 0, W, H);
  ctx.font = `400 11px ${p.mono}`;
  ctx.fillStyle = p.muted;
  ctx.strokeStyle = p.line;
  ctx.textAlign = "right";
  for (const v of y.ticks(5)) {
    const yy = Math.round(y(v)) + 0.5;
    ctx.beginPath(); ctx.moveTo(M.l, yy); ctx.lineTo(W - M.r, yy); ctx.stroke();
    ctx.fillText(String(v), M.l - 8, yy + 4);
  }
  ctx.textAlign = "center";
  for (const v of x.ticks(7)) ctx.fillText(String(v), x(v), H - M.b + 18);
  ctx.fillText("log2 fold change against time-matched controls", (M.l + W - M.r) / 2, H - 4);
  ctx.strokeStyle = p.support;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(M.l, H - M.b + 0.5); ctx.lineTo(W - M.r, H - M.b + 0.5); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 4]);
  ctx.strokeStyle = p.muted;
  const cut = Math.round(y(-Math.log10(th.alpha))) + 0.5;
  ctx.beginPath(); ctx.moveTo(M.l, cut); ctx.lineTo(W - M.r, cut); ctx.stroke();
  for (const s of th.minLfc > 0 ? [-1, 1] : []) {
    const xx = Math.round(x(s * th.minLfc)) + 0.5;
    ctx.beginPath(); ctx.moveTo(xx, M.t); ctx.lineTo(xx, H - M.b); ctx.stroke();
  }
  ctx.setLineDash([]);

  const grid = new Map<number, number[]>();
  const px = new Float32Array(g.n), py = new Float32Array(g.n);
  const paths = FATE_LIST.map(() => new Path2D());
  for (let i = 0; i < g.n; i++) {
    if (Number.isNaN(L[i]) || Number.isNaN(N[i])) { px[i] = NaN; continue; }
    px[i] = x(L[i]); py[i] = y(N[i]);
    paths[codes[i]].moveTo(px[i] + 1.8, py[i]);
    paths[codes[i]].arc(px[i], py[i], 1.8, 0, Math.PI * 2);
    const key = Math.floor(px[i] / CELL) * 10000 + Math.floor(py[i] / CELL);
    const cell = grid.get(key);
    if (cell) cell.push(i); else grid.set(key, [i]);
  }
  for (const f of [FATE_CODE.na, FATE_CODE.unaffected, FATE_CODE.unclear, FATE_CODE.recovery, FATE_CODE.overshoot, FATE_CODE.persistent, FATE_CODE.rescued]) {
    ctx.globalAlpha = f === FATE_CODE.unaffected || f === FATE_CODE.na ? 1 : 0.8;
    ctx.fillStyle = p.fateByCode[f];
    ctx.fill(paths[f]);
  }
  ctx.globalAlpha = 1;
  marks.forEach((i, k) => {
    if (i === null || Number.isNaN(px[i])) return;
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = k === 0 ? 1.5 : 1;
    ctx.beginPath(); ctx.arc(px[i], py[i], k === 0 ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.lineWidth = 1;
  return { px, py, grid };
}

export function nearest(hit: Hit, mx: number, my: number): number | null {
  const cx = Math.floor(mx / CELL), cy = Math.floor(my / CELL);
  let best: number | null = null, bd = 144;
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      for (const i of hit.grid.get((cx + dx) * 10000 + cy + dy) ?? []) {
        const d = (hit.px[i] - mx) ** 2 + (hit.py[i] - my) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
  return best;
}
