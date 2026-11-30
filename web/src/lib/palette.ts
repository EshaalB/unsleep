// Reads the colour and font tokens from CSS so canvas drawings match the page.
// Canvas cannot use CSS variables directly, so each draw call asks for a palette.
// Provides a diverging colour for fold changes: teal for down, orange for up.
// Sizes a canvas for sharp lines on high-density screens.
// Used by the night chart, the explorer chart and the heatmap.
import { FATE_LIST, type Fate } from "./classify";

export interface Palette {
  ink: string;
  muted: string;
  line: string;
  lineStrong: string;
  support: string;
  accent: string;
  up: string;
  down: string;
  cell: string;
  fate: Record<Fate, string>;
  fateByCode: string[];
  sans: string;
  mono: string;
}

export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  const fate = Object.fromEntries(FATE_LIST.map((f) => [f, v(`--fate-${f}`)])) as Record<Fate, string>;
  return {
    ink: v("--ink"),
    muted: v("--muted"),
    line: v("--line"),
    lineStrong: v("--line-strong"),
    support: v("--support"),
    accent: v("--accent"),
    up: v("--up"),
    down: v("--down"),
    cell: v("--cell"),
    fate,
    fateByCode: FATE_LIST.map((f) => fate[f]),
    sans: v("--font-general") || "sans-serif",
    mono: v("--font-general") || "sans-serif",
  };
}

function hexToRgb(h: string): [number, number, number] {
  const m = h.replace("#", "");
  const n = parseInt(m.length === 3 ? m.split("").map((c) => c + c).join("") : m, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function diverging(p: Palette, t: number): string {
  const a = hexToRgb(p.cell);
  const b = hexToRgb(t < 0 ? p.down : p.up);
  const k = Math.min(1, Math.abs(t));
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function fitCanvas(canvas: HTMLCanvasElement, w: number, h: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
