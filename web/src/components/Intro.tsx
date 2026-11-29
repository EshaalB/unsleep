"use client";

import { GeneSearch } from "./GeneSearch";
import { Say, useStore } from "@/lib/store";

export function Intro() {
  const { summary, error } = useStore();
  const sd5 = summary?.contrasts.find((c) => c.id === "sd5");
  return (
    <div className="flex flex-col gap-8 lg:pt-6">
      <p className="font-mono text-xs text-ink-3">
        <Say plain="Mouse brain · 42 samples · " sci="GSE237419 · bulk RNA-seq · n = 42 · " />
        {summary ? summary.nGenes.toLocaleString() : "16,624"} genes
      </p>
      <h1 className="font-display text-5xl leading-[1.02] text-ink md:text-6xl xl:text-7xl">
        Skip a night of sleep and thousands of brain genes shift.{" "}
        <span className="italic text-accent">Does sleep put them back?</span>
      </h1>
      <p className="max-w-lg text-lg leading-relaxed text-ink-2">
        <Say
          plain={<>Each dot is one gene in the front of a mouse&apos;s brain. Press play: first the mice are kept awake for 5 hours and over 5,000 genes drift away from normal. Then they&apos;re allowed to sleep for 2, and you can watch which ones come home.</>}
          sci={<>Points are genes: x = log2FC vs circadian-matched home-cage controls, y = −log10 FDR (PyDESeq2). Animated HC → SD5 → RS2 in prefrontal cortex; {sd5 ? sd5.sig.toLocaleString() : "—"} DEGs at SD5. Colour = fate after recovery sleep.</>}
        />
      </p>
      <div className="hidden max-w-md lg:block">
        <GeneSearch />
      </div>
      {error && <p className="text-sm text-overshoot">Couldn&apos;t load data: {error}</p>}
    </div>
  );
}

export function SectionHead({
  kicker,
  plain,
  sci,
  compact,
}: {
  kicker: string;
  plain: { title: string; body: string };
  sci: { title: string; body: string };
  compact?: boolean;
}) {
  const { mode } = useStore();
  const c = mode === "plain" ? plain : sci;
  return (
    <div className={compact ? "flex flex-col gap-3" : "mb-10 grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-end md:gap-14"}>
      <div>
        <p className="mb-3 font-mono text-xs text-ink-3">{kicker}</p>
        <h2 className="font-display text-4xl leading-[1.05] text-ink md:text-5xl">{c.title}</h2>
      </div>
      <p className="max-w-xl text-base leading-relaxed text-ink-2">{c.body}</p>
    </div>
  );
}
