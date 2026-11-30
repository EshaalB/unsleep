// Draws every gene as a star in a night sky, and can reshape the sky into the real volcano chart.
// A star's height comes from its measured fold change; it glows coral while that change is reliable.
// t runs 0 (rest) to 1 (5 h awake) to 2 (2 h of recovery sleep); values between are drawn smoothly.
// chart runs 0 (sky) to 1 (volcano plot, with axes) so the metaphor can be revealed as data.
// A focus set brightens one group of stars and dims the rest; lines join a constellation.
import { scaleLinear, scaleSqrt } from "d3-scale";
import type { GeneData } from "./data";
import type { Fate } from "./classify";
import type { Palette } from "./palette";

export interface Sky {
  idx: Int32Array; bx: Float32Array; by: Float32Array; r: Float32Array; glow: Float32Array;
  l: Float32Array[]; n: Float32Array[]; gone: Uint8Array; yMax: number;
}

export interface SkyState {
  t: number; chart: number;
  focus: Set<number> | null;
  lines: [number, number][];
  selected: number | null;
  tone?: Fate;
}

const hash = (i: number, s: number) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function prepareSky(g: GeneData): Sky {
  const keep: number[] = [];
  for (let i = 0; i < g.n; i++) if (!Number.isNaN(g.nlp.sd5[i])) keep.push(i);
  const n = keep.length;
  const sky: Sky = {
    idx: Int32Array.from(keep), bx: new Float32Array(n), by: new Float32Array(n), r: new Float32Array(n), glow: new Float32Array(n),
    l: [0, 1, 2].map(() => new Float32Array(n)), n: [0, 1, 2].map(() => new Float32Array(n)), gone: new Uint8Array(n), yMax: 12,
  };
  keep.forEach((gi, j) => {
    const u = 2 * hash(gi, 2) - 1;
    sky.bx[j] = hash(gi, 1);
    sky.by[j] = 0.52 + 0.4 * Math.sign(u) * Math.pow(Math.abs(u), 1.7) + (sky.bx[j] - 0.5) * 0.14;
    sky.r[j] = 0.45 + Math.pow(hash(gi, 3), 5) * 1.5;
    sky.glow[j] = Math.pow(hash(gi, 4), 2.2);
    const gone = Number.isNaN(g.nlp.rs2[gi]);
    sky.gone[j] = gone ? 1 : 0;
    sky.l[1][j] = g.lfc.sd5[gi];
    sky.n[1][j] = g.nlp.sd5[gi];
    sky.l[2][j] = gone ? g.lfc.sd5[gi] : g.lfc.rs2[gi];
    sky.n[2][j] = gone ? g.nlp.sd5[gi] : g.nlp.rs2[gi];
    sky.yMax = Math.max(sky.yMax, sky.n[1][j], sky.n[2][j]);
  });
  return sky;
}

function at(a: Float32Array[], j: number, t: number) {
  const s = t <= 1 ? 0 : 1;
  const k = t <= 1 ? t : t - 1;
  return a[s][j] + (a[s + 1][j] - a[s][j]) * k;
}

export function litCount(sky: Sky, t: number, alpha: number) {
  const cut = -Math.log10(alpha);
  let c = 0;
  for (let j = 0; j < sky.idx.length; j++) if (!(t > 1 && sky.gone[j]) && at(sky.n, j, t) > cut) c++;
  return c;
}

export function drawSky(ctx: CanvasRenderingContext2D, W: number, H: number, sky: Sky, s: SkyState, p: Palette, alpha: number) {
  ctx.clearRect(0, 0, W, H);
  const cut = -Math.log10(alpha);
  const m = { l: 56, r: 24, t: 96, b: 64 };
  const cx = scaleLinear().domain([-2.6, 2.6]).range([m.l, W - m.r]).clamp(true);
  const cy = scaleSqrt().domain([0, sky.yMax]).range([H - m.b, m.t]).clamp(true);
  const k = s.chart;
  const lift = Math.min(H, W) * 0.07;
  const shrink = W < 520 ? 0.65 : 1;
  const x0 = m.l, xs = (W - m.r - m.l) / 5.2, yb = H - m.b, ys = H - m.b - m.t;
  const pos = (j: number): [number, number] => {
    const l = at(sky.l, j, s.t), sx = sky.bx[j] * W, sy = sky.by[j] * H - Math.max(-3, Math.min(3, l)) * lift;
    if (k === 0) return [sx, sy];
    const nl = Math.min(at(sky.n, j, s.t), sky.yMax);
    const chx = x0 + (Math.max(-2.6, Math.min(2.6, l)) + 2.6) * xs, chy = yb - Math.sqrt(Math.max(0, nl) / sky.yMax) * ys;
    return [sx + (chx - sx) * k, sy + (chy - sy) * k];
  };
  if (k > 0) {
    ctx.globalAlpha = k;
    ctx.strokeStyle = p.support;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(m.l, H - m.b + 0.5); ctx.lineTo(W - m.r, H - m.b + 0.5); ctx.stroke();
    ctx.setLineDash([2, 4]); ctx.strokeStyle = p.muted; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(m.l, cy(cut)); ctx.lineTo(W - m.r, cy(cut)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx(0), m.t); ctx.lineTo(cx(0), H - m.b); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = p.muted;
    ctx.font = `400 11px ${p.mono}`;
    ctx.textAlign = "left"; ctx.fillText("turned down", m.l, H - m.b + 24);
    ctx.textAlign = "right"; ctx.fillText("turned up", W - m.r, H - m.b + 24);
    ctx.textAlign = "center"; ctx.fillText("normal", cx(0), H - m.b + 24);
    ctx.fillText("log2 fold change", (m.l + W - m.r) / 2, H - m.b + 46);
    ctx.save(); ctx.translate(20, (m.t + H - m.b) / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText("more certain  (−log10 FDR)", 0, 0); ctx.restore();
    ctx.textAlign = "right"; ctx.fillText("below this line could be chance", W - m.r, cy(cut) + 18);
  }
  const lit = new Path2D(), hot = new Path2D();
  const hotR = s.focus && s.focus.size > 200 ? 1.8 : 2.6;
  const dim = s.focus ? 0.35 : 1;
  const tiers = [0.22, 0.45, 0.85];
  ctx.fillStyle = p.muted;
  for (let tier = 0; tier < 3; tier++) {
    ctx.globalAlpha = tiers[tier] * dim;
    for (let j = 0; j < sky.idx.length; j++) {
      if (s.t > 1 && sky.gone[j]) continue;
      const g = sky.glow[j], tj = g < 0.2 ? 0 : g < 0.6 ? 1 : 2;
      if (tj !== tier || s.focus?.has(sky.idx[j]) || at(sky.n, j, s.t) > cut) continue;
      const [x, y] = pos(j);
      const d = sky.r[j] * shrink * (1 + k * 0.3) * 1.7;
      ctx.fillRect(x - d / 2, y - d / 2, d, d);
    }
  }
  for (let j = 0; j < sky.idx.length; j++) {
    if (s.t > 1 && sky.gone[j]) continue;
    const focusMe = s.focus?.has(sky.idx[j]) ?? false;
    if (!focusMe && at(sky.n, j, s.t) <= cut) continue;
    const [x, y] = pos(j);
    const r = focusMe ? hotR : sky.r[j] * shrink * (1 + k * 0.3);
    const target = focusMe ? hot : lit;
    target.moveTo(x + r, y);
    target.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.globalAlpha = 0.9 * dim; ctx.fillStyle = p.accent; ctx.fill(lit);
  if (s.lines.length && k < 0.95) {
    const byGene = new Map<number, [number, number]>();
    for (let j = 0; j < sky.idx.length; j++) if (s.focus?.has(sky.idx[j])) byGene.set(sky.idx[j], pos(j));
    ctx.globalAlpha = 0.55 * (1 - k); ctx.strokeStyle = p.ink; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const [a, b] of s.lines) {
      const pa = byGene.get(a), pb = byGene.get(b);
      if (pa && pb) { ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); }
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = s.tone ? p.fate[s.tone] : p.ink; ctx.fill(hot);
  const sel = s.selected === null ? -1 : sky.idx.indexOf(s.selected);
  if (sel >= 0) {
    const [x, y] = pos(sel);
    ctx.strokeStyle = p.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.stroke();
    return { x, y };
  }
  return null;
}
