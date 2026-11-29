# Unsleep: presentation guide

Present **from the website**: the page is laid out in rubric order, so presenting means scrolling top to bottom.

```powershell
npm --prefix web run dev
```

Then open http://localhost:3000. Load it once before you present so the data is cached.

---

## 1. Rubric check (official rubric)

Each item is graded Excellent (100%) / Good (80%) / Satisfactory (60%) / Needs improvement (40%).

| # | Rubric item | Marks | Site section | What earns "Excellent" | Evidence you can point at |
|---|---|---|---|---|---|
| 1 | **Background and Data** | 20 | **01** | Prior work summarized, a clear gap, research questions, a well-described dataset | 5-paper timeline (2004 → 2025), problem statement, RQ1–3, GEO accession, design table with n per group, the GSE211088 duplicate check |
| 2 | **Methods and Reproducibility** | 20 | **02** + Four-fates rules | Every method choice justified, and someone else can rerun it and get the same answer | Six justified steps; one-command pipeline; pinned package versions; input MD5; g:Profiler release recorded; **a full rerun produced a byte-identical gene table** |
| 3 | **Analysis and Interpretation** | 30 | **03–05** | Every RQ answered with a statistic; results explained biologically and connected to the literature; validated; limits stated | RQ1–3 answers with tests (Fisher, Mann–Whitney); "So what does it mean?" panel with 4 interpretations tied to Naidoo 2005, Mackiewicz 2007 and Popescu 2025; 3½ of 4 published claims reproduced |
| 4 | **Visuals and Delivery** | 20 | **06–07** + hero | Clear, honest, accessible visuals; confident and on time | Animated volcano, linked Canvas volcano + gene card, clustered heatmap, threshold lab, colour-blind-safe palette, Plain/Scientist modes |
| 5 | **Q&A** | 10 | **08** + section 5 below | Specific answers that own the limitations | Prepared answers below |

**Analysis and Interpretation is worth the most (30%), so spend about 3 minutes there.** Interpretation means explaining *why* the results look the way they do, not just reading numbers. That's what the "So what does it mean?" panel is for.

---

## 2. Memorize these (problem + 3 questions)

**Problem:**
> "Sleep loss changes thousands of genes in the brain. We don't know which of those changes catch-up sleep actually reverses, and the published answers are locked in spreadsheets nobody can explore."

**RQ1:** How much does sleep loss change the brain's genes, does it grow with time awake, and does a second lab see the same thing?
**RQ2:** Which changes does recovery sleep undo, which persist, and what predicts persistence?
**RQ3:** What do those gene groups do biologically, and do my results agree with the published paper?

**One-line answer to each:**
1. About a third of genes change, more the longer you're awake, and two labs agree on 2,691 genes (98.5% same direction).
2. Two hours of sleep fixes about a third; the bigger the change, the less likely sleep undoes it.
3. Sleep resets activity alarms and DNA packing, but cholesterol production and the stress / protein-repair system are still off. This matches the paper.

---

## 3. Run sheet: 10 minutes

### 0:00–0:45 · Hook (top of page, Plain mode, Night theme)
Reload so the animation plays.
> "Every dot is one gene in a mouse brain. Kept awake for 5 hours, over 5,000 genes drift away from normal. Then the mice sleep for 2 hours. Green ones come home, yellow ones don't. **1,866 came home, 2,187 are still out.** That's my project: what does sleep actually repair?"

### 0:45–2:30 · Background and Data · *rubric 1 (20)*
Scroll to **01**.
- **Background (20 seconds, use the timeline):** "Since 2004 we've known that sleep and wake switch on different genes. Homer1 was named the best sleep-loss marker in 2007. In 2025, Popescu and colleagues added recovery sleep. That's the data I re-analyse."
- Read the problem statement (big text) out loud.
- Point at RQ1–RQ3: "Each one gets a numbered answer later."
- Data, using the design table:
  - Source: GSE237419 on **GEO**, the public gene-expression database (course Week 3). 42 mice, two labs.
  - Point at the dots: "Each dot is a mouse. Hollow = slept normally, yellow = kept awake or recovering."
  - **The key design point:** "Every group has its own control mice sampled at the *same time of day*. Many genes follow a 24-hour clock, so without this I'd confuse 'time of day' with 'sleep loss'."
  - Say it proactively: "My proposal planned GSE211088 as a second dataset, but I found its samples are the *same mice* (correlation 0.9999), so I used the second lab inside GSE237419 for replication instead."

### 2:30–4:15 · Methods and Reproducibility · *rubric 2 (20)*
Scroll to **02**. Switch to **Scientist** mode now.
Give the *why* for each step:
1. **Filter** low-count genes (≥ 10 reads in ≥ 3 samples). Too few reads means unreliable statistics.
2. **DESeq2** (negative binomial model). Counts aren't normally distributed and there are only 3–5 mice per group. DESeq2 models count noise and borrows strength across genes. It also normalises for sequencing depth (median-of-ratios).
3. **A separate model per lab.** The two labs were sequenced separately (batch effect), so I never compare raw values across them.
4. **FDR < 0.05** (Benjamini–Hochberg). Testing 16,000 genes at p < 0.05 would give about 800 false hits by chance.
5. **Classification:** each condition is compared with its *own* control, SD vs HC and RS vs HC. Scroll to **03** to show the fates.
   - Rescued = changed by sleep loss, no longer different after recovery, *and* the change at least halved.
   - "Not sure yet" exists because *not significant ≠ back to normal*.
6. **Enrichment** with GO / KEGG / Reactome through g:Profiler. It's a hypergeometric test against all tested genes (Week 3, Gene Ontology).
7. **Orthologs:** mouse genes mapped to human genes (Week 6, homology).
8. **Reproducibility (point at the panel under the steps):** "One command reruns everything from the raw GEO file. Package versions are pinned, and the input checksum and annotation database version are recorded. I reran it from scratch and got a byte-identical result."

### 4:15–7:15 · Analysis and Interpretation · *rubric 3 (30, the biggest)*
Scroll to **04**. One answer per RQ: read the big sentence, then point at its number.
- **RQ1:** "17% at 3 h, 31.5% at 5 h, 32.5% at 6 h. It roughly doubles then plateaus, which matches the 'sleep pressure' curve measured in brain waves. And it's reproducible: 2,691 genes change in both labs, 98.5% in the same direction. The overlap is 3.9× more than chance, with a p-value around 10⁻³¹⁷."
- **RQ2:** "After 2 h of sleep, 37% of disrupted genes are rescued and 43% are still off. After 6 h it's 57% rescued, though that's the other lab, so be careful. **My own finding:** persistence rises with the size of the change, from 32% for small changes to 57% for changes over 2×. Genes that were turned *down* are also harder to fix."
- **RQ3:** "398 genes stay off after both 2 h and 6 h. They're the cell's protein-folding machinery (Hspa8, Hsph1, Calr): the system that repairs stress-damaged proteins."
- **Interpretation** (the "So what does it mean?" panel). Say these four in one breath each:
  1. *Fast genes reset fast.* Activity alarms like Arc and Fos calm down as soon as the brain rests.
  2. *Slow repairs take longer.* Protein repair and cholesterol building are slow processes. Earlier studies linked both to sleep (Naidoo 2005, Mackiewicz 2007).
  3. *Some of it may be stress, not sleep.* Stress-hormone genes like Fkbp5 stay up, so part of the "still disrupted" group may come from the stress of being kept awake. The paper says this too.
  4. *Sleep isn't just undo.* 685 genes change only during recovery sleep, mostly mitochondrial ones.
  - Add: "These are interpretations consistent with the data, not proof. Proving them would need protein measurements."
- Scroll to **05**, *checking my work*: "There's a published paper on this data, so I can check my pipeline against it. Cholesterol stays down ✓, stress response stays up ✓, chromatin is rescued ✓, recovery sleep boosts mitochondria ✓. The one I only partly reproduce is redox / DNA repair. That's probably because the paper uses a more advanced normalisation (RUVs)."

### 7:15–9:15 · Visuals and Delivery · *rubric 4 (20)*
Scroll to **06 Explore**.
1. Type **HOMER1** (the human symbol!). "You can search human names because every mouse gene is linked to its human ortholog."
2. Gene card: "Homer1 is the classic sleep-loss gene. The time-course shows it still raised after recovery, in both labs."
3. Hover dots on the volcano: "16,000 genes drawn on Canvas because SVG is too slow at this size."
4. Heatmap: "Hierarchical clustering with average linkage, the same algorithm as UPGMA from the phylogenetics week. Genes that behave alike are grouped together."
5. **07 Threshold lab**, click *"Only big changes (2×)"*: "My proposal planned a 2× cutoff. It would throw away 95% of the signal: 5,110 genes become 250. Sleep acts through thousands of small nudges." Click back to the default.
6. Optional flourish: toggle **Day** theme and **Plain** mode. "Every sentence has a version for the public and one for scientists."

### 9:15–10:00 · Close
Scroll to **08 Limitations** and name two: male mice only, and the 2 h vs 6 h comparison crosses labs.
> "So: catching up on sleep fixes about a third of the damage in two hours, mostly the quick alarm genes. The stress and protein-repair system is still running. Sleep is not a full reset. Thank you. Happy to take questions."

---

## 4. If you only get 5 minutes

| Time | Section | Keep |
|---|---|---|
| 0:00–0:30 | Hook | animation + "1,866 came home, 2,187 didn't" |
| 0:30–1:30 | 01 | one background line, problem sentence, RQ1–3, time-matched controls |
| 1:30–2:30 | 02 | DESeq2 + per-lab models + FDR + fates rule + "byte-identical rerun" |
| 2:30–4:00 | 04–05 | one number per RQ + "fast genes reset, slow repair lags" + "matches the paper" |
| 4:00–5:00 | 06 | search HOMER1, click the 2× threshold button, close |

---

## 5. Q&A: likely questions and answers

| Question | Answer |
|---|---|
| Why mice, not humans? | You can control sleep exactly and sample brain tissue. Most of these genes have human orthologs, but the human response may differ. |
| Why DESeq2 and not a t-test? | Counts are discrete and over-dispersed, and n is 3–5 per group. DESeq2's negative binomial model with shared dispersion estimates handles both. |
| How do you know it's not time of day? | Every comparison uses controls sampled at the same clock time. |
| Is "not significant" the same as recovered? | No. That's why I added "Not sure yet" and require the effect to halve. A formal equivalence test (TOST) would be the next step. |
| Why do you find fewer changed genes than the paper (31% vs ~50%)? | They used RUVs normalisation, which removes hidden unwanted variation and increases power. I used DESeq2's default. |
| Why not clusterProfiler? | R wasn't available. g:Profiler runs the same over-representation test on the same GO / KEGG databases, from Python. |
| Why is 6 h recovery better than 2 h? | Possibly more sleep, but it's also a different lab and region. The data can't separate these, and I say so on the site. |
| What was hardest? | Spotting that the proposal's second dataset duplicated the first, and fixing the classification logic so it compares each group with its own control. |
| How would I reproduce this? | `pip install -r requirements.txt && python run_pipeline.py`. It downloads GSE237419 itself. Compare against `results/run_manifest.json` and the numbers in the README. |
| Could the persistent genes just be stress? | Partly, yes. The stress-hormone genes suggest it, and the original authors say the same. A stress-only control (handled but allowed to sleep) would separate the two. |
| What's interpolated in the animation? | Only the motion between the measured time points (0, 5, 7 h). It's stated under the plot. |
| What would you do next? | Use the single-nucleus data in GSE211088 to see *which cell types* carry the persistent genes, and add an equivalence test. |

---

## 6. What changed from the proposal (say it as a strength)

1. **Classification logic fixed.** The proposal compared sleep-deprived vs recovered. Now each condition is compared with its own time-matched control.
2. **No 2× fold-change cutoff.** The paper doesn't use one, and it removes 95% of the signal.
3. **GSE211088 dropped as validation.** Its samples duplicate GSE237419's (r = 0.9999). Replication now uses the second lab.
4. **g:Profiler instead of clusterProfiler.** Same method, no R needed.
5. **References corrected.** See README.
6. **Added beyond the proposal:** dose-response with time awake, the effect-size predictor of persistence, and the 398-gene core persistent set.

---

## 7. Glossary (plain words)

| Term | Meaning |
|---|---|
| Gene expression | How "loud" a gene is: how many copies of its message the cell is making. |
| RNA-seq | Reading millions of those messages and counting which gene each came from. |
| log2 fold change | Size of change: +1 = doubled, −1 = halved, 0 = same. |
| FDR | p-value corrected for testing thousands of genes; FDR < 0.05 means about 5% of hits are expected false alarms. |
| Volcano plot | x = size of change, y = confidence. Interesting genes sit up and to the sides. |
| Batch effect | Differences caused by when/where samples were processed, not biology. |
| Enrichment | "Is this functional team over-represented in my gene list?" (hypergeometric test) |
| Ortholog | The "same" gene in two species, descended from one ancestral gene. |
| Hierarchical clustering | Repeatedly merge the two most similar items. The merge history forms the tree. |

---

## 8. Checklist on the day

- [ ] Laptop charged, dev server running, page loaded once.
- [ ] Start in **Plain + Night**; switch to **Scientist** at Methods.
- [ ] Reload right before you start so the animation plays.
- [ ] Backup: screenshots of sections 01, 04 and 06 in case the laptop fails.
- [ ] Glossary in your head: gene expression, RNA-seq, fold change, FDR, volcano plot, enrichment, ortholog, clustering.
