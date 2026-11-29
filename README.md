# Unsleep

**What does a lost night of sleep do to the brain, and does catch-up sleep undo it?**

## Problem statement

Sleep deprivation reprograms thousands of genes in the cortex, but it's still unresolved which of these changes recovery sleep reverses and which persist. The published answers exist only as supplementary tables and static figures, so nobody can look up a single gene's recovery status or test how the conclusions depend on statistical thresholds.

## Research questions

| | Question | Answer |
|---|---|---|
| **RQ1** | How extensively does acute sleep deprivation alter the cortical transcriptome? Does the effect scale with time awake, and is it reproducible across labs? | 17% of genes change at 3 h, 31.5% at 5 h and 32.5% at 6 h, the same shape as the sleep-pressure curve. 2,691 genes change in **both** labs, 98.5% in the same direction (Fisher OR 3.9, p ≈ 10⁻³¹⁷). |
| **RQ2** | Which changes return to baseline after recovery sleep, which persist, and what predicts persistence? | After 2 h of sleep, 37% of disrupted genes are rescued and 43% persist. After 6 h (second lab), 57% are rescued. Larger changes are more likely to persist (32% → 57% across fold-change bins; Mann–Whitney p = 7 × 10⁻²¹), and down-regulated genes persist more often than up-regulated ones (OR 1.45, p = 4 × 10⁻⁹). |
| **RQ3** | Which pathways characterize rescued, persistent and recovery-specific genes, and do they reproduce the published findings? | Rescued genes are enriched for chromatin remodeling. Persistent genes are enriched for cholesterol biosynthesis (down) and ER protein folding / stress-hormone response (up). Recovery-only genes are enriched for mitochondrial translation. 3½ of the paper's 4 claims are reproduced. 398 "core persistent" genes (still off at both 2 h and 6 h) are enriched for ER protein processing (KEGG, p = 5 × 10⁻⁴). |

## Data

**GSE237419** (NCBI GEO; Popescu et al. 2025): bulk RNA-seq of 42 adult male mouse cortex samples (Salmon gene counts). It contains two independently sequenced experiments:

| Lab | Region | Sleep deprived (SD) vs control | Recovery sleep (RS) vs control |
|---|---|---|---|
| A | prefrontal cortex | SD5 (n=5) vs HC5 (n=5) | RS2 (n=5) vs HC7 (n=5) |
| B | cortex (GSE140345) | SD3 (3) vs HC3 (3), SD6 (3) vs HC6 (5) | RS6 (3) vs HC12 (5) |

Every control (HC = home cage) is sampled at the same clock time as its treated group, which removes circadian effects.

## The gene table

The app sorts 16,624 genes into "fates":

| Fate | Meaning | Genes (2 h recovery, prefrontal cortex) |
|---|---|---|
| **Rescued** | changed by sleep loss, back to normal after recovery sleep | 1,866 |
| **Not sure yet** | not significant after recovery, but still more than half-way off | 1,018 |
| **Still disrupted** | still changed after recovery sleep, same direction | 2,187 |
| **Changed by sleep itself** | untouched by sleep loss, changed by recovery sleep | 685 |
| **Unaffected** | no significant change in either comparison | 9,882 |

The pathway results reproduce the published study (Popescu et al., *Physiol Genomics* 2025):

- Genes that **stay disrupted** are enriched for **cholesterol biosynthesis** (down) and **ER protein folding / stress-hormone response** (up).
- **Rescued** genes include **chromatin remodeling**.
- **Recovery sleep alone** switches on **mitochondrial translation**.

## What's in the app

- **The night**: an animated volcano plot. All 16k genes start at rest, spread out over 5 h of sleep deprivation, and the rescued ones fall back during 2 h of recovery sleep. Fate colours only appear once recovery starts.
- **Plain / Scientist toggle**: every sentence has two versions, one for anyone and one for bioinformaticians.
- **Explorer**: search any mouse *or human* gene symbol (via orthologs). It's linked to a Canvas volcano plot (16k points) and a gene card with a time course, per-sample expression and the human ortholog.
- **Clustered heatmap**: log2 fold changes, with UPGMA clustering and a dendrogram computed in the browser.
- **Threshold lab**: change the FDR and fold-change cutoffs and all 16k genes are re-classified live.
- **Pathways vs paper**: our enrichment results next to the published findings.
- **Night / Day themes** built from one set of colour tokens, using colour-blind-safe viridis-based fate colours.

## Stack

| Layer | Tools |
|---|---|
| Analysis | Python 3.13, PyDESeq2 0.7, pandas, g:Profiler API (GO / KEGG / Reactome, orthologs) |
| Web | Next.js 16 (App Router, statically prerendered), React 19, TypeScript, Tailwind CSS 4, d3-scale, Canvas 2D |
| Data contract | Static JSON: `genes.json` (≈ 0.9 MB gzipped, column-oriented) plus 64 per-gene shards loaded on demand. There is no backend. |

## Run it

```bash
# 1. analysis (downloads the raw counts from GEO the first time)
cd pipeline
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # macOS/Linux: .venv/bin/...
.venv/Scripts/python run_pipeline.py

# 2. web app
cd ../web
npm install
npm run dev        # http://localhost:3000
npm run build      # static production build (deploy to Vercel as-is)
```

Outputs:
- `pipeline/results/classified_genes.csv`: every gene with fold changes, FDRs, its fate and replication flag.
- `web/public/data/*.json`: what the app reads.

## Method in one paragraph

GSE237419 merges two separately sequenced experiments:
- **Prefrontal cortex** (Peixoto lab): HC5, SD5, HC7, RS2.
- **Cortex** (independent lab, GSE140345): HC3, SD3, HC6, SD6, HC12, RS6.

Each batch gets its own DESeq2 model (`~group`) on Salmon counts, after filtering to genes with ≥ 10 reads in ≥ 3 samples. Every treated group is compared with **home-cage controls killed at the same time of day**, which removes circadian effects.

A gene's fate comes from two contrasts:
- sleep loss vs control (SD vs HC)
- recovery vs control (RS vs HC)

Both use FDR < 0.05. A gene only counts as *rescued* if the recovery contrast is non-significant **and** the effect has at least halved, because "not significant" isn't proof of "back to normal". Enrichment is over-representation analysis (g:GOSt, BH-FDR) against a background of the genes that were actually tested.

## Limitations

- Male mice only. A human ortholog means the gene is shared, not that it responds the same way.
- 2 h vs 6 h recovery comes from different labs and brain regions, so recovery duration is confounded with lab and region.
- We use DESeq2's standard normalization; the paper used RUVs. We find 5,110 DEGs at SD5 (≈ 31%), while the paper reports about half the transcriptome.
- GSE211088's bulk samples are the same animals as GSE237419's HC5/SD5 (r = 0.9999), so it isn't independent validation. Cross-lab replication uses SD5 (PFC) × SD6 (cortex) instead: 2,691 genes.

## Data & references

1. Popescu A, Ottaway C, Ford K, Patterson TW, Ingiosi A, Medina E, Hicks SC, Singletary K, Peixoto L. Transcriptional dynamics of sleep deprivation and subsequent recovery sleep in the male mouse cortex. *Physiol Genomics* 2025;57(7):431–445. doi:10.1152/physiolgenomics.00128.2024. GEO: GSE237419.
2. Ford K, Zuin E, Righelli D, et al. A global transcriptional atlas of the effect of acute sleep deprivation in the mouse frontal cortex. *iScience* 2024;27(9):110752. doi:10.1016/j.isci.2024.110752. GEO: GSE211088.
3. Jha PK, Valekunja UK, Ray S, Nollet M, Reddy AB. Single-cell transcriptomics and cell-specific proteomics reveals molecular signatures of sleep. *Commun Biol* 2022;5:846. doi:10.1038/s42003-022-03800-3.
4. Love MI, Huber W, Anders S. Moderated estimation of fold change and dispersion for RNA-seq data with DESeq2. *Genome Biol* 2014;15:550.
5. Muzellec B, Teleńczuk M, Cabeli V, Andreux M. PyDESeq2: a Python package for bulk RNA-seq differential expression analysis. *Bioinformatics* 2023;39(9):btad547.
6. Kolberg L, Raudvere U, Kuzmin I, et al. g:Profiler—interoperable web service for functional enrichment analysis and gene identifier mapping (2023 update). *Nucleic Acids Res* 2023;51(W1):W207–W212.

Built by Eshaal Rehmatullah.
