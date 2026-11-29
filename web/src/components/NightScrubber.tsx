"use client";

import { scaleLinear, scaleSqrt } from "d3-scale";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FATE_CODE, FATE_INFO, FATE_LIST, type Fate } from "@/lib/classify";
import { fitCanvas, readPalette, type Palette } from "@/lib/palette";
import { Say, useStore } from "@/lib/store";
import { usePrefersReducedMotion, useSize } from "@/lib/useSize";

const SD_HOURS = 5;
const RS_HOURS = 2;
const END = SD_HOURS + RS_HOURS;
const STORY_GENES = ["Arc", "Homer1", "Cirbp"];
const LEGEND: Fate[] = ["rescued", "unclear", "persistent", "recovery", "unaffected"];

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

// deterministic pseudo-random so the "calm" baseline doesn't shimmer between renders
const hash = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

function clock(t: number) {
  // the experiment starts at lights-on (ZT0); show elapsed time as hh:mm
  const h = Math.floor(t);
  const m = Math.floor((t - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function NightScrubber() {
  const { genes, early, thresholds, paletteVersion, selected, mode } = useStore();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduced = usePrefersReducedMotion();
  const [wrapRef, size] = useSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paletteRef = useRef<Palette | null>(null);
  const raf = useRef(0);
  const started = useRef(false);

  // Pre-compute positions for genes tested in both contrasts, grouped by fate for draw order.
  const pts = useMemo(() => {
    if (!genes || !early) return null;
    const idx: number[] = [];
    // every gene measured after sleep loss; genes not measurable after recovery fade out instead of moving
    for (let i = 0; i < genes.n; i++) if (!Number.isNaN(genes.nlp.sd5[i])) idx.push(i);
    // draw unaffected first so coloured genes sit on top
    idx.sort((a, b) => (early[a] === FATE_CODE.unaffected ? 0 : 1) - (early[b] === FATE_CODE.unaffected ? 0 : 1));
    const n = idx.length;
    const x0 = new Float32Array(n), y0 = new Float32Array(n);
    const x1 = new Float32Array(n), y1 = new Float32Array(n);
    const x2 = new Float32Array(n), y2 = new Float32Array(n);
    const code = new Uint8Array(n);
    idx.forEach((g, j) => {
      x0[j] = (hash(g) - 0.5) * 0.18;
      y0[j] = hash(g + 7) * 0.6;
      x1[j] = genes.lfc.sd5[g];
      y1[j] = genes.nlp.sd5[g];
      const gone = Number.isNaN(genes.nlp.rs2[g]) || Number.isNaN(genes.lfc.rs2[g]);
      x2[j] = gone ? genes.lfc.sd5[g] : genes.lfc.rs2[g];
      y2[j] = gone ? genes.nlp.sd5[g] : genes.nlp.rs2[g];
      code[j] = early[g];
    });
    let yMax = 12;
    for (let j = 0; j < n; j++) yMax = Math.max(yMax, y1[j], y2[j]);
    const story = new Map<number, string>();
    for (const s of STORY_GENES) {
      const g = genes.bySymbol.get(s.toUpperCase());
      if (g !== undefined) {
        const j = idx.indexOf(g);
        if (j >= 0) story.set(j, s);
      }
    }
    return { idx, n, x0, y0, x1, y1, x2, y2, code, yMax, story };
  }, [genes, early]);

  const draw = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !pts || size.w === 0) return;
      const p = (paletteRef.current ??= readPalette());
      const W = size.w, H = size.h;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, W, H);
      const m = { l: 44, r: 16, t: 16, b: 40 };
      const x = scaleLinear().domain([-2.6, 2.6]).range([m.l, W - m.r]).clamp(true);
      // square-root y so the most significant genes don't pile up against the top edge
      const y = scaleSqrt().domain([0, pts.yMax]).range([H - m.b, m.t]).clamp(true);
      const cut = -Math.log10(thresholds.alpha);

      // axes
      ctx.strokeStyle = p.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x(0) + 0.5, m.t);
      ctx.lineTo(x(0) + 0.5, H - m.b);
      ctx.moveTo(m.l, H - m.b + 0.5);
      ctx.lineTo(W - m.r, H - m.b + 0.5);
      ctx.stroke();
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(m.l, Math.round(y(cut)) + 0.5);
      ctx.lineTo(W - m.r, Math.round(y(cut)) + 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = p.ink3;
      ctx.font = `11px ${p.mono}`;
      ctx.textAlign = "left";
      ctx.fillText(mode === "plain" ? "below = could be chance" : `FDR = ${thresholds.alpha}`, m.l + 6, y(cut) + 14);
      ctx.textAlign = "center";
      ctx.fillText(mode === "plain" ? "◂ turned down" : "◂ log2FC < 0", x(-1.6), H - 14);
      ctx.fillText(mode === "plain" ? "turned up ▸" : "log2FC > 0 ▸", x(1.6), H - 14);
      ctx.fillText(mode === "plain" ? "normal" : "0", x(0), H - 14);
      ctx.save();
      ctx.translate(14, (m.t + H - m.b) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(mode === "plain" ? "how sure we are ▸" : "−log10 FDR (√ scale) ▸", 0, 0);
      ctx.restore();

      // interpolate
      let k: number, ax: Float32Array, ay: Float32Array, bx: Float32Array, by: Float32Array;
      if (time <= SD_HOURS) {
        k = ease(time / SD_HOURS);
        ax = pts.x0; ay = pts.y0; bx = pts.x1; by = pts.y1;
      } else {
        k = ease((time - SD_HOURS) / RS_HOURS);
        ax = pts.x1; ay = pts.y1; bx = pts.x2; by = pts.y2;
      }
      const r = W < 500 ? 1.3 : 1.7;
      // batch by colour: one path per fate
      const paths = FATE_LIST.map(() => new Path2D());
      const px = new Float32Array(pts.n), py = new Float32Array(pts.n);
      for (let j = 0; j < pts.n; j++) {
        const cx = ax[j] + (bx[j] - ax[j]) * k;
        const cy = ay[j] + (by[j] - ay[j]) * k;
        const sx = x(cx), sy = y(cy);
        px[j] = sx; py[j] = sy;
        const path = paths[pts.code[j]];
        path.moveTo(sx + r, sy);
        path.arc(sx, sy, r, 0, Math.PI * 2);
      }
      // While awake, every gene is just "moved" or "not moved" (neutral ink).
      // Fate colours only fade in once recovery sleep starts: the reveal is the point.
      const reveal = time <= SD_HOURS ? 0 : k;
      const quiet = [FATE_CODE.unaffected, FATE_CODE.na];
      // rescued last: the green "coming home" genes are the payoff, so they sit on top
      const drawOrder = [FATE_CODE.na, FATE_CODE.unaffected, FATE_CODE.recovery, FATE_CODE.unclear, FATE_CODE.overshoot, FATE_CODE.persistent, FATE_CODE.rescued];
      drawOrder.forEach((c) => {
        const path = paths[c];
        if (c === FATE_CODE.na) {
          ctx.globalAlpha = 0.55 * (1 - reveal);
          ctx.fillStyle = p.ink2;
          if (reveal < 1) ctx.fill(path);
          return;
        }
        if (quiet.includes(c)) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = p.fateByCode[c];
          ctx.fill(path);
          return;
        }
        if (reveal < 1) {
          ctx.globalAlpha = 0.55 * (1 - reveal);
          ctx.fillStyle = p.ink2;
          ctx.fill(path);
        }
        if (reveal > 0) {
          ctx.globalAlpha = 0.85 * reveal;
          ctx.fillStyle = p.fateByCode[c];
          ctx.fill(path);
        }
      });
      ctx.globalAlpha = 1;

      // story genes + the gene selected in the explorer
      const labels = new Map(pts.story);
      if (selected !== null) {
        const j = pts.idx.indexOf(selected);
        if (j >= 0) labels.set(j, genes!.symbol[selected]);
      }
      if (time > 1) {
        ctx.font = `500 13px ${p.mono}`;
        ctx.textAlign = "left";
        labels.forEach((name, j) => {
          ctx.strokeStyle = p.ink;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(px[j], py[j], 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = p.ink;
          const right = px[j] < W - 90;
          ctx.textAlign = right ? "left" : "right";
          ctx.fillText(name, px[j] + (right ? 9 : -9), py[j] - 6);
        });
      }
    },
    [pts, size, thresholds.alpha, mode, selected, genes],
  );

  const offBalance = useMemo(() => {
    if (!pts) return 0;
    const cut = -Math.log10(thresholds.alpha);
    const before = t <= SD_HOURS;
    const k = before ? ease(t / SD_HOURS) : ease((t - SD_HOURS) / RS_HOURS);
    const a = before ? pts.y0 : pts.y1, b = before ? pts.y1 : pts.y2;
    let n = 0;
    for (let j = 0; j < pts.n; j++) {
      if (!before && pts.code[j] === FATE_CODE.na) continue; // not measured after recovery
      if (a[j] + (b[j] - a[j]) * k > cut) n++;
    }
    return n;
  }, [pts, t, thresholds.alpha]);

  // resize / palette changes
  useEffect(() => {
    if (canvasRef.current && size.w) fitCanvas(canvasRef.current, size.w, size.h);
    paletteRef.current = readPalette();
  }, [size, paletteVersion]);

  useEffect(() => {
    draw(t);
  }, [t, draw, size, paletteVersion]);

  // autoplay the night once, when the data arrives
  const play = useCallback(
    (from = 0) => {
      cancelAnimationFrame(raf.current);
      setPlaying(true);
      const start = performance.now();
      const speed = 1 / 1.1; // hours per second
      const tick = (now: number) => {
        const tt = from + ((now - start) / 1000) * speed;
        // brief hold at the end of sleep loss, so the peak can be read
        const pause = 0.9;
        let shown = Math.max(0, tt);
        if (tt > SD_HOURS && tt < SD_HOURS + pause) shown = SD_HOURS;
        else if (tt >= SD_HOURS + pause) shown = tt - pause;
        if (shown >= END) {
          setT(END);
          setPlaying(false);
          return;
        }
        setT(shown);
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [],
  );

  useEffect(() => {
    if (!pts || started.current || size.w === 0) return;
    const el = wrapRef.current;
    if (!el) return;
    // start the night only once the plot is actually on screen (matters on phones)
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || started.current) return;
        started.current = true;
        io.disconnect();
        // reduced motion: skip the animation and show the peak of sleep loss
        if (reduced) setT(SD_HOURS);
        else play(-0.4); // a short beat of calm before the clock starts
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [pts, reduced, play, size.w, wrapRef]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const phase = t <= SD_HOURS ? "awake" : "asleep";
  const counts = useMemo(() => {
    const c: Partial<Record<Fate, number>> = {};
    if (pts) for (let j = 0; j < pts.n; j++) {
      const f = FATE_LIST[pts.code[j]];
      c[f] = (c[f] ?? 0) + 1;
    }
    return c;
  }, [pts]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-6">
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-ink-3">
            {phase === "awake" ? <Say plain="Kept awake" sci="Sleep deprivation (SD)" /> : <Say plain="Catch-up sleep" sci="Recovery sleep" />}
          </div>
          <div className="font-mono text-4xl tabular text-ink md:text-5xl" aria-live="off">
            {clock(t)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] uppercase tracking-[0.14em] text-ink-3">
            <Say plain="Genes out of balance" sci={`Genes with FDR < ${thresholds.alpha}`} />
          </div>
          <div className="font-mono text-4xl tabular text-accent md:text-5xl">{offBalance.toLocaleString()}</div>
        </div>
      </div>

      <div ref={wrapRef} className="relative h-[52svh] min-h-[320px] w-full">
        <canvas
          ref={canvasRef}
          className="absolute inset-0"
          role="img"
          aria-label={`Volcano plot of ${pts?.n.toLocaleString() ?? ""} genes, animated from normal through 5 hours of sleep deprivation to 2 hours of recovery sleep. ${offBalance} genes currently significantly changed.`}
        />
        {!pts && (
          <div className="absolute inset-0 grid place-items-center font-mono text-sm text-ink-3">loading 16,624 genes…</div>
        )}
        <p
          className={`pointer-events-none absolute right-2 top-2 max-w-60 text-right font-display text-2xl leading-tight text-ink transition-opacity duration-700 ${t >= END - 0.001 ? "opacity-100" : "opacity-0"}`}
          aria-hidden={t < END - 0.001}
        >
          <span className="text-rescued">{(counts.rescued ?? 0).toLocaleString()} genes came home.</span>{" "}
          <span className="text-persistent">{(counts.persistent ?? 0).toLocaleString()} are still out.</span>
        </p>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => (playing ? (cancelAnimationFrame(raf.current), setPlaying(false)) : play(t >= END ? 0 : t))}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-line-2 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-bg focus-visible:outline-2 focus-visible:outline-accent"
          aria-label={playing ? "Pause" : "Play the night"}
        >
          {playing ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><rect x="2" y="1" width="3" height="10" /><rect x="7" y="1" width="3" height="10" /></svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden><path d="M3 1.5v9l7.5-4.5z" /></svg>
          )}
        </button>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 flex h-1.5 -translate-y-1/2 overflow-hidden rounded-full">
            <div style={{ width: `${(SD_HOURS / END) * 100}%`, background: "var(--track-wake)" }} />
            <div style={{ width: `${(RS_HOURS / END) * 100}%`, background: "var(--track-sleep)" }} />
          </div>
          <input
            type="range"
            className="range relative"
            min={0}
            max={END}
            step={0.01}
            value={t}
            onChange={(e) => {
              cancelAnimationFrame(raf.current);
              setPlaying(false);
              setT(+e.target.value);
            }}
            aria-label="Time through the experiment, in hours"
            aria-valuetext={`${clock(t)}, ${phase === "awake" ? "kept awake" : "recovery sleep"}`}
          />
          <div className="mt-1 flex font-mono text-[11px] text-ink-3">
            <span style={{ width: `${(SD_HOURS / END) * 100}%` }}>0 h · <Say plain="lights on, kept awake" sci="ZT0 · SD start" /></span>
            <span>5 h · <Say plain="allowed to sleep" sci="RS start" /></span>
          </div>
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {LEGEND.map((f) => (
          <li key={f} className="flex items-center gap-2 text-ink-2">
            <span className="size-2.5 rounded-full" style={{ background: `var(--fate-${f})`, outline: f === "unaffected" ? "1px solid var(--line-2)" : undefined }} />
            {FATE_INFO[f].name}
            <span className="font-mono text-xs tabular text-ink-3">{(counts[f] ?? 0).toLocaleString()}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-ink-3">
        <Say
          plain="Real measurements exist at 0, 5 and 7 hours. The motion between them is just to help your eye follow each gene."
          sci="Measured states: HC (rest, jittered at origin), SD5 vs HC5, RS2 vs HC7 (PFC). Positions between them are linearly interpolated for display only."
        />
      </p>
    </div>
  );
}
