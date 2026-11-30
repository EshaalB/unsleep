// The gene field: every measured gene as one point, drawn as a sky or as a volcano plot.
// Draws straight to the canvas inside the animation loop, so React only updates the small label.
// Small changes from the timeline draw at once; switching view or filter eases over 600 ms.
// Pins the selected gene's name next to its point.
// The canvas is only resized when its box changes; drawing lives in lib/skyDraw.ts.
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fitCanvas, readPalette } from "@/lib/palette";
import { drawSky, type Sky, type SkyState } from "@/lib/skyDraw";
import { useStore } from "@/lib/store";
import { usePrefersReducedMotion, useSize } from "@/lib/useSize";

const ease = (k: number) => 1 - Math.pow(1 - k, 3);

interface Props { sky: Sky; target: SkyState; label?: string }
type Tag = { x: number; y: number } | null;

export function SkyCanvas({ sky, target, label }: Props) {
  const { genes, thresholds, paletteVersion } = useStore();
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const shownRef = useRef({ t: target.t, chart: target.chart });
  const reduced = usePrefersReducedMotion();
  const [tag, setTag] = useState<Tag>(null);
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
      return drawSky(ctx, size.w, size.h, sky, { ...target, ...cur }, palette, thresholds.alpha);
    };
    const publish = (p: Tag) => setTag((prev) => (prev?.x === p?.x && prev?.y === p?.y ? prev : p));
    let raf = 0;
    if (reduced || Math.abs(to.chart - from.chart) < 0.01) {
      const p = paint(1);
      raf = requestAnimationFrame(() => publish(p));
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    const tick = (now: number) => {
      const k = ease(Math.min(1, (now - start) / 600));
      publish(paint(k));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sky, target, size, palette, thresholds.alpha, reduced]);

  const name = label ?? (target.selected !== null && genes ? genes.symbol[target.selected] : null);
  const chart = target.chart > 0.5;

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <canvas ref={canvasRef} className="absolute inset-0" role="img"
        style={{ maskImage: chart ? "none" : "radial-gradient(ellipse 72% 66% at 50% 50%, #000 60%, transparent 100%)" }}
        aria-label={`${chart ? "Volcano plot" : "Field"} of ${sky.idx.length.toLocaleString("en-US")} genes`} />
      {tag && name && (
        <div className="pointer-events-none absolute whitespace-nowrap rounded-md border border-line-strong bg-raised px-2 py-1 font-mono text-xs text-ink"
          style={{ left: Math.min(tag.x + 12, size.w - 120), top: Math.max(tag.y - 32, 0) }}>
          {name}
        </div>
      )}
    </div>
  );
}
