// The sticky night sky behind the story: one star per gene, redrawn as the story moves.
// It eases the time of night and the sky-to-chart shape towards what the current chapter asks.
// Shows one headline number above the sky and pins a label next to the star in focus.
// Small changes from holding or dragging follow at once; reduced motion never eases.
// Drawing itself lives in lib/skyDraw.ts; this file only handles timing and size.
"use client";

import { useEffect, useRef, useState } from "react";
import { fitCanvas, readPalette } from "@/lib/palette";
import { drawSky, litCount, type Sky, type SkyState } from "@/lib/skyDraw";
import { useStore } from "@/lib/store";
import { usePrefersReducedMotion, useSize } from "@/lib/useSize";

const ease = (k: number) => 1 - Math.pow(1 - k, 3);

interface Props { sky: Sky; target: SkyState; label?: string; stat?: { value: number; label: string } }

export function SkyCanvas({ sky, target, label, stat }: Props) {
  const { genes, thresholds, paletteVersion } = useStore();
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState({ t: target.t, chart: target.chart });
  const shownRef = useRef(shown);
  const [tag, setTag] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const small = Math.abs(target.t - shownRef.current.t) < 0.08 && Math.abs(target.chart - shownRef.current.chart) < 0.01;
    if (reduced || small) {
      shownRef.current = { t: target.t, chart: target.chart };
      const id = requestAnimationFrame(() => setShown(shownRef.current));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const from = { ...shownRef.current };
    const start = performance.now();
    const dur = Math.abs(from.chart - target.chart) > 0.01 ? 1200 : 900;
    const tick = (now: number) => {
      const k = ease(Math.min(1, (now - start) / dur));
      shownRef.current = { t: from.t + (target.t - from.t) * k, chart: from.chart + (target.chart - from.chart) * k };
      setShown(shownRef.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target.t, target.chart, reduced]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !sky || !size.w) return;
    const ctx = fitCanvas(c, size.w, size.h);
    const at = drawSky(ctx, size.w, size.h, sky, { ...target, ...shown }, readPalette(), thresholds.alpha);
    const id = requestAnimationFrame(() => setTag(at));
    return () => cancelAnimationFrame(id);
  }, [sky, size, shown, target, thresholds.alpha, paletteVersion]);

  const lit = sky ? litCount(sky, shown.t, thresholds.alpha) : 0;
  const name = label ?? (target.selected !== null && genes ? genes.symbol[target.selected] : null);
  const head = stat ?? { value: lit, label: "genes out of place" };

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <canvas ref={canvasRef} className="absolute inset-0" role="img"
        style={{ maskImage: shown.chart < 0.5 ? "radial-gradient(ellipse 70% 62% at 50% 50%, #000 55%, transparent 100%)" : "none" }}
        aria-label={`Night sky of ${sky?.idx.length.toLocaleString("en-US") ?? ""} genes; ${lit.toLocaleString("en-US")} are out of place`} />
      <div className="pointer-events-none absolute inset-x-0 top-2 text-center">
        <div className="font-display text-2xl leading-none text-accent tabular-nums">{head.value.toLocaleString("en-US")}</div>
        <div className="mt-1 text-xs text-muted">{head.label}</div>
      </div>
      {tag && name && (
        <div className="pointer-events-none absolute whitespace-nowrap rounded-md border border-line bg-[color-mix(in_srgb,var(--surface)_85%,transparent)] px-2 py-1 text-xs font-medium text-ink shadow-soft backdrop-blur-sm"
          style={{ left: Math.min(tag.x + 14, size.w - 170), top: Math.max(tag.y - 34, 0) }}>
          {name}
        </div>
      )}
    </div>
  );
}
