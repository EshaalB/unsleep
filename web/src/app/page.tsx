import { Findings } from "@/components/Findings";
import { GeneCard } from "@/components/GeneCard";
import { GeneSearch } from "@/components/GeneSearch";
import { Header } from "@/components/Header";
import { Heatmap } from "@/components/Heatmap";
import { Intro, SectionHead } from "@/components/Intro";
import { NightScrubber } from "@/components/NightScrubber";
import { Question } from "@/components/Question";
import { Fates, Limitations, Method, Pathways, ThresholdLab } from "@/components/Sections";
import { Volcano } from "@/components/Volcano";
import { StoreProvider } from "@/lib/store";

/*
  Page order follows the presentation rubric:
  problem + data + research questions → methods → analysis of results → visualisations → limitations (Q&A)
*/
export default function Home() {
  return (
    <StoreProvider>
      <Header />
      <main id="top" className="mx-auto flex max-w-7xl flex-col gap-28 px-4 pb-24 md:px-8">
        <section id="night" className="grid scroll-mt-16 gap-10 pt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:pt-16">
          <Intro />
          <NightScrubber />
        </section>

        <section id="question" className="scroll-mt-20">
          <SectionHead
            kicker="01 · Background & data"
            plain={{ title: "What we wanted to find out", body: "What science already knows, the gap, three questions, and the public data used to answer them." }}
            sci={{ title: "Background, problem & research questions", body: "Prior work, the open question, RQ1–RQ3 (each answered with a statistic in section 04), and the dataset." }}
          />
          <Question />
        </section>

        <section id="method" className="scroll-mt-20">
          <SectionHead
            kicker="02 · Methods & reproducibility"
            plain={{ title: "How it was made", body: "Raw public data in, a fast website out, with no server doing maths while you browse." }}
            sci={{ title: "Pipeline", body: "Reproducible from raw GEO counts with one script: pipeline/run_pipeline.py." }}
          />
          <Method />
        </section>

        <section id="fates" className="scroll-mt-20">
          <SectionHead
            kicker="03 · Analysis · the four fates"
            plain={{ title: "Every gene ends the night in one of four places", body: "Each gene is compared with sleeping mice from the same time of day: once after sleep loss, and again after catch-up sleep. Click a gene to follow it." }}
            sci={{ title: "Classification at 2 h recovery sleep (PFC)", body: "SD5 vs HC5 and RS2 vs HC7, FDR < α. Counts update with the threshold lab." }}
          />
          <Fates />
        </section>

        <section id="findings" className="scroll-mt-20">
          <SectionHead
            kicker="04 · Analysis & interpretation"
            plain={{ title: "What we found", body: "One answer per question, each with the number that backs it up." }}
            sci={{ title: "Answers to RQ1–RQ3", body: "All statistics are computed in the pipeline (compute_findings) and exported to summary.json." }}
          />
          <Findings />
        </section>

        <section id="pathways" className="scroll-mt-20">
          <SectionHead
            kicker="05 · Analysis · validation against the paper"
            plain={{ title: "What the gene groups actually do", body: "Genes work in teams. Asking which teams are over-represented in each group tells us what sleep is repairing, and lets us check our work against the published study." }}
            sci={{ title: "Enrichment vs. published results", body: "g:Profiler ORA per fate × direction; background = tested genes. Our main correctness check is agreement with Popescu et al., Physiol Genomics 2025." }}
          />
          <Pathways />
        </section>

        <section id="explorer" className="scroll-mt-20">
          <SectionHead
            kicker="06 · Visuals · explore any gene"
            plain={{ title: "Look up any gene", body: "Search by mouse or human gene name. The plot shows every gene at once; the card shows one gene's whole night." }}
            sci={{ title: "Gene-level explorer", body: "Volcano (Canvas, 16k points) and gene card are linked; click any point. Mouse or human (ortholog) symbols accepted." }}
          />
          <div className="mb-8 max-w-xl">
            <GeneSearch />
          </div>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="min-h-[480px] min-w-0"><Volcano /></div>
            <GeneCard />
          </div>
          <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <SectionHead
              compact
              kicker="Patterns"
              plain={{ title: "Genes that move together", body: "Group genes by how they behave across the night, and families appear: some peak early, some hang on into recovery." }}
              sci={{ title: "Clustered fold-change heatmap", body: "Rows clustered with average linkage. Columns are within-batch contrasts, so there is no cross-batch comparison of raw expression." }}
            />
            <Heatmap />
          </div>
        </section>

        <section id="thresholds" className="scroll-mt-20">
          <SectionHead
            kicker="07 · Visuals · thresholds"
            plain={{ title: "How sure is sure?", body: "Every result depends on where you draw the line. Move it and watch the gene groups change." }}
            sci={{ title: "Sensitivity to α and fold-change cutoffs", body: "Classification is recomputed client-side; the volcano, heatmap and counts all follow." }}
          />
          <ThresholdLab />
        </section>

        <section id="limits" className="scroll-mt-20">
          <SectionHead
            kicker="08 · Limitations"
            plain={{ title: "What this can't tell you", body: "Every study has edges. These are ours, stated up front." }}
            sci={{ title: "Limitations", body: "Design constraints of the source data and of this re-analysis." }}
          />
          <Limitations />
        </section>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-ink-3 md:grid-cols-2 md:px-8">
          <div>
            <p className="font-display text-xl italic text-ink">unsleep</p>
            <p className="mt-2">Built by Eshaal Rehmatullah as a bioinformatics project.</p>
          </div>
          <div className="space-y-1">
            <p>Data: <a className="underline decoration-line-2 underline-offset-4 hover:text-ink" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE237419">GSE237419</a> · Popescu et al., <i>Physiol Genomics</i> 2025.</p>
            <p>Context: <a className="underline decoration-line-2 underline-offset-4 hover:text-ink" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE211088">GSE211088</a> · Ford et al., <i>iScience</i> 2024.</p>
            <p>Tools: PyDESeq2, g:Profiler, Next.js, D3, Canvas.</p>
          </div>
        </div>
      </footer>
    </StoreProvider>
  );
}
