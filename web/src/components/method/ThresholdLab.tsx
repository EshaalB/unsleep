// Lets anyone move the two lines every result depends on and watch the answer change.
// One slider sets how certain a change must be, the other how big it must be.
// All 16,000 genes are re-sorted instantly in the browser with the pipeline's rules.
// A preset shows why the analysis uses no size cutoff: most of the signal disappears.
// The volcano plot and heatmap on this page follow the same settings.
"use client";

import { useMemo } from "react";
import { countFates, FATE_INFO, type Fate } from "@/lib/classify";
import { num } from "@/lib/format";
import { useStore } from "@/lib/store";

const ALPHAS = [0.001, 0.005, 0.01, 0.05, 0.1];
const STACK: Fate[] = ["rescued", "unclear", "persistent", "overshoot", "recovery"];
const PRESETS = [
  { label: "As used here", alpha: 0.05, minLfc: 0 },
  { label: "Only changes of 2× or more", alpha: 0.05, minLfc: 1 },
];

export function ThresholdLab() {
  const { genes, early, thresholds, setThresholds } = useStore();
  const counts = useMemo(() => (early ? countFates(early) : null), [early]);
  const changed = useMemo(() => {
    if (!genes) return 0;
    const cut = -Math.log10(thresholds.alpha);
    let n = 0;
    for (let i = 0; i < genes.n; i++) if (genes.nlp.sd5[i] > cut && Math.abs(genes.lfc.sd5[i]) >= thresholds.minLfc) n++;
    return n;
  }, [genes, thresholds]);
  if (!counts || !genes) return null;
  const tested = genes.n - counts.na;
  const strict = thresholds.minLfc >= 1;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <div className="flex flex-col gap-8">
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="alpha" className="text-sm text-ink">How certain a change must be</label>
            <span className="text-sm text-muted">FDR below {thresholds.alpha}</span>
          </div>
          <input id="alpha" type="range" className="range" min={0} max={ALPHAS.length - 1} step={1} value={ALPHAS.indexOf(thresholds.alpha)}
            onChange={(e) => setThresholds({ ...thresholds, alpha: ALPHAS[+e.target.value] })} aria-valuetext={`FDR below ${thresholds.alpha}`} />
          <div className="flex justify-between text-xs text-muted"><span>stricter</span><span>looser</span></div>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="lfc" className="text-sm text-ink">How big a change must be</label>
            <span className="text-sm text-muted">{thresholds.minLfc === 0 ? "any size" : `${Math.pow(2, thresholds.minLfc).toFixed(1)}× or more`}</span>
          </div>
          <input id="lfc" type="range" className="range" min={0} max={2} step={0.1} value={thresholds.minLfc}
            onChange={(e) => setThresholds({ ...thresholds, minLfc: +e.target.value })} />
          <div className="flex justify-between text-xs text-muted"><span>any</span><span>2×</span><span>4×</span></div>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const on = thresholds.alpha === p.alpha && thresholds.minLfc === p.minLfc;
            return (
              <button key={p.label} type="button" onClick={() => setThresholds({ alpha: p.alpha, minLfc: p.minLfc })} aria-pressed={on}
                className={`press rounded-lg px-3 py-1.5 text-sm transition-colors ${on ? "bg-raised text-ink" : "text-muted hover:bg-surface hover:text-ink"}`}>
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div>
          <span className="font-display text-2xl text-accent">{num(changed)}</span>
          <span className="ml-2 text-sm text-muted">of {num(tested)} genes changed after 5 h awake</span>
        </div>
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-[var(--fate-unaffected)]" role="img"
          aria-label={STACK.map((f) => `${FATE_INFO[f].name} ${counts[f]}`).join(", ")}>
          {STACK.map((f) => (
            <div key={f} className="h-full" style={{ flexBasis: `${(counts[f] / tested) * 100}%`, background: `var(--fate-${f})` }} />
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
          {[...STACK, "unaffected" as Fate].map((f) => (
            <li key={f} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-muted"><span className="size-2 rounded-full" style={{ background: `var(--fate-${f})` }} />{FATE_INFO[f].name}</span>
              <span className="text-ink">{num(counts[f])}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm leading-relaxed text-muted">
          {strict
            ? `With a 2× rule only ${num(changed)} genes survive. Sleep loss nudges thousands of genes a little (the typical change is about 1.2×) rather than flipping a few by a lot, so this analysis, like the original paper, counts every reliable change`
            : "Stricter settings give fewer genes but more certainty about each one. The second preset shows why no size cutoff is used"}
        </p>
      </div>
    </div>
  );
}
