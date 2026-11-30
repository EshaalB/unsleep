# Unsleep: presentation guide

What to say on each of the 29 slides in [`deck/index.html`](deck/index.html), in about 10½ minutes plus questions. The words under **Say** are a guide, not a script to read out: learn the point of each slide and say it your own way. The same notes are inside the deck (press **N**).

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
| Introduction (sets up the rest) | – | 1–3 | 0:00–0:55 |
| Background and Data | 20 | 4–10 | 0:55–3:15 |
| Methods and Reproducibility | 20 | 11–15 | 3:15–5:05 |
| Analysis and Interpretation | 30 | 16–23 | 5:05–8:45 |
| Visuals and Delivery | 20 | 24–27 | 8:45–10:15 |
| Q&A | 10 | 28–29 | 10:15 onward |

Analysis is worth the most, so it gets the most time. If you are running late, shorten slides 12 and 26, never 19–22. To get under 10 minutes, keep slides 5 and 6 to about 10 seconds each if the audience already knows RNA-seq.

## The answer in one line

Two hours of recovery sleep reverses about a third of the gene changes from sleep loss; protein-folding, stress and cholesterol genes stay changed.

---

## Slide by slide

### Introduction

**1. Title** · 0:00 · 20 s
- **Say:** "I'm Eshaal, 23L-0648. My project asks a simple question: when a mouse loses sleep and then catches up, which gene changes in its brain go back to normal and which don't? I re-analysed a public RNA-seq dataset to answer it, and built a site to explore every gene."

**2. Where the idea came from** · 0:20 · 20 s
- **Say:** Tell it in your own words, for example: "During exam weeks I'd stay up late and then sleep in, and I wondered whether the brain actually resets after that. Researchers ask the same thing in mice: keep them awake, let them sleep, and measure every gene. That data is public, so I could test it myself."
- **Tip:** this is the one slide that should sound personal. Change the wording with **E** if your story is different.

**3. Course topics this project uses** · 0:40 · 15 s
- **Say:** "This project chains together four topics from the course: the GEO and pathway databases, homology to match mouse genes to human ones, UPGMA clustering from the phylogeny week to group genes that behave alike, and transcriptomics for the main analysis."

### Background and Data

**4. Divider** · 0:55 · 5 s
- **Say:** "First, what was already known and the data I used."

**5. How gene activity is measured** · 1:00 · 20 s
- **Say:** "A quick reminder of the basics. Every cell has the same DNA, but it only uses some genes at a time. A gene in use is copied into mRNA. RNA-seq reads all those copies and counts them per gene, giving a table of genes by samples. More copies means the gene is used more."

**6. Two numbers per gene** · 1:20 · 20 s
- **Say:** "For every gene the analysis gives two numbers. The log2 fold change says how much it moved: plus one is doubled, minus one is halved. The FDR says how sure we are; below 0.05 I call it changed. A volcano plot puts these on two axes, and you'll see one later."

**7. Prior work** · 1:40 · 30 s
- **Say:** "We've known for twenty years that sleep loss changes gene activity in the cortex. Cirelli showed that sleep and waking switch on different genes. Naidoo showed sleep loss stresses the protein-folding system. Maret showed Homer1a tracks sleep need. Ford in 2024 found the changes are mostly in excitatory neurons. But only Popescu in 2025 measured what happens after the animal sleeps again."
- **Point at:** the Popescu 2025 row.

**8. Gap and research questions** · 2:10 · 20 s
- **Say:** "So recovery has one published analysis, and its results are only in supplementary tables, where you can't look up a single gene. My three questions: how much changes, and does a second lab agree? What share does sleep reverse, and what predicts it? And what do the genes that stay changed actually do?"

**9. GSE237419** · 2:30 · 30 s
- **Say:** "The data is GSE237419 from GEO: 42 samples from two separate experiments. Experiment A kept mice awake 5 hours, then let them sleep 2. Experiment B used 3 and 6 hours awake, then 6 hours of sleep. Each dot is one mouse. The key design point: every group has controls sampled at the same clock time, because many brain genes rise and fall over the day."
- **Point at:** the time-matched control column.
- **If asked why it matters:** without matched controls, a time-of-day change would look like a sleep effect.

**10. GSE211088 dropped** · 3:00 · 15 s
- **Say:** "My proposal named GSE211088 as a second dataset. Before using it I correlated it with this one: 0.9999. They are the same animals, so it can't confirm anything. Instead, experiment B serves as the independent check."

### Methods and Reproducibility

**11. Divider** · 3:15 · 5 s
- **Say:** "Next, how the analysis works and how anyone can rerun it."

**12. Pipeline** · 3:20 · 30 s
- **Say:** "Left to right: download the counts, drop genes with fewer than 10 reads in at least 3 samples, then PyDESeq2, one model per experiment, with five Wald contrasts, each against its own time-matched control. A gene counts as changed at FDR below 0.05. Then I classify each gene, run pathway enrichment in g:Profiler, and export small files for the site."

**13. Each setting and why** · 3:50 · 25 s
- **Say:** "Every setting has a reason. DESeq2's negative binomial model handles overdispersed counts with three to five mice per group. One model per experiment because they're different tissue and sequencing runs. Benjamini–Hochberg because 16,000 tests at p < 0.05 would give about 800 false hits. And no fold-change cutoff: my proposal had a 2× cutoff, but that keeps only 250 of 5,110 changed genes."

**14. Five gene fates** · 4:15 · 30 s
- **Say:** "Each gene is compared twice: after sleep loss, and after recovery. Rescued means it changed, then is no longer significant and its change at least halved. Unclear means no longer significant but not halved, because 'not significant' doesn't prove 'back to normal'. Persistent is still changed in the same direction. Recovery-only genes are untouched by sleep loss but change during sleep."
- **Point at:** the Unclear row, 1,018 genes.

**15. Reproducibility** · 4:45 · 20 s
- **Say:** "One command downloads the raw file and reruns everything. The manifest records the input checksum, every threshold, the package versions and the g:Profiler release. A clean rerun gave a byte-identical gene table, and the website uses the same fate rule as the Python code, with matching counts."

### Analysis and Interpretation

**16. Divider** · 5:05 · 10 s
- **Say:** "Now the results, one research question at a time."

**17. RQ1: changed genes per contrast** · 5:15 · 30 s
- **Say:** "Changed genes go from 2,593 at 3 hours to 5,110 at 5 hours and 5,219 at 6 hours, so 17% to about a third of everything tested. It doubles, then levels off, the same shape as sleep pressure in EEG. Most changes are small: only about 5% are 2-fold or more."
- **Point at:** the coral FDR column.

**18. RQ1: the two experiments agree** · 5:45 · 30 s
- **Say:** "Are those changes reproducible? Experiment A at 5 hours and experiment B at 6 hours were run separately, in different tissue. 2,733 genes changed in both, the odds ratio is 3.91, and of those shared genes 2,691, 98.5%, move the same way. If this were noise, direction would be a coin flip."

**19. RQ2: share reversed** · 6:15 · 30 s
- **Say:** "Of the 5,076 genes disrupted at 5 hours, 36.8% are rescued after 2 hours of sleep and 43.1% are still changed. After 6 hours of sleep in experiment B, 57.1% are rescued. I'm careful here: the two bars are different labs and brain regions, so part of that gap may be the lab, not just the extra sleep."

**20. RQ2: larger changes persist** · 6:45 · 30 s
- **Say:** "This goes beyond the paper. Grouping genes by how much they moved: 32% of small changes persist, but 57% of changes over 2-fold do. Mann–Whitney p is 6.8 × 10⁻²¹. Genes turned down also persist more than genes turned up, 47% versus 40%. One caveat: big changes have more power to stay significant, so part of this could be statistical."

**21. RQ3: enriched terms** · 7:15 · 30 s
- **Say:** "What do these groups do? Persistent down genes are cholesterol synthesis. Persistent up genes are protein processing in the endoplasmic reticulum, and that same term tops the 398 genes still changed after both 2 and 6 hours. Rescued genes include chromatin remodeling. Genes that change only during sleep build mitochondrial ribosomes."
- **Point at:** the two ER rows.

**22. Comparison with Popescu 2025** · 7:45 · 30 s
- **Say:** "The same data has a published answer, so I checked against it. Cholesterol staying down, stress genes staying up and mitochondrial genes during recovery all reproduce. For rescued genes I find chromatin but not their redox and DNA-repair terms, and I find about a third of genes changed where they find about half. They used RUVs normalisation, which removes noise and adds power. I used plain DESeq2."

**23. Interpretation and limits** · 8:15 · 30 s
- **Say:** "My reading: fast activity genes like Arc reset within 2 hours. Slower jobs like ER protein folding and cholesterol take longer. Some persistence, such as Fkbp5, may come from the stress of being kept awake, which this design can't separate. And 685 genes respond to sleep itself. Each reading has a caveat on the right, plus: male mice only, and RNA isn't protein or behaviour."

### Visuals and Delivery

**24. Divider** · 8:45 · 5 s
- **Say:** "Now the site that makes all of this explorable." Switch to the live site here if you can.

**25. The viewer** · 8:50 · 30 s
- **Say:** "The site opens straight onto the data. Across the top are the five key figures. In the middle, every one of 16,624 genes is a point; coral means significantly changed. This switch moves the same points into a volcano plot. Underneath, a timeline runs from 0 to 5 hours awake, then 2 hours of sleep, and the count updates as it plays. On the right I've highlighted the still-disrupted genes."
- **Live:** press play, click Still disrupted, switch to Volcano plot.

**26. Pathways and single genes** · 9:20 · 30 s
- **Say:** "Clicking a pathway lights up the exact genes g:Profiler reported, here the 34 ER protein-folding genes. Searching a gene, by mouse or human name, opens its record: its fate at 2 and 6 hours, its fold change over time in both labs, and the value in every mouse."
- **Live:** click ER protein folding, then search Homer1 and scroll down.

**27. Design decisions** · 9:50 · 25 s
- **Say:** "Everything is on the first screen, so nobody has to scroll to reach the data. The field and the volcano share points, so lay readers and scientists look at the same thing. Colour carries meaning only: coral for changed, blue for restored. And every figure is read from the pipeline output, so the slides, the site and the code can't drift apart."

### Q&A

**28. References** · 10:15 · 10 s
- **Say:** "These are the sources; the full list is in the README." Move on quickly.

**29. Questions** · 10:25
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
- [ ] Practise once with a timer: you should reach slide 24 by 8:45
