# Unsleep redesign: research and plan (for review)

## 1. References gathered

These were found through search listings. Principles were taken from what each page describes; none of these sites were copied.

### Awwwards
| Site | What to learn from it |
|---|---|
| [Bright Biotech](https://www.awwwards.com/sites/bright-biotech) (Site of the Day, Jul 2025) and its [scrolling story](https://www.awwwards.com/inspiration/homepage-interactive-scrolling-story-bright-biotech); studio write-up: [Lyon & Lyon](https://www.lyonandlyon.co.uk/blog/bright-biotech-wins-awwwards-site-of-the-day) | A complex biology company explained by scrolling "from the basics to the big picture"; two-colour palette |
| [MicrobeXplorer](https://www.awwwards.com/inspiration/engaging-education-microbexplorer) | Interactive, explorable biology for education |
| [Glyphic Biotechnologies](https://www.awwwards.com/glyphic-biotechnologies.html) | Storytelling as the core of a science site |
| [1910 Genetics](https://www.awwwards.com/inspiration/desktop-1910-genetics) | A storytelling timeline for genetics |
| [The Frontier Within](https://www.awwwards.com/sites/the-frontier-within) | Immersive inner-body health story (Site of the Month) |
| [Inside neurological disease](https://www.awwwards.com/inspiration/desktop-inside-neurological-disease) | A brain topic presented visually |

### Behance and Dribbble
| Project | What to learn from it |
|---|---|
| [NASA GeneLab (Behance)](https://www.behance.net/gallery/20165149/Nasa-GeneLab) | Visual language for DNA, RNA and molecular signalling |
| [Nucleus Full Site (Dribbble)](https://dribbble.com/shots/16145463-Nucleus-Full-Site) | A genomics product explained to ordinary people |
| [Biotech website animation (Dribbble)](https://dribbble.com/shots/21281292-Animation-for-the-Biotech-Website-Concept) | Motion used to explain sequencing |
| [Universal DX landing animation (Dribbble)](https://dribbble.com/shots/23186603-Universal-DX-Biotech-Landing-Animation) | Calm, slow biotech motion |
| [Pixel Anatomy Studio (Dribbble)](https://dribbble.com/PixelAnatomyStudio) | Gene-regulation and epigenome website concepts |

### Science storytelling (articles and awards)
| Source | What to learn from it |
|---|---|
| [Sleep Across the Lifespan](https://informationisbeautifulawards.com/showcase/7295-sleep-across-the-lifespan) (Information is Beautiful Awards) | A sleep data story that gives detail instead of one summary statistic |
| [Learn.Genetics: transcription and translation](https://learn.genetics.utah.edu/content/basics/txtl) and its gene-control knob | Turning a knob to change gene expression is the clearest lay metaphor available |
| [Distill: Communicating with interactive articles](https://distill.pub/2020/communicating-with-interactive-articles/) | Evidence on when interaction helps understanding, and step-based vs scroll-based graphics |
| [Shorthand: 12 examples of science communication](https://shorthand.com/the-craft/12-examples-of-stunning-science-comms/) and [An introduction to scrollytelling (Medium)](https://medium.com/@Shorthand/an-introduction-to-scrollytelling-5c19c3935c48) | Immersive science stories pair one visual with short text |
| [Maglr scrollytelling examples](https://www.maglr.com/blog/best-scrollytelling-examples) (includes *If the Moon Were Only 1 Pixel*, Webby winner) | A single strong metaphor carries the whole piece |
| [Flourish: what great scrollytelling looks like](https://flourish.studio/blog/scrollytelling-examples/) | One insight per step; the chart stays put |

### Principles taken
1. **Start from the reader's life, not the data.** Everything begins with "you stayed up late".
2. **One strong metaphor for the whole story.** Each gene is a star; the brain is a night sky.
3. **Teach the chart before showing it.** At the end, the metaphor is revealed as the real scientific chart.
4. **Name genes by their job.** "Sleep pressure gauge", not *Homer1*; the symbol is secondary.
5. **Let the reader cause the change.** You hold a button to stay awake and drag to sleep.
6. **Step-based, one insight at a time.** Short text beside a fixed visual.

## 2. Proposed story: "A night in the brain"

| Chapter | What you see | What you do | What you learn |
|---|---|---|---|
| 1. Lights out | 16,624 genes as a calm night sky; each star is a real gene | Hold "Stay awake": a rolling clock counts hours | Genes leave their places the longer you stay up |
| 2. What is a star? | One star grows into a dimmer switch | Turn the knob and watch the gene's messages increase | A gene can be turned up or down (expression) |
| 3. A fair test | Two mice, two clocks showing the same time | Toggle awake or asleep | Why controls must be sampled at the same clock time |
| 4. One lost night | 5,110 stars displaced; the count rolls up | Hover a cluster to see its job | About a third of genes change |
| 5. Catch-up sleep | Stars drift home | Drag a sleep slider from 0 to 2 h | 1,866 come home; 2,187 don't |
| 6. Who stays awake | Constellations named by job: protein repair, stress, cholesterol, power plants | Tap a constellation | What sleep repairs and what it doesn't |
| 7. The reveal | The sky reshapes into the real volcano plot, with axes labelled | Toggle sky / chart | How scientists read this, for the teacher |
| 8. What it means for you | Three honest takeaways and the limits | None | No overclaiming |
| 9. Explore | Search any gene; results animate in | Search, open a gene | Every gene's story, every mouse's value |

"How it works" stays as the scientists' page.

## 3. React Bits: what fits and what doesn't

React Bits is animation and UI only; it has no charts. The data visuals stay custom, drawn with D3 on Canvas. The licence (MIT + Commons Clause) allows use inside a website.

| Use | Component | Why it fits |
|---|---|---|
| Hours awake clock | Counter | Rolling digits that feel real, not a static number |
| Big numbers (5,110, 1,866) | CountUp | Makes the reader feel the size once, when the number appears |
| Gene symbol to plain job | DecryptedText | *Homer1* decodes into "sleep pressure gauge": the translation is the point |
| Sleep slider | ElasticSlider | Rubber-bands past the edge, which your motion rules ask for |
| Chapter navigation | Stepper | Slides in the direction of travel |
| Gene search results | AnimatedList | Results arrive in order, easy to scan |
| Key definitions | TrueFocus | Brings one word into focus and dims the rest |
| Scroller edges | GradualBlur | Fades the edges of scrollers, which your rules ask for |
| Chapter titles (once) | SplitText or BlurText | One entrance per title, not on every scroll |

**Not used, because they break your rules:** glow and spotlight cards, cursor-following effects, looping backgrounds (Aurora, Galaxy, Particles), sparkles (ClickSpark), and scroll-triggered fades on every section. The night sky is not a decorative background: every star is a real gene from the data.

## 4. Decisions needed before building
1. Approve the "night sky of genes" metaphor and the nine chapters.
2. Approve the React Bits shortlist.
3. "Hold to stay awake" interaction: keep it, or use a simple play button?
4. Plain names for gene groups ("protein repair crew", "stress responders", "cholesterol builders", "power-plant builders", "activity alarms"): acceptable?
