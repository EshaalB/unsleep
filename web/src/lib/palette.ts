import { FATE_LIST, type Fate } from "./classify";

export interface Palette {
  bg: string;
  ink: string;
  ink2: string;
  ink3: string;
  line: string;
  up: string;
  down: string;
  cell: string;
  fate: Record<Fate, string>;
  fateByCode: string[];
  mono: string;
  serif: string;
}

/** Canvas can't read Tailwind classes, so it reads the same CSS tokens the DOM uses. */
export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  const fate = Object.fromEntries(FATE_LIST.map((f) => [f, v(`--fate-${f}`)])) as Record<Fate, string>;
  return {
    bg: v("--bg"),
    ink: v("--ink"),
    ink2: v("--ink-2"),
    ink3: v("--ink-3"),
    line: v("--line"),
    up: v("--up"),
    down: v("--down"),
    cell: v("--cell"),
    fate,
    fateByCode: FATE_LIST.map((f) => fate[f]),
    mono: v("--font-geist-mono") || "monospace",
    serif: v("--font-serif") || "serif",
  };
}

function hexToRgb(h: string): [number, number, number] {
  const m = h.replace("#", "");
  const n = parseInt(m.length === 3 ? m.split("").map((c) => c + c).join("") : m, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Diverging color: down ← cell → up, t in [-1, 1]. */
export function diverging(p: Palette, t: number): string {
  const a = hexToRgb(p.cell);
  const b = hexToRgb(t < 0 ? p.down : p.up);
  const k = Math.min(1, Math.abs(t));
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Size a canvas for crisp drawing on high-DPI screens. */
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
