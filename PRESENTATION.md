# Unsleep: presentation guide

What to say on each of the 27 slides in [`deck/index.html`](deck/index.html), in under 10 minutes plus questions. Every slide has one job, named in its title, so you can explain it in a sentence. The words under **Say** are a guide, not a script to read out: learn the point of each slide and say it your own way. The same notes are inside the deck (press **N**).

## Running the deck

| Action | How |
|---|---|
| Open | Double-click `deck/index.html` (Chrome or Edge) |
| Next / back | Arrow keys, Space, or click the right / left side |
| Full screen | **F** |
| Speaker notes | **N** |
| Bright room | **T** switches to the day theme |
| Edit | **E**, click any text, then **Save** (Ctrl+S) over `deck/index.html` |
| Save as PDF | **PDF** button, or Ctrl+P → Save as PDF → Margins None → Background graphics on |

## Rubric to slides

| Rubric item | Marks | Slides | Time |
|---|---|---|---|
| Introduction (sets up the rest) | – | 1–2 | 0:00–0:35 |
| Background and Data | 20 | 3–9 | 0:35–2:55 |
| Methods and Reproducibility | 20 | 10–14 | 2:55–4:45 |
| Analysis and Interpretation | 30 | 15–22 | 4:45–8:25 |
| Visuals and Delivery | 20 | 23–25 | 8:25–9:30 |
| Q&A | 10 | 26–27 | 9:30 onward |

Analysis is worth the most, so it gets the most time. If you are running late, shorten slides 11 and 25, never 18–21. If the audience already knows RNA-seq, keep slides 4 and 5 to about 10 seconds each.

## The answer in one line

Two hours of recovery sleep reverses about a third of the gene changes from sleep loss; protein-folding, stress and cholesterol genes stay changed.

---

## Slide by slide

### Introduction

**1. Title** · 0:00 · 20 s
- **Say:** "I'm Eshaal, 23L-0648. My project asks a simple question: when a mouse loses sleep and then catches up, which gene changes in its brain go back to normal and which don't? I re-analysed a public RNA-seq dataset to answer it, and built a site to explore every gene."

**2. Course topics this project uses** · 0:20 · 15 s
- **Say:** "This project chains together four topics from the course: the GEO and pathway databases, homology to match mouse genes to human ones, UPGMA clustering from the phylogeny week to group genes that behave alike, and transcriptomics for the main analysis."

### Background and Data

**3. Divider** · 0:35 · 5 s
- **Say:** "First, what was already known and the data I used."

**4. How gene activity is measured** · 0:40 · 20 s
- **Say:** "A quick reminder of the basics. Every cell has the same DNA, but it only uses some genes at a time. A gene in use is copied into mRNA. RNA-seq reads all those copies and counts them per gene, giving a table of genes by samples. More copies means the gene is used more."

**5. Two numbers describe each gene** · 1:00 · 20 s
- **Say:** "For every gene the analysis gives two numbers. The log2 fold change says how much it moved: plus one is doubled, minus one is halved. The FDR says how sure we are; below 0.05 I call it changed. A volcano plot puts these on two axes, and you'll see one later."

**6. What earlier studies found** · 1:20 · 30 s
- **Say:** "We've known for twenty years that sleep loss changes gene activity in the cortex. Cirelli showed that sleep and waking switch on different genes. Naidoo showed sleep loss stresses the protein-folding system. Maret showed Homer1a tracks sleep need. Ford in 2024 found the changes are mostly in excitatory neurons. But only Popescu in 2025 measured what happens after the animal sleeps again."
- **Point at:** the Popescu 2025 row.

**7. The gap and three questions** · 1:50 · 20 s
- **Say:** "So recovery has one published analysis, and its results are only in supplementary tables, where you can't look up a single gene. My three questions: how much changes, and does a second lab agree? What share does sleep reverse, and what predicts it? And what do the genes that stay changed actually do?"

**8. The data: 42 samples, two experiments** · 2:10 · 30 s
- **Say:** "The data is GSE237419 from GEO: 42 samples from two separate experiments. Experiment A kept mice awake 5 hours, then let them sleep 2. Experiment B used 3 and 6 hours awake, then 6 hours of sleep. Each bar is one group: coral is time awake, grey is sleep, and the ring is when the brain was sampled. "5 vs 5" means 5 treated mice against 5 controls. The key design point: every group has controls sampled at the same clock time, because many brain genes rise and fall over the day."
- **Point at:** the rings at the end of each bar, then the "5 vs 5" column.
- **If asked why it matters:** without matched controls, a time-of-day change would look like a sleep effect.

**9. GSE211088 dropped** · 2:40 · 15 s
- **Say:** "My proposal named GSE211088 as a second dataset. Before using it I correlated it with this one: 0.9999. They are the same animals, so it can't confirm anything. Instead, experiment B serves as the independent check."

### Methods and Reproducibility

**10. Divider** · 2:55 · 5 s
- **Say:** "Next, how the analysis works and how anyone can rerun it."

**11. From raw counts to gene fates** · 3:00 · 30 s
- **Say:** "Left to right: download the counts, drop genes with fewer than 10 reads in at least 3 samples, then PyDESeq2, one model per experiment, with five Wald contrasts, each against its own time-matched control. A gene counts as changed at FDR below 0.05. Then I classify each gene, run pathway enrichment in g:Profiler, and export small files for the site."

**12. Each setting has a reason** · 3:30 · 25 s
- **Say:** "Every setting has a reason. DESeq2's negative binomial model handles overdispersed counts with three to five mice per group. One model per experiment because they're different tissue and sequencing runs. Benjamini–Hochberg because 16,000 tests at p < 0.05 would give about 800 false hits. And no fold-change cutoff: my proposal had a 2× cutoff, but that keeps only 250 of 5,110 changed genes."

**13. Each gene gets one of five fates** · 3:55 · 30 s
- **Say:** "Each gene is compared twice: after sleep loss, and after recovery. Rescued means it changed, then is no longer significant and its change at least halved. Unclear means no longer significant but not halved, because 'not significant' doesn't prove 'back to normal'. Persistent is still changed in the same direction. Recovery-only genes are untouched by sleep loss but change during sleep."
- **Point at:** the Unclear row, 1,018 genes.

**14. Anyone can rerun it** · 4:25 · 20 s
- **Say:** "One command downloads the raw file and reruns everything. The manifest records the input checksum, every threshold, the package versions and the g:Profiler release. A clean rerun gave a byte-identical gene table, and the website uses the same fate rule as the Python code, with matching counts."

### Analysis and Interpretation

**15. Divider** · 4:45 · 10 s
- **Say:** "Now the results, one research question at a time."

**16. RQ1. A third of genes change, more with longer waking** · 4:55 · 30 s
- **Say:** "Changed genes go from 2,593 at 3 hours to 5,110 at 5 hours and 5,219 at 6 hours, so 17% to about a third of everything tested. It doubles, then levels off, the same shape as sleep pressure in EEG. Most changes are small: only about 5% are 2-fold or more."
- **Point at:** the coral FDR column.

**17. RQ1. A second experiment agrees** · 5:25 · 30 s
- **Say:** "Are those changes reproducible? Experiment A at 5 hours and experiment B at 6 hours were run separately, in different tissue. 2,733 genes changed in both, the odds ratio is 3.91, and of those shared genes 2,691, 98.5%, move the same way. If this were noise, direction would be a coin flip."

**18. RQ2. Recovery sleep reverses a third in 2 h** · 5:55 · 30 s
- **Say:** "Of the 5,076 genes disrupted at 5 hours, 36.8% are rescued after 2 hours of sleep and 43.1% are still changed. After 6 hours of sleep in experiment B, 57.1% are rescued. I'm careful here: the two bars are different labs and brain regions, so part of that gap may be the lab, not just the extra sleep."

**19. RQ2. Bigger changes are less likely to reverse** · 6:25 · 30 s
- **Say:** "This goes beyond the paper. Grouping genes by how much they moved: 32% of small changes persist, but 57% of changes over 2-fold do. Mann–Whitney p is 6.8 × 10⁻²¹. Genes turned down also persist more than genes turned up, 47% versus 40%. One caveat: big changes have more power to stay significant, so part of this could be statistical."

**20. RQ3. What the persistent genes do** · 6:55 · 30 s
- **Say:** "What do these groups do? Persistent down genes are cholesterol synthesis. Persistent up genes are protein processing in the endoplasmic reticulum, and that same term tops the 398 genes still changed after both 2 and 6 hours. Rescued genes include chromatin remodeling. Genes that change only during sleep build mitochondrial ribosomes."
- **Point at:** the two ER rows.

**21. Most results match the published study** · 7:25 · 30 s
- **Say:** "The same data has a published answer, so I checked against it. Cholesterol staying down, stress genes staying up and mitochondrial genes during recovery all reproduce. For rescued genes I find chromatin but not their redox and DNA-repair terms, and I find about a third of genes changed where they find about half. They used RUVs normalisation, which removes noise and adds power. I used plain DESeq2."

**22. Interpretation and limits** · 7:55 · 30 s
- **Say:** "My reading: fast activity genes like Arc reset within 2 hours. Slower jobs like ER protein folding and cholesterol take longer. Some persistence, such as Fkbp5, may come from the stress of being kept awake, which this design can't separate. And 685 genes respond to sleep itself. Each reading has a caveat on the right, plus: male mice only, and RNA isn't protein or behaviour."

### Visuals and Delivery

**23. Divider** · 8:25 · 5 s
- **Say:** "Now the site that makes all of this explorable." Switch to the live site here if you can.

**24. The viewer** · 8:30 · 30 s
- **Say:** "The site opens straight onto the data. The header states the main result in one sentence. Below it, every one of 16,624 genes is a point; coral means significantly changed. This switch moves the same points into a volcano plot. Underneath, a timeline runs from 0 to 5 hours awake, then 2 hours of sleep, and the count updates as it plays. On the right I've highlighted the still-disrupted genes. And for anyone without a biology background, this button explains the findings in plain words."
- **Live:** press play, click Still disrupted, switch to Volcano plot.

**25. Pathways and single genes** · 9:00 · 30 s
- **Say:** "Clicking a pathway lights up the exact genes g:Profiler reported, here the 34 ER protein-folding genes. Searching a gene, by mouse or human name, opens its record: its fate at 2 and 6 hours, its fold change over time in both labs, and the value in every mouse."
- **Live:** click ER protein folding, then search Homer1 and scroll down.

### Q&A

**26. References** · 9:30 · 10 s
- **Say:** "These are the sources; the full list is in the README." Move on quickly.

**27. Any questions?** · 9:40
- **Say:** "To sum up: 2 hours of recovery sleep reverses about a third of the changes, and protein-folding, stress and cholesterol genes stay changed. Thank you, I'm happy to take questions."

---

## Likely questions

| Question | Answer |
|---|---|
| Why mice? | Sleep can be controlled exactly and brain tissue sampled. 14,694 of the 16,624 genes have a human ortholog, but the response may differ |
| Why DESeq2 and not a t-test? | Counts are overdispersed and groups have 3–5 samples. DESeq2 models count noise and shares information across genes |
| How do you know it isn't time of day? | Every comparison uses controls sampled at the same clock time |
| Is "not significant" the same as recovered? | No. That is why the unclear group exists and rescued genes must halve their change. A formal equivalence test would be the next step |
| Why fewer changed genes than the paper? | They used RUVs normalisation, which removes hidden noise and adds power; I used DESeq2's default |
| Why is 6 h recovery better than 2 h? | Partly more sleep, but it is also a different lab and brain area, which this data cannot separate |
| Couldn't big changes persist just because of power? | Partly. A large change can shrink a lot and still pass the cutoff. The halving rule helps, but a model of the change over time would settle it |
| Why g:Profiler, not clusterProfiler? | Same over-representation test on the same GO, KEGG and Reactome data, run from Python without R |
| How would I rerun it? | `pip install -r requirements.txt`, then `python run_pipeline.py` in `pipeline/`; compare with `results/run_manifest.json` |
| Could the persistent genes be stress? | Partly. Stress-hormone genes like Fkbp5 stay up, and the original authors say the same. A handled-but-sleeping control would separate them |
| What next? | Single-nucleus data to see which cell types carry the persistent genes, and a longer recovery time course in one lab |

## On the day

- [ ] Open `deck/index.html`, press F, and check the notes with N on your own screen first
- [ ] For the live demo: run `npm run dev` in `web/`, open http://localhost:3000 and load it once before you start
- [ ] Keep the exported PDF on a USB stick as a backup
- [ ] Practise once with a timer: you should reach slide 23 by 8:25
