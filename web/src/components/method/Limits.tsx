// What this analysis cannot tell you, followed by the studies it builds on.
// Each limit is one plain sentence about the data or the method.
// References are the published sources for the data and for the background facts used.
// Journal names are in italics, the only place italics appear.
// Kept as simple lists on hairlines.
const LIMITS = [
  "Mice only, and only males. People share most of these genes, but not necessarily the same response",
  "The 2 h and 6 h recovery results come from different labs and brain areas, so they are not a clean before and after",
  "No longer significant is not the same as back to normal, which is why the not sure yet group exists",
  "This analysis finds about a third of genes changed; the original paper reports about half, using a more advanced correction for hidden noise (RUVs)",
  "Gene activity is not protein or behaviour. These results show what changes, not what it causes",
];

const REFS = [
  { who: "Popescu A, et al. 2025", what: "Transcriptional dynamics of sleep deprivation and subsequent recovery sleep in the male mouse cortex", where: "Physiological Genomics 57:431–445", note: "Source of the data (GSE237419)" },
  { who: "Ford K, et al. 2024", what: "A global transcriptional atlas of the effect of acute sleep deprivation in the mouse frontal cortex", where: "iScience 27:110752", note: "GSE211088, checked and found to share samples" },
  { who: "Cirelli C, Gutierrez CM, Tononi G. 2004", what: "Extensive and divergent effects of sleep and wakefulness on brain gene expression", where: "Neuron 41:35–43", note: "Sleep and wake switch on different genes" },
  { who: "Naidoo N, et al. 2005", what: "Sleep deprivation induces the unfolded protein response in mouse cerebral cortex", where: "Journal of Neurochemistry 92:1150–1157", note: "Sleep loss stresses protein folding" },
  { who: "Maret S, et al. 2007", what: "Homer1a is a core brain molecular correlate of sleep loss", where: "PNAS 104:20090–20095", note: "Homer1 as the classic sleep-loss gene" },
  { who: "Mackiewicz M, et al. 2007", what: "Macromolecule biosynthesis: a key function of sleep", where: "Physiological Genomics 31:441–457", note: "Sleep supports building large molecules" },
  { who: "Muzellec B, et al. 2023", what: "PyDESeq2: a Python package for bulk RNA-seq differential expression analysis", where: "Bioinformatics 39:btad547", note: "Statistics" },
  { who: "Kolberg L, et al. 2023", what: "g:Profiler, interoperable web service for functional enrichment analysis", where: "Nucleic Acids Research 51:W207–W212", note: "Pathways and human genes" },
];

export function Limits() {
  return (
    <ul className="flex flex-col">
      {LIMITS.map((l) => <li key={l} className="border-t border-line py-3 text-base text-ink">{l}</li>)}
    </ul>
  );
}

export function References() {
  return (
    <ol className="flex flex-col">
      {REFS.map((r) => (
        <li key={r.what} className="grid gap-x-8 gap-y-1 border-t border-line py-3 text-sm md:grid-cols-[1fr_220px]">
          <span className="text-ink">{r.who}. {r.what}. <i className="text-muted">{r.where}</i></span>
          <span className="text-muted">{r.note}</span>
        </li>
      ))}
    </ol>
  );
}
