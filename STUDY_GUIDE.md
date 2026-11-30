# Understanding Unsleep: a study guide

This guide explains the whole project from zero: the biology, the experiment, what the code does, what was found, and how to defend it. Read it once top to bottom, then use the sections as reference.

---

## 1. The project in three sizes

**For a friend (10 seconds)**
> When you stay up late, thousands of genes in your brain change how active they are. I checked which ones go back to normal after you catch up on sleep, and which ones don't.

**For a teacher (30 seconds)**
> I re-analysed a public mouse dataset in which mice were kept awake for a few hours and then allowed to sleep. For each of about 16,600 genes I tested whether it changed after sleep loss, and whether it was back to normal after recovery sleep. About a third of disrupted genes recover within 2 hours. The ones that don't are mostly protein-repair, stress and cholesterol genes, which matches the published study. I built a website that shows every gene on one screen and lets anyone look up any of them.

**For a scientist (one sentence)**
> Differential expression (PyDESeq2) of GSE237419 against circadian-matched controls, a rule-based classification of each gene's recovery status, and over-representation analysis, delivered as a static interactive explorer.

---

## 2. The biology you need: five ideas

### Idea 1: a gene is a recipe
DNA is a cookbook in every cell. A **gene** is one recipe in it, usually for a protein (a small machine that does a job: building, repairing, signalling).

### Idea 2: gene expression is a dimmer switch
Every cell has the same cookbook, but it only cooks some recipes, and some more than others. How much a gene is being "read" right now is its **expression**. Think of each gene as a **dimmer switch**: sleep loss turns some switches up and others down.

### Idea 3: RNA-seq counts the switches
To read a recipe, the cell makes a temporary copy called **mRNA**. **RNA-seq** grinds up tissue, reads millions of these copies, and counts how many came from each gene. Many copies means a bright switch. The result is a **count table**: genes as rows, samples as columns.

### Idea 4: why mice tell us about people
Mice and humans share most genes because we come from a common ancestor. The "same" gene in two species is called an **ortholog**. At least 88% of the genes in this study were matched to a human version (14,694 of 16,624; the matching tool misses some). Sharing a gene doesn't guarantee it responds the same way, which is why this is a limitation, not a conclusion.

### Idea 5: two things control sleepiness
- **Sleep pressure** builds the longer you're awake and drains while you sleep. *Homer1* is a known molecular marker of it.
- The **body clock** (circadian rhythm) makes many genes rise and fall over 24 hours regardless of sleep.

That second point is why the experiment's design matters (section 3).

---

## 3. The experiment (done by the original scientists, not by you)

The data is **GSE237419**, free on NCBI GEO, from Popescu et al., *Physiological Genomics* 2025. It has 42 brain samples from adult male mice, from two experiments:

| Lab | Brain area | Kept awake | Then slept | Controls |
|---|---|---|---|---|
| A | Front of the brain (prefrontal cortex) | 5 h (5 samples) | 5 h awake + 2 h sleep (5) | 5 at each time point |
| B | Wider cortex | 3 h (3) and 6 h (3) | 6 h awake + 6 h sleep (3) | 3–5 at each time point |

**The most important design choice:** every group has **control mice that slept normally and were sampled at the same clock time**. Without that, you couldn't tell whether a gene changed because of sleep loss or just because of the time of day (idea 5).

**What you did with it:** you didn't run any lab work. Your project re-analyses their raw data from scratch, checks it against their paper, adds new findings, and makes it explorable.

---

## 4. What the code does, step by step

| Step | What happens | Why | If someone asks |
|---|---|---|---|
| 1. Download | The pipeline fetches the raw count table from GEO | Anyone can start from the same file | "It's public, accession GSE237419" |
| 2. Filter | Genes with fewer than 10 reads in at least 3 samples are dropped | Very rare messages give unreliable statistics | About 19,000 genes per lab survive; 16,624 named genes end up in the final table |
| 3. Normalise + test (DESeq2) | Adjusts for some samples being sequenced more deeply, then asks of every gene: is the difference between groups bigger than normal mouse-to-mouse variation? | Counts aren't bell-shaped and groups are tiny (3–5); DESeq2 is built for exactly this | Negative binomial model, Wald test |
| 4. Correct for many tests (FDR) | Keeps only changes with a false discovery rate below 5% | Testing 16,000 genes at p < 0.05 would give about 800 false hits by chance | Benjamini–Hochberg |
| 5. Sort into fates | Each gene gets a label (below) | Turns two comparisons into one answer per gene | Same rules in Python and in the website |
| 6. Pathway check | Asks which known "teams" of genes are over-represented in each group (Gene Ontology, KEGG, Reactome) | Tells you what the genes *do*, and lets you compare with the paper | g:Profiler, hypergeometric test, background = all tested genes |
| 7. Export | Saves results as small JSON files for the site | No server needed; the site is fast | The site downloads about 0.6 MB, plus one small file per gene record |

**One model per lab:** the two labs were sequenced separately, so comparing their raw numbers would mix up lab differences with biology (a **batch effect**). Each lab gets its own model, and they're only compared at the level of conclusions.

### The fates (the core idea of the project)
Each gene is compared twice, each time with its own time-matched controls:
1. **Sleep loss vs control:** did it change?
2. **Recovery vs control:** is it still different?

| Fate | Rule in plain words | Count (2 h sleep) |
|---|---|---|
| Rescued | Changed by sleep loss, no longer different after sleep, and the change at least halved | 1,866 |
| Not sure yet | No longer clearly different, but less than halfway back | 1,018 |
| Still disrupted | Still different after sleep, in the same direction | 2,187 |
| Overshoot | Different after sleep, in the opposite direction | 5 |
| New after sleep | Not changed by sleep loss, changed after sleep | 685 |
| Unaffected | No change in either comparison | 9,882 |

**Why "not sure yet" exists:** "not statistically significant" doesn't prove "back to normal". It can just mean too little data to tell. Requiring the change to halve is the cautious choice. This is a good point to raise yourself, because it shows statistical maturity.

---

## 5. How to read each picture

**The viewer (the home page).** Everything is on one screen:
- **Five figures across the top:** genes measured (16,624), changed after 5 h awake (5,110), back to baseline after 2 h of sleep (36.8%), still changed after 2 h (2,187), changed only by sleep (685).
- **The gene field:** every gene is one point. Height is its fold change; it turns coral while the change is significant (FDR < 0.05). The **Volcano plot** switch moves the same points into the standard chart.
- **The timeline:** drag or press play to go from 0 to 5 h awake, then 2 h of recovery sleep. The readout shows how many genes are significantly changed at that moment.
- **The side panel:** click a fate (rescued, not sure yet, still disrupted, overshoot, changed only by sleep) or one of the five enriched pathways to highlight its genes in its own colour.
- **Search:** type a mouse or human gene name to pin it and open its record below.

**The volcano plot**
- Each dot is a gene.
- **Left–right:** turned down or up. The x axis is the log2 fold change: +1 means doubled, −1 means halved.
- **Up:** how confident we are it's a reliable change (−log10 FDR).
- Below the dashed line could be chance; above it is a reliable change.
- At rest, every gene sits on the bottom line ("normal").

**The gene timeline:** one gene's change at each time point against the "normal" line. The solid line is lab A, the dashed line is lab B. Filled dots are reliable changes; hollow dots could be chance.

**Each dot is one mouse:** the actual activity of the gene in each animal. Hollow dots are mice that slept, coral dots were kept awake, blue dots were kept awake then allowed to sleep. If the coral dots sit clearly above the hollow ones, the gene was turned up by sleep loss.

**The heatmap** (How it works page): rows are genes, columns are moments, coral is up and blue is down. The tree on the left groups genes that behave alike (hierarchical clustering, the same family of methods as building phylogenetic trees).

---

## 6. What you found

### RQ1: how much changes, and does a second lab agree?
- 17% of genes change after 3 h awake, 31.5% after 5 h, 32.5% after 6 h. It almost doubles, then levels off, the same shape as sleep pressure.
- 2,733 genes changed in **both** labs (5 h in lab A, 6 h in lab B). 2,691 of them, 98.5%, moved the same direction. The odds ratio for the overlap is 3.91 (Fisher's exact test, p = 3.9 × 10⁻³¹⁷).
- **Meaning:** the effect holds up across two separate experiments, not a fluke of one lab.

### RQ2: what does catch-up sleep undo?
- After 2 h of sleep (5,076 disrupted genes): 36.8% rescued, 20.1% not sure, 43.1% still off, 0.1% overshoot.
- After 6 h of sleep (lab B, 5,168 genes): 57.1% rescued, 16.7% not sure, 23.7% still off, 2.5% overshoot. This is a different lab, so be careful comparing.
- **Your own finding:** the bigger a gene's change, the less likely it recovers (32.1% still off for changes under 1.2×, 57.4% for changes over 2×; Mann–Whitney p = 6.8 × 10⁻²¹). Genes turned *down* are also harder to fix (47.4% vs 39.5% still off, odds ratio 1.45).
- **Careful:** bigger changes also have more statistical power to stay significant, so part of this pattern could be statistical rather than biological.

### RQ3: what do the unfixed genes do?
| Group | What they do | Example genes |
|---|---|---|
| Rescued | Activity alarms, DNA packing (chromatin) | *Arc*, *Fos*, *Nr4a1* |
| Still off, up | Protein folding/repair, stress hormones | *Hspa5*, *Calr*, *Fkbp5* |
| Still off, down | Making cholesterol | *Sqle*, *Hmgcr* |
| New after sleep | Building parts of mitochondria (energy) | mitochondrial ribosome genes |

- 398 genes are still off after both 2 h and 6 h. Their clearest group processes proteins in the endoplasmic reticulum, the cell's protein factory.
- **Check against the paper:** cholesterol stays down ✓, stress response stays up ✓, mitochondria change during recovery ✓, chromatin recovers ✓ (but not their redox and DNA-repair groups). That's 3½ of 4.

### What it means
1. Fast "the brain is busy" alarms reset within hours of sleep.
2. Slower repair jobs, like fixing proteins and making membranes, need longer.
3. Part of the still-off signal may be the stress of being kept awake, not missing sleep. The authors say this too.
4. Sleep isn't just "undo": 685 genes only change during sleep.

**For an ordinary person:** in mice, a short catch-up sleep fixes the fast signals but not everything. This is not medical advice and not about humans directly, but it fits the common-sense idea that one nap doesn't fully repay a lost night.

---

## 7. Your proposal vs what was built, and how to justify each change

| Proposal said | What was done | Why (say this) |
|---|---|---|
| Rescued = significant in "control vs SD" but not in "SD vs recovery" | Each condition compared with its **own** time-matched control | A rescued gene *should* differ between SD and recovery, so the original rule had it backwards. The new rule also removes time-of-day effects |
| Cutoff of FDR < 0.05 **and** \|log2FC\| ≥ 1 | FDR < 0.05 only | The paper uses no size cutoff, and the typical change is about 1.2×, so a 2× cutoff drops 5,110 genes to 250 |
| GSE211088 as independent validation | Checked and set aside; lab B used instead | Its samples are the same animals as GSE237419's 5 h groups (correlation 0.9999) |
| clusterProfiler in R | g:Profiler from Python | The same over-representation test on the same GO, KEGG and Reactome databases, without needing R |
| Three gene groups | Six fates, including "not sure yet" | Not significant isn't proof of normal |
| Volcano + heatmap + search | All three, plus a one-screen viewer with a timeline, a per-mouse view and threshold sliders | Makes the results readable without statistics training |

All of these improve on the proposal; none of them abandon it. The research question, data, methods family and deliverables are the same.

### Why the project matters (your justification)
1. **Open question:** recovery sleep was first studied this way only in 2025.
2. **Accessibility:** the answers were locked in spreadsheets; now anyone can look up any gene.
3. **New findings beyond the paper:** effect size predicts recovery, down-regulated genes recover less, and a 398-gene core persistent set.
4. **Reproducible:** one command reruns everything and gives a byte-identical result.

---

## 8. Limits (say these before anyone asks)
- Mice only, males only.
- The 2 h and 6 h data come from different labs and brain areas.
- RNA levels aren't proteins or behaviour.
- A simpler normalisation than the paper's (RUVs), so you find about a third of genes changed where they report about half.

---

## 9. The website and the deck

**Showing the site live**
1. In the `web` folder run `npm run dev`, then open http://localhost:3000 and let it load once.
2. Point at the five figures, then press play on the timeline and let it run to 7 h.
3. Click **Still disrupted**, then switch to **Volcano plot**: the coral genes sit above the dashed line.
4. Click **ER protein folding** to show a pathway, then search **Homer1** and scroll to its record.

**Editing the slides:** open `deck/index.html` in Chrome or Edge and press **E**. Click any text to change it, double-click a picture to replace it, then press **Save** (or Ctrl+S) and choose `deck/index.html`. **PDF** opens the print dialog: choose Save as PDF, margins None, background graphics on.

---

## 10. Glossary

| Word | Plain meaning |
|---|---|
| Gene | One recipe in the DNA cookbook |
| Expression | How much a gene is being used right now (the dimmer) |
| mRNA | Temporary copy of a recipe, which RNA-seq counts |
| RNA-seq | Counting millions of mRNA copies to see which genes are active |
| Fold change | How many times more or less; 2× up = log2FC of 1 |
| p-value | How surprising a difference would be if nothing were going on |
| FDR | p-value corrected for testing thousands of genes |
| DESeq2 | The standard tool for testing count data |
| Batch effect | Differences from *when or where* samples were processed, not biology |
| Circadian | The roughly 24 h body clock |
| Ortholog | The same gene in two species |
| Enrichment | A gene list holding more of a known team than chance |
| GO / KEGG / Reactome | Catalogues of what genes do |
| Volcano plot | Size of change (x) against confidence (y) |

---

## 11. Test yourself
1. Why can't you compare a mouse kept awake until noon with one that slept and was sampled at 7 am?
2. Why does the project use FDR instead of plain p-values?
3. What's the difference between "rescued" and "not sure yet"?
4. Why was GSE211088 not used as validation?
5. Name one result that matches the paper and one that is new.
6. Why could "bigger changes recover less" be partly a statistical effect?

**Answers:**
1. Many genes change with time of day, so the comparison would mix the clock with sleep loss.
2. With 16,000 tests, plain p < 0.05 gives about 800 false hits.
3. Both are no longer significant, but rescued genes also moved at least halfway back.
4. It contains the same animals.
5. Matches: cholesterol genes stay down. New: bigger changes are less likely to recover.
6. A large change is far from zero, so even after it shrinks it can still pass the significance cutoff and be counted as still disrupted.
