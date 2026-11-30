# Unsleep: presentation guide

The talk uses the slide deck in [`deck/`](deck/index.html). Speaker notes with timings are inside the deck: press **N**.

## Running the deck

| Action | How |
|---|---|
| Open | Double-click `deck/index.html` (Chrome or Edge) |
| Next / back | Arrow keys, Space, or click the right / left side |
| Full screen | **F** |
| Speaker notes | **N** |
| Bright room | **T** switches to the day theme |
| Save as PDF | Ctrl+P → Save as PDF → Margins: None → turn on **Background graphics** |
| Edit text | Change the words inside `deck/index.html`; layout and footers update themselves |

The deck works offline. Fonts and images are inside the `deck/` folder.

## Rubric to slides

| Rubric item | Marks | Slides | What earns full marks |
|---|---|---|---|
| Background and Data | 20 | 3–8 | Prior work, a clear gap, three research questions, the dataset, and the duplicate-data check |
| Methods and Reproducibility | 20 | 9–13 | Each method justified; one-command rerun that gives a byte-identical result |
| Analysis and Interpretation | 30 | 14–21 | One statistic per question, the check against the published paper, interpretation tied to earlier work |
| Visuals and Delivery | 20 | 22–25 | The site shown live or from the slides; design choices explained |
| Q&A | 10 | 26–27 | Limits stated up front; answers below |

Analysis and Interpretation is worth the most, so it gets the most time (about three minutes, from 4:10 to 7:25 in the notes).

## The answer in one line

Catch-up sleep resets the fast "busy brain" genes within hours, but protein repair, stress and cholesterol genes are still off.

## Likely questions

| Question | Answer |
|---|---|
| Why mice? | Sleep can be controlled exactly and brain tissue sampled. Most of these genes exist in people, but the response may differ |
| Why DESeq2 and not a t-test? | Counts are not bell-shaped and groups have 3–5 samples. DESeq2 models count noise and shares information across genes |
| How do you know it is not time of day? | Every comparison uses controls sampled at the same clock time |
| Is "not significant" the same as recovered? | No. That is why the "not sure yet" group exists and rescued genes must halve their change. A formal equivalence test would be the next step |
| Why fewer changed genes than the paper? | They used RUVs normalisation, which removes hidden noise and adds power; I used DESeq2's default |
| Why is 6 h recovery better than 2 h? | Partly more sleep, but it is also a different lab and brain area, which this data cannot separate |
| Why g:Profiler, not clusterProfiler? | Same over-representation test on the same GO, KEGG and Reactome data, run from Python without R |
| How would I rerun it? | `pip install -r requirements.txt` then `python run_pipeline.py` in `pipeline/`; compare with `results/run_manifest.json` |
| Could the still-off genes be stress? | Partly. Stress-hormone genes stay up, and the original authors say the same. A handled-but-sleeping control would separate them |
| What next? | Use the single-nucleus data in GSE211088 to see which brain cell types carry the still-off genes |

## On the day

- [ ] Open `deck/index.html` and press F; check the notes with N on your own screen first
- [ ] If showing the live site: `npm --prefix web run dev`, open http://localhost:3000, load it once
- [ ] Keep `Unsleep-slides.pdf` on a USB stick as a backup
