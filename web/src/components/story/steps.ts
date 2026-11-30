// The nine steps of "A night in the brain", each one screen of scrolling.
// A step names what the sky shows, its short title and one line of text.
// Scrub steps tie the sky to scrolling: the night clock or the sky-to-chart change.
// Details for scientists sit in "more", shown only when asked for.
// Numbers come from the exported data, never typed in by hand.
import type { Summary } from "@/lib/data";

export type StepId = "intro" | "awake" | "gene" | "fair" | "night" | "sleep" | "teams" | "chart" | "meaning";

export interface Step {
  id: StepId;
  title: string;
  line: (n: Numbers) => string;
  more?: (n: Numbers) => string;
}

export interface Numbers {
  genes: number;
  changed: number;
  tested: number;
  arcX: number;
  rescued: number;
  unclear: number;
  persistent: number;
  recovery: number;
  human: number;
}

const f = (x: number) => x.toLocaleString("en-US");

export const STEPS: Step[] = [
  { id: "intro", title: "You stayed up late", line: () => "Each light is one gene in a mouse’s brain. Scroll to keep the mouse awake" },
  { id: "awake", title: "Hours awake", line: () => "A light turns coral once its gene has clearly changed",
    more: () => "Measured at 0 and 5 hours; the sky moves smoothly between them" },
  { id: "gene", title: "One light, one gene", line: (n) => `Arc is an alarm gene. After 5 hours awake the cell reads it ${n.arcX.toFixed(1)}× more`,
    more: () => "A gene is a recipe; how often the cell reads it is the gene’s activity, its brightness here" },
  { id: "fair", title: "A fair test", line: () => "Each sleepless mouse is compared with one that slept, at the same time of day",
    more: () => "Many genes follow a daily clock, so the controls are sampled at matching hours (GSE237419, 42 brain samples)" },
  { id: "night", title: "One lost night", line: (n) => `About a third of the ${f(n.tested)} genes measured`,
    more: (n) => `${f(n.changed)} genes at false discovery rate under 5% (DESeq2). Most change only a little: sleep loss nudges thousands of genes` },
  { id: "sleep", title: "Catch-up sleep", line: () => "Scroll to let the mouse sleep. Which lights settle back?",
    more: () => "Settled back means no longer different from mice that slept and at least halfway back. Measured at 2 hours" },
  { id: "teams", title: "Who is still awake?", line: () => "Genes work in teams. Pick one to see its constellation",
    more: () => "Teams are pathways the analysis found over-represented; members are the exact genes it reported" },
  { id: "chart", title: "How scientists see it", line: () => "Left and right: how much a gene changed. Up: how sure we are",
    more: () => "This is a volcano plot: log2 fold change against −log10 false discovery rate, after 2 hours of sleep" },
  { id: "meaning", title: "What this means", line: (n) => `Mouse data can’t judge your own sleep, but at least ${n.human}% of these genes exist in people too` },
];

export function numbers(s: Summary, counts: Record<string, number>, arcX: number, human: number): Numbers {
  const sd5 = s.contrasts.find((c) => c.id === "sd5")!;
  return {
    genes: s.nGenes, changed: sd5.sig, tested: sd5.tested, arcX, human,
    rescued: counts.rescued, unclear: counts.unclear, persistent: counts.persistent, recovery: counts.recovery,
  };
}
