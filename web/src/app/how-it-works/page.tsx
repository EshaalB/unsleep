// How it works: the experiment, the method, the findings and how to check them.
// Written for anyone first, with the exact statistics one click away in each block.
// A contents list on wide screens jumps to each block.
// Each block is a white card; the contents list scrolls smoothly and marks the block in view.
// Uses the same data download as the home page through the shared store.
import type { Metadata } from "next";
import { Comparisons } from "@/components/method/Comparisons";
import { Experiment } from "@/components/method/Experiment";
import { FindingsAwake } from "@/components/method/FindingsAwake";
import { FindingsMeaning } from "@/components/method/FindingsMeaning";
import { FindingsRecovery } from "@/components/method/FindingsRecovery";
import { Heatmap } from "@/components/method/Heatmap";
import { Limits, References } from "@/components/method/Limits";
import { PaperCheck } from "@/components/method/PaperCheck";
import { Reproduce } from "@/components/method/Reproduce";
import { Steps } from "@/components/method/Steps";
import { ThresholdLab } from "@/components/method/ThresholdLab";
import { Footer } from "@/components/ui/Footer";
import { Ready } from "@/components/ui/Ready";
import { Section } from "@/components/ui/Section";
import { Toc } from "@/components/ui/Toc";
import { TopBar } from "@/components/ui/TopBar";

export const metadata: Metadata = { title: "How it works – Unsleep" };

const BLOCKS = [
  { id: "experiment", title: "The experiment", body: <Experiment /> },
  { id: "analysis", title: "How the analysis works", body: <Steps /> },
  { id: "awake", title: "What staying awake changes", body: <FindingsAwake /> },
  { id: "recovery", title: "What catch-up sleep undoes", body: <FindingsRecovery /> },
  { id: "meaning", title: "What the still-off genes do", body: <FindingsMeaning /> },
  { id: "paper", title: "Checked against the published study", sub: "The same data was analysed by the original authors, so their findings are the answer key", body: <PaperCheck /> },
  { id: "comparisons", title: "Every comparison", sub: "Each dot is a gene. Hover for its numbers, click to open it on the home page lookup", body: <Comparisons /> },
  { id: "patterns", title: "Genes that move together", body: <Heatmap /> },
  { id: "thresholds", title: "Where the lines are drawn", body: <ThresholdLab /> },
  { id: "reproduce", title: "Run it yourself", body: <Reproduce /> },
  { id: "limits", title: "What this cannot tell you", body: <Limits /> },
  { id: "references", title: "References", body: <References /> },
];

export default function HowItWorks() {
  return (
    <>
      <TopBar />
      <Ready>
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 pt-12 md:px-8 lg:grid-cols-[220px_1fr]">
          <Toc items={BLOCKS.map((b) => ({ id: b.id, title: b.title }))} />
          <main className="flex min-w-0 flex-col gap-6">
            <div>
              <h1 className="text-[36px] font-semibold leading-tight text-ink">How it works</h1>
              <p className="mt-3 max-w-2xl text-base text-muted">From 42 brain samples to a sorted list of 16,624 genes, and how to check every step</p>
            </div>
            {BLOCKS.map((b) => (
              <Section key={b.id} id={b.id} title={b.title} sub={b.sub}>{b.body}</Section>
            ))}
          </main>
        </div>
        <Footer />
      </Ready>
    </>
  );
}
