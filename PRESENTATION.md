# Unsleep: how to present it

This guide has five parts. Read **Part 1** once slowly: it explains the whole project from zero, so you understand what you are saying. Then use **Part 4**, the word-for-word script, to practise. The sentence under the short coral line, at the bottom of most slides, is one you can read aloud.

- Part 1. Understand the project (plain words, no background needed)
- Part 2. Fixes from your practice run
- Part 3. How to pronounce the hard words
- Part 4. Slide-by-slide script in your own voice (26 slides, about 9½ minutes)
- Part 5. Every question a teacher could ask, with answers

---

## Part 1. Understand the project

### The whole story in one minute

When a mouse stays awake longer than normal, thousands of genes in its brain change how active they are. Scientists already knew that. What was not clear is **what happens when the mouse then sleeps again**: do all those genes go back to normal, or do some stay changed?

A 2025 study ran exactly this experiment and put the raw data online (dataset **GSE237419**). I downloaded that data and analysed it again myself, step by step, to answer three questions:

1. **How many genes change** when mice lose sleep, and does a second, separate experiment agree?
2. **How many of those changes does recovery sleep undo**, and which kind of change is hardest to undo?
3. **What do the genes that stay changed actually do** in the cell, and do my results match the published paper?

**The answers:** about a third of all genes change after 5 hours awake. Two hours of recovery sleep undoes about a third of those changes (36.8%); six hours of sleep undoes more than half (57.1%). Bigger changes are harder to undo. The genes that stay changed are mostly about **folding and repairing proteins** and **making cholesterol**. Most of this matches the published paper.

Then I built a **website** where anyone can see every gene, play the experiment on a timeline, and look up any single gene.

### The ideas you need

**Gene.** A gene is one instruction in the DNA, usually for building one protein. Every cell in the brain has the same DNA, but each cell only uses some genes at a time.

**mRNA.** When a cell uses a gene, it makes temporary copies of it called mRNA. More copies means the gene is being used more. This is called the gene's **expression** or **activity**.

**RNA-seq.** RNA-sequencing is the lab method that reads all the mRNA copies in a piece of tissue and counts how many came from each gene. The result is a **count table**: one row per gene, one column per mouse, and each cell is a number of copies.

**Control mice.** To know whether staying awake changed a gene, you compare mice kept awake with mice that slept normally. The normal ones are the **controls**. Here every control was sampled **at the same clock time** as its treated group. This matters because many brain genes naturally rise and fall over the day (the body clock). If you compared a mouse at noon with one at 7 am, you could not tell sleep loss from time of day.

**Fold change (log2).** How much a gene changed compared with its controls. It is written on a log2 scale:
- **+1** means doubled (twice as active)
- **−1** means halved
- **0** means no change

The log scale makes "up" and "down" the same size. Doubling is +1 and halving is −1.

**p-value and FDR.** A p-value asks: if nothing really changed, how likely is a difference this big just by chance? Small is good. But we test **16,000 genes at once**, and with that many tests, about 800 genes would look "significant" at p < 0.05 by pure luck. The **FDR (false discovery rate)** corrects for this. **FDR below 0.05** means that, of all the genes we call changed, fewer than 5% are expected to be false alarms. In this project "changed" always means **FDR below 0.05**. (Say "zero point zero five", not "zero point five".)

**Volcano plot.** A chart with one dot per gene. Left to right is fold change (down or up), and bottom to top is how certain we are. Genes above a dashed line are counted as changed. It looks like an erupting volcano, hence the name.

**DESeq2 (PyDESeq2).** The standard statistics tool for RNA-seq counts. I used its Python version, **PyDESeq2**. It is used instead of a simple t-test for two reasons:
1. Count data is not bell-shaped (it is "overdispersed", meaning more spread out than simple models expect).
2. There are only 3 to 5 mice per group. DESeq2 handles both by using a **negative binomial model** and sharing information across genes.

For each comparison it runs a **Wald test**, which is just the name of its test.

**The five comparisons.** Each treated group is compared with its own time-matched controls:
- **Experiment A** (prefrontal cortex): 5 h awake; 5 h awake then 2 h sleep
- **Experiment B** (wider cortex): 3 h awake; 6 h awake; 6 h awake then 6 h sleep

**Replication.** Experiments A and B were run separately, on different brain areas. If both find the same genes changing in the same direction, the result is reliable. The **odds ratio** (3.91) says how much more overlap there is than you would expect by chance. The **Fisher test** checks whether that overlap could be luck. Its p-value is tiny, so it is not.

**The five fates.** For each gene I ask two questions:
1. Did it change after sleep loss?
2. Is it still changed after recovery sleep?

That gives:

| Fate | Meaning | Genes (experiment A) |
|---|---|---|
| **Rescued** | Changed by sleep loss, then back to normal after sleep. Its change must also have at least halved | 1,866 |
| **Unclear** | No longer significant, but less than halfway back. Too early to call it fixed | 1,018 |
| **Persistent** | Still changed after sleep, in the same direction | 2,187 |
| **Overshoot** | Swung past normal the other way during sleep | 5 |
| **Recovery-only** | Not changed by sleep loss, but changed during the recovery sleep | 685 |

Why the "halved" rule? "Not significant" does not prove "back to normal". It can just mean there is not enough data to tell. Requiring the change to shrink by half is the careful choice.

**Enrichment (g:Profiler).** Once you have a list of genes (say, the persistent ones), you ask: does this list contain more genes from a known group (a **pathway**) than chance would give? The known groups come from databases such as **GO** (Gene Ontology), **KEGG** and **Reactome**. The tool I used is **g:Profiler**. **"11 / 26"** means 11 of the 26 genes in that pathway are in my list.

**What the pathways mean**
- **ER (endoplasmic reticulum):** the cell's protein factory, where new proteins are folded into shape. Sleep loss stresses it (the "unfolded protein response"). These genes stay up even after sleep.
- **Cholesterol synthesis:** making cholesterol, which brain cells need for their membranes. These genes stay down.
- **Chromatin remodeling:** packing and unpacking DNA so genes can be read. These genes recover.
- **Mitochondrial translation:** building parts of mitochondria, the cell's power supply. These genes change only during recovery sleep.

**Named genes you may mention**
- **Homer1a:** the best-known gene marker of sleep need. It rises the longer you are awake.
- **Arc:** a fast "the brain is busy" gene. It goes up during waking and resets within 2 hours of sleep.
- **Fkbp5:** a stress-hormone gene. It stays up, which may mean part of the effect is the stress of being kept awake, not only the lost sleep.

**Orthologs (homology).** The same gene in two species. 14,694 of the 16,624 mouse genes have a known human version, so the results are relevant to people. They are not proof about people.

**UPGMA clustering.** The tree-building method from the phylogeny part of the course. On the website it groups genes that behave alike over time into a heatmap.

---

## Part 2. Fixes from your practice run

You covered every slide, which is the hard part. These are the places where what you said did not match the slide. Fix them and the talk will sound confident.

| You said | Say instead |
|---|---|
| "If you have any questions, please answer" | "Thank you. I'm happy to take any questions" |
| "FDR is above 0.5" | "FDR **below 0.05**" (zero point zero five) |
| "filtered them from 624 genes" | "kept **16,624** genes" |
| "SpyDSec" | "**PyDESeq2**" (pie-dee-seck-two) |
| "Serially showed in 2004" | "**Cirelli** showed in 2004" (chi-RELL-ee) |
| "Naido says" | "**Naidoo** showed" (nai-DOO) |
| "Myriad shows" | "**Maret** showed" (ma-RAY) |
| "most excitatory neurons transcription body processed" | "Ford in 2024 found the changes are **mostly in excitatory neurons**, and that gene activity is **broadly turned down**" |
| "My proposal used name as a second dataset … 0.9" | "My proposal named **GSE211088** as a second dataset, but it correlates **0.9999** with this one: it's the same animals" |
| "bin 5%" | "**Benjamini–Hochberg** correction at 5%" |
| "273 genes changed" | "**2,733** genes changed in both experiments" |
| "these are our constraint" | "these are the **limits** of what this data can show" |
| "Boy, what?" | Pause silently, or say "Next" |
| Reading only the numbers on RQ slides | Say what the number **means** (the script below does this) |

**Two habits that will help most**
1. On every result slide, **say the sentence under the short coral line**. That is the point of the slide.
2. When a slide has a chart, say what one thing on it shows: "each bar is one group of mice", "the overlap in the middle is genes changed in both".

---

## Part 3. How to pronounce the hard words

| Word | Say it |
|---|---|
| PyDESeq2 | pie-dee-seck-two |
| DESeq2 | dee-seck-two |
| g:Profiler | gee-profiler |
| Cirelli | chi-RELL-ee |
| Naidoo | nai-DOO |
| Maret | ma-RAY |
| Popescu | po-PESS-koo |
| Benjamini–Hochberg | ben-ja-MEE-nee HOCK-berg |
| Homer1a | HOME-er one A |
| Fkbp5 | eff-kay-bee-pee five |
| GSE237419 | G-S-E two-three-seven-four-one-nine |
| log2 | log two |
| Wald | vald (or wald) |
| endoplasmic reticulum | en-doh-PLAZ-mik reh-TIK-yoo-lum (just say "E-R") |
| mitochondria | my-toe-KON-dree-a |
| chromatin | KROH-ma-tin |
| ortholog | OR-tho-log |

---

## Part 4. Slide-by-slide script

This is written the way you speak: short sentences, "Now…", "So…". Read it out loud a few times until it feels like your own words. You don't need to memorise it word for word. If you remember the **bold** line of each slide, you can say the rest in your own way.

Times are when each slide starts. The whole talk is about 9½ minutes before questions.

### Introduction

**1. Title** · 0:00 · 30 s
**Point of this slide:** what the project is about, in everyday words. Bring in the mice only at the end.
> "Assalamu alaikum. My name is Eshaal Rehmatullah, roll number 23L-0648, and today I'll be presenting my project, called Unsleep.
>
> We've all done this: stayed up late for a deadline, then slept in the next day to catch up. Most of us assume the extra sleep makes up for it. But inside the brain, staying awake actually changes how thousands of genes are working. You can think of genes as switches, and staying awake flips a lot of them. **So my question is simple: when you catch up on sleep, do all those switches flip back, or do some stay changed?**
>
> We obviously can't look inside a person's brain to check this. So scientists test it in mice: they keep the mice awake, let them sleep again, and then measure every gene in the brain. That data is public, so I analysed it myself to answer the question, and I built a website where anyone can explore the results. So, without further ado, let's get started."

**2. Course topics this project uses** · 0:30 · 15 s
**Point:** the project is built on what we learned in this course.
> "Before I start, these are the topics from our course that this project uses. Databases: the data comes from NCBI GEO, and the gene groups come from GO, KEGG and Reactome. Homology: most of the mouse genes have a matching human gene, which is why this matters for people. Phylogeny methods: I used UPGMA clustering, the same method we used to build trees, to group genes that behave alike. And transcriptomics, which is the main analysis."

### Background and Data

**3. Divider** · 0:45 · 5 s
> "So first, let's look at what was already known, and the data I used."

**4. How gene activity is measured** · 0:50 · 20 s
**Point:** more mRNA copies means a gene is being used more.
> "Now, a quick recap of how gene activity is measured. Every cell has the same DNA, but it only uses some genes at a time. When a cell uses a gene, it makes copies of it, called mRNA. RNA sequencing reads all of those copies and counts them for each gene, which gives us a table: genes in the rows, mice in the columns. **So more copies of a gene's mRNA means the cell is using that gene more.**"

**5. Two numbers describe each gene** · 1:10 · 20 s
**Point:** fold change says how much; FDR says how sure.
> "For every gene, the analysis gives us two numbers. The first is the log2 fold change, which tells us how much the gene moved: plus one means it doubled, minus one means it halved, and zero means no change. The second is the FDR, which tells us how sure we are. **If the FDR is below 0.05, the gene counts as changed**, and those are the genes above this dashed line. When you plot both numbers together, you get this shape, which is called a volcano plot."

**6. What earlier studies found** · 1:30 · 30 s
**Point:** sleep loss is well studied; recovery sleep is not.
> "Now, what did earlier studies find? We've known for almost twenty years that losing sleep changes gene activity in the brain. In 2004, Cirelli showed that sleeping and waking switch on different sets of genes. In 2005, Naidoo showed that sleep loss stresses the part of the cell that folds proteins. In 2007, Maret showed that a gene called Homer1a tracks how much sleep the animal needs. In 2024, Ford found that most of these changes happen in excitatory neurons, and that gene activity is broadly turned down. **But only one study, Popescu in 2025, looked at what happens after the animal sleeps again.** So this is a very recent question."

**7. The gap and three questions** · 2:00 · 20 s
**Point:** the three questions the rest of the talk answers.
> "That 2025 study's results are only in tables in the paper's supplementary files, so you can't easily look up a single gene. So I set myself three questions. Number one: how many genes change with sleep loss, and does an independent experiment agree? Number two: how much does recovery sleep reverse, and what predicts which genes recover? And number three: what do the genes that stay changed actually do, and do my results match the 2025 paper?"

**8. The data: 42 samples, two experiments** · 2:20 · 30 s
**Point:** two experiments, and every group has controls sampled at the same time of day.
> "Now, the data I used comes from the GEO database, and this is its ID, GSE237419. It has 42 brain samples from two separate experiments. In experiment A, mice were kept awake for 5 hours, and one group was then allowed to sleep for 2 hours. In experiment B, mice were kept awake for 3 or 6 hours, and one group then slept for 6 hours.
>
> Each bar here is one group. The coral part is the time they were kept awake, the dark part is the recovery sleep, and the ring is when the brain was sampled. '5 vs 5' means five mice kept awake against five control mice that slept normally. **The key point is that every control was sampled at the same clock time**, because many brain genes rise and fall naturally over the day. Without that, we couldn't tell sleep loss from time of day."

**9. GSE211088 was dropped as a validation set** · 2:50 · 15 s
**Point:** you checked the data before trusting it. That's a strength, not a mistake.
> "In my proposal, I planned to use a second dataset, GSE211088, to confirm my results. But before using it, I compared it with this one, and they correlate at 0.9999. That means it's actually the same animals uploaded again, so it can't confirm anything. **So instead, experiment B serves as my independent check.**"

### Methods and Reproducibility

**10. Divider** · 3:05 · 5 s
> "So now let's move on to the methods: how I actually approached the analysis."

**11. From raw counts to gene fates** · 3:10 · 30 s
**Point:** five steps from raw data to answers, and anyone can rerun them.
> "The pipeline has five steps. First, I downloaded the 42 samples from GEO. Second, I filtered out genes that had too few reads to test properly, which left 16,624 genes. Third, I tested every gene using PyDESeq2, in five comparisons. Fourth, I classified each gene into one of five fates, using FDR below 0.05. And fifth, I ran pathway enrichment using g:Profiler, to see what kinds of genes are in each group.
>
> **Each group of mice is only ever compared with its own controls sampled at the same time.** And the whole pipeline runs from one command and gives exactly the same results every time, so anyone can check my work."

**12. Each setting has a reason** · 3:40 · 25 s
**Point:** none of the settings is arbitrary.
> "Now, each setting I chose has a reason. I used DESeq2's negative binomial model because gene counts are uneven and spread out, and I only have three to five mice per group. I fitted one model per experiment, because the two experiments used different brain areas and were sequenced separately. I used the Benjamini–Hochberg correction because I'm testing 16,000 genes at once: without it, about 800 genes would look changed just by chance. And I didn't use a fold-change cutoff: my proposal had a 2-fold cutoff, but most changes are small, so that would have kept only 250 of the 5,110 changed genes."

**13. Each gene gets one of five fates** · 4:05 · 30 s
**Point:** two questions per gene give five fates.
> "So for each gene, I ask two questions: did it change after sleep loss, and is it still changed after recovery sleep? That gives five fates. **Rescued** means it changed, then went back to normal after sleep. **Unclear** means it's no longer significant, but it's less than halfway back, so I can't call it fixed yet. **Persistent** means it's still changed, in the same direction. **Overshoot** means it swung past normal the other way. And **recovery-only** genes didn't change with sleep loss at all, but changed during the sleep.
>
> And one important rule: **a rescued gene must also have its change at least halved**, because just being 'not significant' doesn't prove it's back to normal."

### Analysis and Interpretation

**14. Divider** · 4:35 · 10 s
> "Now let's get to the results. I'll go back to my three research questions, one at a time."

**15. RQ1. A third of genes change, more with longer waking** · 4:45 · 30 s
**Point:** the longer the mice stay awake, the more genes change, then it levels off.
> "Question one: how many genes change? If we look at the coral column: after 3 hours awake, 2,593 genes changed. After 5 hours, 5,110. After 6 hours, 5,219. **So the number almost doubles from 3 to 5 hours, then levels off at about a third of all the genes tested.** And most of these changes are small: only about 5% of them are bigger than 2-fold."

**16. RQ1. A second experiment agrees** · 5:15 · 30 s
**Point:** two separate experiments find the same genes moving the same way.
> "Now, does an independent experiment agree? The left circle is genes that changed in experiment A, the right circle is experiment B, and the middle is genes that changed in both: **2,733 genes**. And 98.5% of those moved in the same direction in both experiments. If this were just noise, the direction would be like a coin flip, fifty-fifty. So the result is reliable. The odds ratio of 3.91 and the very small Fisher p-value tell us this overlap is far more than chance."

**17. RQ2. Recovery sleep reverses a third in 2 h** · 5:45 · 30 s
**Point:** a short sleep undoes about a third; a longer sleep undoes more than half.
> "Question two: how much does recovery sleep undo? Of the 5,076 genes that changed after 5 hours awake, after 2 hours of sleep 36.8% were rescued, back to normal, and 43.1% were still changed. In experiment B, after 6 hours of sleep, 57.1% were rescued. **So after 2 hours of sleep about a third of the changes are undone, and after 6 hours more than half.** I do have to be careful here, because the two bars come from different labs and brain areas, so part of that difference might be the lab and not only the extra sleep."

**18. RQ2. Bigger changes are less likely to reverse** · 6:15 · 30 s
**Point:** a new finding of yours. The bigger the change, the less sleep fixes it.
> "This next part goes beyond the published paper. I grouped the genes by how much they changed while the mice were awake. For small changes, only 32% were still changed after sleep. But for changes bigger than 2-fold, 57% were still changed. **So the bigger the change, the less likely sleep is to undo it.** I also found that genes that were turned down recover less than genes that were turned up: 47% versus 40% still changed. One caveat: big changes are easier to keep detecting statistically, so part of this pattern could be statistical."

**19. RQ3. What the persistent genes do** · 6:45 · 30 s
**Point:** the genes that stay changed are about repairing proteins and making cholesterol.
> "Question three: what do these genes actually do? For that I used pathway enrichment, which checks which known groups of genes show up more than you'd expect by chance. The genes that stay turned down are mostly about making cholesterol, which brain cells need for their membranes. The genes that stay turned up are about protein processing in the ER, which is the cell's protein factory. That was also the top group for the 398 genes still changed after both 2 and 6 hours of sleep. The genes that recover include chromatin remodeling, which is how DNA gets packed and unpacked. And the genes that change only during sleep build parts of the mitochondria, the cell's power supply. **So in short, the genes that stay changed are about folding and repairing proteins, and making cholesterol.**"

**20. Most results match the published study** · 7:15 · 30 s
**Point:** you checked yourself against the published answer.
> "Since this data already has a published answer, I compared my results with the 2025 paper. Three of their main findings reproduce: cholesterol genes stay down, stress-response genes stay up, and mitochondrial genes change during recovery. For the rescued genes, I found chromatin but not their other groups. And I found about a third of genes changed, where they found about half. **The difference comes from normalisation:** they used a stronger method called RUVs, which removes extra noise from the data, and I used plain DESeq2."

**21. Interpretation and limits** · 7:45 · 30 s
**Point:** what it means, and what it can't tell us.
> "So what does all of this mean? Fast activity genes, like Arc, reset within 2 hours of sleep. Slower jobs, like folding proteins and making cholesterol, need longer. Some of the effect might come from the stress of being kept awake, not just the lost sleep. For example, the stress gene Fkbp5 stays high, and this design can't separate the two. And 685 genes respond to sleep itself, so sleep isn't only undoing damage, it's doing its own work.
>
> And these are the limits, on the right: there is a single time point per lab, the two experiments used different brain areas, and gene activity isn't the same as proteins or behaviour. Also, these are male mice only."

### Visuals and Delivery

**22. Divider** · 8:15 · 5 s
> "Now, to make all of this easier to explore, I built a website, which I can show you now." (Switch to the live site here if you can.)

**23. The viewer: every gene on one screen** · 8:20 · 30 s
**Point:** the whole result on one screen, with a plain explanation for anyone.
> "When you open the website, it shows the main result right at the top in one sentence. Every point here is one of the 16,624 genes, and the coral ones are the genes that changed. This button switches the same points into a volcano plot. At the bottom there's a timeline: you can press play or drag it, from 5 hours awake through 2 hours of sleep, and you can watch the genes change. On the right you can highlight each fate. **And for someone with no biology background, this button, 'What does this mean for me?', explains everything in plain words.**"
>
> **Live demo:** press play, click "Still disrupted", then click "Volcano plot".

**24. Pathways and single genes** · 8:50 · 30 s
**Point:** you can go from groups of genes down to a single gene.
> "You can also click a pathway to highlight its genes. Here it's the 34 protein-folding genes. And you can search for any gene, by its mouse name or its human name. Its record shows what happened to it at every time point, whether that change is reliable, and its value in every single mouse."
>
> **Live demo:** click "ER protein folding", then search "Homer1" and scroll down.

### Q&A

**25. References** · 9:20 · 10 s
> "These are the sources I used. The full list is also in the project's README."

**26. Any questions?** · 9:30
> "So to sum up: when you lose sleep, a lot of genes in the brain change. A short catch-up sleep fixes about a third of those changes, a longer sleep fixes more, but the genes for repairing proteins and making cholesterol still stay changed. So catching up helps, but it doesn't fully undo a lost night. That's all from my side. Thank you, and I'm happy to take any questions."

---

## Part 5. Every question a teacher could ask

Answers are short on purpose: say the answer in one or two sentences, then stop. If you are asked something not listed here, use the last section.

### About the project

| Question | Answer |
|---|---|
| Explain your project in one line. | "I re-analysed public brain data from mice to see which gene changes from losing sleep go back to normal after recovery sleep, and which don't." |
| Why did you choose this topic? | "Most of us lose sleep and try to catch up later. I wanted to know whether catching up actually reverses what sleep loss does, at the level of genes." |
| What is new in your project? | "Three things: I found that bigger changes are less likely to recover, that genes turned down recover less than genes turned up, and I identified 398 genes still changed after both 2 and 6 hours of sleep. I also built a website so anyone can look up any gene." |
| Did you do any lab work? | "No. The experiment was done by the original lab. My work is the analysis: I downloaded their raw counts and redid the whole analysis myself." |
| Why is it called Unsleep? | "It's about undoing the effects of no sleep: what recovery sleep can undo, and what it can't." |
| What is the main conclusion? | "A short recovery sleep undoes about a third of the gene changes, a longer one undoes more than half, but protein-folding and cholesterol genes stay changed." |

### Biology basics

| Question | Answer |
|---|---|
| What is a gene? | "An instruction in DNA, usually for making one protein." |
| What is gene expression? | "How much a gene is being used at a given time, measured by how many mRNA copies it makes." |
| What is mRNA? | "A temporary copy of a gene that the cell uses to build a protein. More copies means the gene is more active." |
| What is the cortex / prefrontal cortex? | "The cortex is the outer layer of the brain, involved in thinking and memory. The prefrontal cortex is the front part of it." |
| Why mice and not humans? | "In mice, sleep can be controlled exactly and brain tissue can be sampled. That isn't possible in living people." |
| Do these results apply to humans? | "Possibly, but not directly. 14,694 of the 16,624 mouse genes have a human version, but the response in people could differ, so this is a hint, not proof." |
| What is an ortholog? | "The same gene in two different species, inherited from a common ancestor." |
| What is the ER? | "The endoplasmic reticulum, the part of the cell that folds new proteins into shape. Sleep loss stresses it." |
| What is the unfolded protein response? | "The cell's stress reaction when too many proteins aren't folded properly in the ER." |
| Why does cholesterol matter in the brain? | "Brain cells need cholesterol to build and repair their membranes, including the connections between neurons." |
| What is chromatin? | "DNA wound around proteins. Remodeling it opens or closes genes so they can or can't be read." |
| What are mitochondria? | "The cell's power supply. Genes for building them switch on during recovery sleep." |
| What are Homer1a, Arc and Fkbp5? | "Homer1a is a known marker of sleep need. Arc is a fast activity gene that resets within 2 hours. Fkbp5 is a stress-hormone gene that stays up." |
| What are excitatory neurons? | "Neurons that activate other neurons. Ford in 2024 found most sleep-loss changes are in these cells." |

### The data and the experiment

| Question | Answer |
|---|---|
| Where did the data come from? | "NCBI GEO, the public gene-expression database, accession GSE237419, from Popescu and colleagues, 2025." |
| How many samples, and how many per group? | "42 samples in total, with 3 to 5 mice per group." |
| What were the two experiments? | "Experiment A: prefrontal cortex, 5 hours awake, and 5 hours awake then 2 hours of sleep. Experiment B: wider cortex, 3 and 6 hours awake, and 6 hours awake then 6 hours of sleep." |
| What is a control group here? | "Mice that slept normally, sampled at the same clock time as the mice kept awake." |
| Why sample controls at the same time of day? | "Many brain genes rise and fall over 24 hours. Matching the time means any difference comes from sleep loss, not the time of day." |
| How were the mice kept awake? | "That was done by the original lab, and the details are in the Popescu paper's methods. I worked only with the sequencing data." |
| Why not combine both experiments into one analysis? | "They used different brain areas and were sequenced separately, so mixing them would confuse lab differences with biology. That's called a batch effect." |
| What is a batch effect? | "Differences caused by how or when samples were processed, not by the biology." |
| Why did you drop GSE211088? | "It correlated 0.9999 with this dataset, so it's the same animals and can't independently confirm anything." |
| Why only male mice? | "That's how the original study was designed. It's a limitation: females could respond differently." |
| What form was the raw data in? | "Gene-level read counts, produced with a tool called Salmon, for every gene in every sample." |

### Methods and statistics

| Question | Answer |
|---|---|
| What is RNA-seq? | "A method that reads all the mRNA in a sample and counts how many copies came from each gene." |
| Why did you filter genes? | "Genes with very few reads give unreliable statistics, so I kept genes with at least 10 reads in at least 3 samples." |
| What is normalisation? | "Adjusting for some samples being sequenced more deeply than others, so counts can be compared fairly. DESeq2 does this automatically." |
| What is DESeq2? Why not a t-test? | "DESeq2 is the standard tool for comparing gene counts. A t-test assumes bell-shaped data, but counts are uneven and I only have 3 to 5 mice per group. DESeq2 models counts properly and shares information across genes." |
| What is a negative binomial model? | "A statistical model built for count data that is more spread out than simple models expect, which is what RNA-seq counts are like." |
| What is the Wald test? | "The test DESeq2 uses to check whether a gene's change between two groups is bigger than its normal variation." |
| What is a p-value? | "How likely a difference this big would be if nothing had really changed. Smaller means stronger evidence." |
| What is FDR, and why not just p < 0.05? | "With 16,000 genes, p < 0.05 would give about 800 false hits. FDR corrects for testing many genes; FDR below 0.05 means under 5% of the genes I call changed are expected to be false." |
| What is Benjamini–Hochberg? | "The standard way to calculate the FDR." |
| What is log2 fold change? Why log2? | "How much a gene changed, on a log2 scale: +1 is double, −1 is half. Log2 makes increases and decreases the same size, so they're easy to compare." |
| Why no fold-change cutoff? | "Most changes are small, around 1.2-fold. A 2-fold cutoff would keep only 250 of the 5,110 changed genes and throw away most of the real signal." |
| How did you decide a gene was rescued? | "It had to be changed after sleep loss, no longer significant after recovery sleep, and its change had to shrink by at least half." |
| Why the "halved" rule? | "'Not significant' doesn't prove 'back to normal'. It can mean there just isn't enough data. Requiring the change to halve is the careful choice." |
| What is enrichment analysis? | "It checks whether a list of genes contains more genes from a known group, like a pathway, than chance would give." |
| What are GO, KEGG and Reactome? | "Databases that group genes by what they do. GO is the Gene Ontology; KEGG and Reactome are pathway databases." |
| What is g:Profiler? Why not clusterProfiler? | "A web tool for enrichment analysis. It runs the same kind of test on the same databases as clusterProfiler, but from Python, without needing R." |
| What does "11 / 26" mean on the pathway slide? | "11 of the 26 genes in the cholesterol pathway are in my list of persistent genes." |
| What is the odds ratio of 3.91? | "It compares the overlap between the two experiments with what you'd expect by chance. 3.91 means the overlap is much bigger than random." |
| What is Fisher's exact test? | "A test for whether two yes/no labels are linked, here 'changed in A' and 'changed in B'. Its p-value is tiny, so the overlap isn't chance." |
| What is the Mann–Whitney test? | "A test that compares two groups without assuming bell-shaped data. I used it to show persistent genes had bigger changes than rescued ones." |
| What is UPGMA, and where did you use it? | "A clustering method from the phylogeny topic that builds a tree by repeatedly joining the most similar items. I used it on the website to group genes that change in similar patterns in a heatmap." |
| What is a volcano plot? | "A chart with one dot per gene: fold change across, certainty up. Changed genes sit high up on either side, so it looks like a volcano." |

### Reproducibility and code

| Question | Answer |
|---|---|
| What tools did you use? | "Python with PyDESeq2, pandas and SciPy for the analysis, g:Profiler for enrichment, and Next.js with React and TypeScript for the website." |
| Can someone reproduce your results? | "Yes. One command, `python run_pipeline.py`, downloads the raw data and reruns everything. A fresh run gave an identical result." |
| How do you make sure results don't change? | "The pipeline records the input file's checksum, every setting, the package versions and the g:Profiler version." |
| Where is the code? | "On GitHub, at github.com/EshaalB/unsleep." |
| Do the website and the analysis agree? | "Yes. The website uses the same classification rule as the Python code, and the gene counts match exactly." |

### Results

| Question | Answer |
|---|---|
| How many genes changed? | "2,593 after 3 hours awake, 5,110 after 5 hours and 5,219 after 6 hours: about a third of the genes tested." |
| Why does it level off after 5 hours? | "Probably because most genes that respond to sleep loss have already responded by then. That shape matches how sleep pressure builds up and plateaus." |
| How do you know the results are reliable? | "Two separate experiments found 2,733 genes in common, and 98.5% of those moved in the same direction." |
| How many genes recovered? | "After 2 hours of sleep, 1,866 genes, which is 36.8% of the disrupted ones. After 6 hours, 57.1%." |
| Is 6 hours of sleep really better than 2? | "It looks that way, but the two results come from different labs and brain areas, so I can't fully separate the extra sleep from the lab." |
| What are the 685 recovery-only genes? | "Genes that didn't change with sleep loss but changed during recovery sleep. They're mostly about building mitochondria, so sleep does its own work too." |
| What does overshoot mean? | "A gene that went past normal in the opposite direction during recovery. There were only 5 at 2 hours." |
| Why do bigger changes recover less? | "Possibly because big changes reflect deeper processes, like repairing proteins, that take longer. But part of it may be statistical, since big changes are easier to keep detecting." |
| Why do turned-down genes recover less? | "I don't know for sure. One possibility is that rebuilding activity, like making cholesterol, takes longer than calming it down." |
| Which genes never recovered? | "398 genes were still changed after both 2 and 6 hours of sleep. Their top group is protein processing in the ER." |
| What is the single most important result? | "A short recovery sleep fixes only about a third of the changes, and protein-folding and cholesterol genes stay changed." |

### Comparison with the published paper

| Question | Answer |
|---|---|
| Do your results match the paper? | "Mostly. Cholesterol genes staying down, stress genes staying up and mitochondrial genes during recovery all reproduce." |
| Why do you find fewer changed genes? | "They used RUVs normalisation, which removes hidden noise and gives more statistical power. I used DESeq2's standard method." |
| What is RUVs? | "'Remove Unwanted Variation': a method that estimates and removes hidden sources of noise from the data." |
| Why didn't you use RUVs too? | "I wanted a simpler, standard pipeline that anyone can rerun. Adding RUVs would be a good next step, and it would likely close the gap." |
| What did the paper find that you didn't? | "Redox and DNA-repair groups among the rescued genes. I only found chromatin there, probably because of the normalisation difference." |

### Limitations

| Question | Answer |
|---|---|
| What are the main limitations? | "Mice only and males only, a single time point per lab, the two recovery times come from different labs, and RNA isn't the same as protein or behaviour." |
| Is "not significant" the same as normal? | "No. That's why I have the 'unclear' group. A formal equivalence test would be the next step." |
| Could the effects just be stress? | "Partly. The stress gene Fkbp5 stays up, and the original authors say the same. A control group handled but allowed to sleep would separate stress from sleep loss." |
| Does gene activity mean the brain is damaged? | "No. Gene activity shows what the cells are doing, not damage. It would need protein or behaviour tests to say more." |
| Is three to five mice per group enough? | "It's small, which is why I used DESeq2, which is designed for small groups. More mice would give more power." |

### The website

| Question | Answer |
|---|---|
| Why did you build a website? | "The paper's results were only in spreadsheets. The website lets anyone, scientist or not, see every gene and understand the result." |
| What does the website show? | "Every gene as a point, a timeline you can play through the experiment, a volcano plot, the fates and pathways, and a record for any single gene." |
| Is it using real data? | "Yes. Every number on the site comes directly from my pipeline's output." |
| How does it work technically? | "It's a Next.js site. The pipeline exports small data files, and the browser draws all 16,624 genes on a canvas. There's no server." |
| Who is it for? | "Both scientists and ordinary people. Scientists get the volcano plot and statistics, and anyone else gets the 'What does this mean for me?' explanation." |

### What it means and what's next

| Question | Answer |
|---|---|
| What does this mean for people? | "In mice, a short catch-up sleep fixes only part of what a lost night changes. It suggests regular sleep matters more than catching up, but it's mouse gene activity, not medical advice." |
| What would you do next? | "Add RUVs normalisation, test a longer recovery in the same lab, and use single-cell data to see which brain cells carry the genes that stay changed." |
| How could this be useful in practice? | "It points to which processes, like protein folding and cholesterol, take longest to recover. Those are good targets for future research on sleep and brain health." |
| What did you learn from this project? | "How a full RNA-seq analysis works from raw counts to biology, why careful statistics matter, and how to present data so non-experts can understand it." |

### If you get a question you can't answer

Say: **"That's a good question. I'm not completely sure, but I think … and to test it, I would …"**

Being honest and showing how you would find out still earns marks.

---

## On the day

- [ ] Open `deck/index.html` in Chrome, press **F** for full screen, and **N** to check your notes
- [ ] For the live demo: run `npm run dev` in the `web` folder, open http://localhost:3000 and load it once before you start
- [ ] Keep `deck/Unsleep-slides.pdf` on a USB stick as a backup
- [ ] Practise once with a timer: you should reach slide 22 by about 8 minutes 15 seconds
- [ ] Slow down on slides 15 to 21. They carry the most marks
