// The night sky of genes, shared by the story and the playground.
// Draws straight to the canvas inside the animation loop, so React only updates the small readouts.
// Small changes from scrolling or scrubbing draw at once; bigger jumps ease over about a second.
// Shows one headline number above the sky and pins a label next to the star in focus.
// The canvas is only resized when its box changes; drawing lives in lib/skyDraw.ts.
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fitCanvas, readPalette } from "@/lib/palette";
import { drawSky, litCount, type Sky, type SkyState } from "@/lib/skyDraw";
import { useStore } from "@/lib/store";
import { usePrefersReducedMotion, useSize } from "@/lib/useSize";

const ease = (k: number) => 1 - Math.pow(1 - k, 3);

interface Props { sky: Sky; target: SkyState; label?: string; stat?: { value: number; label: string } }
interface Readout { t: number; tag: { x: number; y: number } | null }

export function SkyCanvas({ sky, target, label, stat }: Props) {
  const { genes, thresholds, paletteVersion } = useStore();
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const shownRef = useRef({ t: target.t, chart: target.chart });
  const reduced = usePrefersReducedMotion();
  const [readout, setReadout] = useState<Readout>({ t: target.t, tag: null });
  const [chartish, setChartish] = useState(target.chart > 0.5);
  const palette = useMemo(() => (typeof window === "undefined" || paletteVersion < 0 ? null : readPalette()), [paletteVersion]);

  useEffect(() => {
    if (canvasRef.current && size.w) ctxRef.current = fitCanvas(canvasRef.current, size.w, size.h);
  }, [size]);

  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !palette || !size.w) return;
    const from = { ...shownRef.current };
    const to = { t: target.t, chart: target.chart };
    const paint = (k: number) => {
      const cur = { t: from.t + (to.t - from.t) * k, chart: from.chart + (to.chart - from.chart) * k };
      shownRef.current = cur;
      const tag = drawSky(ctx, size.w, size.h, sky, { ...target, ...cur }, palette, thresholds.alpha);
      return { t: cur.t, tag, chart: cur.chart };
    };
    const publish = (r: { t: number; tag: Readout["tag"]; chart: number }) => {
      setReadout((prev) => (Math.abs(prev.t - r.t) < 0.001 && prev.tag?.x === r.tag?.x && prev.tag?.y === r.tag?.y ? prev : { t: r.t, tag: r.tag }));
      setChartish(r.chart > 0.5);
    };
    let raf = 0;
    const small = Math.abs(to.t - from.t) < 0.08 && Math.abs(to.chart - from.chart) < 0.01;
    if (reduced || small) {
      const r = paint(1);
      raf = requestAnimationFrame(() => publish(r));
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    const dur = Math.abs(from.chart - to.chart) > 0.01 ? 1200 : 900;
    const tick = (now: number) => {
      const k = ease(Math.min(1, (now - start) / dur));
      publish(paint(k));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sky, target, size, palette, thresholds.alpha, reduced]);

  const lit = useMemo(() => litCount(sky, readout.t, thresholds.alpha), [sky, readout.t, thresholds.alpha]);
  const name = label ?? (target.selected !== null && genes ? genes.symbol[target.selected] : null);
  const head = stat ?? { value: lit, label: "genes out of place" };
  const tag = readout.tag;

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <canvas ref={canvasRef} className="absolute inset-0" role="img"
        style={{ maskImage: chartish ? "none" : "radial-gradient(ellipse 70% 62% at 50% 50%, #000 55%, transparent 100%)" }}
        aria-label={`Night sky of ${sky.idx.length.toLocaleString("en-US")} genes; ${lit.toLocaleString("en-US")} are out of place`} />
      <div className="pointer-events-none absolute inset-x-0 top-2 text-center">
        <div className="font-display text-2xl leading-none text-accent tabular-nums">{head.value.toLocaleString("en-US")}</div>
        <div className="mt-1 text-xs text-muted">{head.label}</div>
      </div>
      {tag && name && (
        <div className="pointer-events-none absolute whitespace-nowrap rounded-md border border-line bg-surface px-2 py-1 text-xs font-medium text-ink shadow-soft"
          style={{ left: Math.min(tag.x + 14, size.w - 170), top: Math.max(tag.y - 34, 0) }}>
          {name}
        </div>
      )}
    </div>
  );
}
