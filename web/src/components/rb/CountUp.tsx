// Animated number that counts up to its value when it first scrolls into view.
// Adapted from CountUp in React Bits by David Haz (reactbits.dev), licence in REACT-BITS-LICENSE.md.
// Trimmed to whole numbers with thousands separators, which is all this site needs.
// If the value changes later it counts from where it was, so totals feel continuous.
// Reduced motion shows the final number straight away.
"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";

const fmt = (v: number) => Math.round(v).toLocaleString("en-US");

export function CountUp({ to, duration = 1.1, className }: { to: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const current = useRef(0);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = to;
      el.textContent = fmt(to);
      return;
    }
    const run = animate(current.current, to, {
      duration,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => {
        current.current = v;
        el.textContent = fmt(v);
      },
    });
    return () => run.stop();
  }, [inView, to, duration]);

  return (
    <span className={`tabular-nums ${className ?? ""}`}>
      <span ref={ref} aria-hidden>0</span>
      <span className="sr-only">{fmt(to)}</span>
    </span>
  );
}
