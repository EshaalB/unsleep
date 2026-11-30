# Differential expression with PyDESeq2, one model per lab.
# Filters out genes with too few reads, fits design ~group and runs Wald tests.
# Each contrast compares a treated group with controls sampled at the same clock time.
# Also computes variance-stabilised values used to plot individual mice.
# Results are cached per lab, so delete data/cache to recompute from scratch.
import pandas as pd
from pydeseq2.dds import DeseqDataSet
from pydeseq2.default_inference import DefaultInference
from pydeseq2.ds import DeseqStats

from config import ALPHA, CACHE, CONTRASTS, MIN_COUNT, MIN_SAMPLES


def run_block(counts: pd.DataFrame, block: str, groups: list[str]) -> dict:
    cache = CACHE / f"de_{block}.pkl"
    if cache.exists():
        return pd.read_pickle(cache)

    samples = [c for c in counts.columns if c.rsplit("_", 1)[0] in groups]
    sub = counts[samples]
    keep = (sub >= MIN_COUNT).sum(axis=1) >= MIN_SAMPLES
    sub = sub[keep]
    meta = pd.DataFrame({"group": [s.rsplit("_", 1)[0] for s in samples]}, index=samples)
    print(f"[{block}] {len(samples)} samples, {keep.sum()} / {len(keep)} genes pass filter")

    inf = DefaultInference(n_cpus=8)
    dds = DeseqDataSet(counts=sub.T, metadata=meta, design="~group", inference=inf, quiet=True)
    dds.deseq2()
    dds.vst(use_design=False)

    results = {}
    for cid, b, treated, control, _ in CONTRASTS:
        if b != block:
            continue
        ds = DeseqStats(dds, contrast=["group", treated, control], alpha=ALPHA, inference=inf, quiet=True)
        ds.summary()
        results[cid] = ds.results_df[["baseMean", "log2FoldChange", "lfcSE", "pvalue", "padj"]]

    vst = pd.DataFrame(dds.layers["vst_counts"], index=dds.obs_names, columns=dds.var_names).T
    out = {"results": results, "vst": vst, "meta": meta}
    pd.to_pickle(out, cache)
    return out


def combine(blocks: dict) -> pd.DataFrame:
    genes = sorted(set().union(*[set(b["vst"].index) for b in blocks.values()]))
    table = pd.DataFrame(index=genes)
    for cid, block, *_ in CONTRASTS:
        res = blocks[block]["results"][cid]
        table[f"{cid}_lfc"] = res["log2FoldChange"]
        table[f"{cid}_padj"] = res["padj"]
        table[f"{cid}_base"] = res["baseMean"]
    return table
