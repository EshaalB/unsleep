"""
Unsleep analysis pipeline.

Raw GEO counts -> DESeq2 (PyDESeq2) -> gene classification -> GO/KEGG enrichment
-> static JSON for the web app.

Run from the pipeline/ folder:
    .venv/Scripts/python run_pipeline.py

Every expensive step is cached in data/cache/, so delete that folder to recompute.
"""
from __future__ import annotations

import gzip
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd
import requests
from pydeseq2.dds import DeseqDataSet
from pydeseq2.default_inference import DefaultInference
from pydeseq2.ds import DeseqStats

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "data" / "raw"
CACHE = ROOT / "data" / "cache"
RESULTS = ROOT / "results"
WEB_DATA = ROOT.parent / "web" / "public" / "data"
for d in (CACHE, RESULTS, WEB_DATA, WEB_DATA / "genes"):
    d.mkdir(parents=True, exist_ok=True)

ALPHA = 0.05          # FDR cutoff
MIN_COUNT = 10        # low-count filter: >= MIN_COUNT reads ...
MIN_SAMPLES = 3       # ... in at least this many samples (smallest group size)
N_SHARDS = 64
GPROFILER = "https://biit.cs.ut.ee/gprofiler/api"

# ---------------------------------------------------------------------------
# Study design.
# GSE237419 combines two independent experiments that were sequenced separately,
# so each one gets its own DESeq2 model (never compare across batches).
#   PFC block    (Peixoto lab, GSE113754 + unpublished): HC5, SD5, HC7, RS2
#   Cortex block (third-party lab, GSE140345):           HC3, SD3, HC6, SD6, HC12, RS6
# HC = home-cage control killed at the same clock time as the matching treatment,
# so every comparison is circadian-matched.
# ---------------------------------------------------------------------------
BLOCKS = {
    "pfc": ["HC5", "SD5", "HC7", "RS2"],
    "ctx": ["HC3", "SD3", "HC6", "SD6", "HC12", "RS6"],
}
CONTRASTS = [
    # id,      block, treated, control, label
    ("sd3", "ctx", "SD3", "HC3", "3 h sleep loss (cortex)"),
    ("sd5", "pfc", "SD5", "HC5", "5 h sleep loss (prefrontal)"),
    ("sd6", "ctx", "SD6", "HC6", "6 h sleep loss (cortex)"),
    ("rs2", "pfc", "RS2", "HC7", "5 h loss + 2 h recovery sleep (prefrontal)"),
    ("rs6", "ctx", "RS6", "HC12", "6 h loss + 6 h recovery sleep (cortex)"),
]
GROUP_ORDER = ["HC3", "SD3", "HC5", "SD5", "HC6", "SD6", "HC7", "RS2", "HC12", "RS6"]


GEO_FILES = {
    "GSE237419_counts.txt.gz": "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE237nnn/GSE237419/suppl/"
                               "GSE237419_gse_HCSDRS_WT_SleepIntegration_salmon.txt.gz",
    # Only used to show that its bulk samples are the same animals as GSE237419's HC5/SD5 groups.
    "GSE211088_gene.txt.gz": "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE211nnn/GSE211088/suppl/GSE211088_RNAseq_gene.txt.gz",
}


def download():
    RAW.mkdir(parents=True, exist_ok=True)
    for name, url in GEO_FILES.items():
        dest = RAW / name
        if not dest.exists():
            print(f"Downloading {name} from GEO ...")
            r = requests.get(url, timeout=300)
            r.raise_for_status()
            dest.write_bytes(r.content)


def check_overlap(counts: pd.DataFrame):
    """GSE211088's bulk RNA-seq turns out to be the same 10 animals as GSE237419's HC5/SD5."""
    with gzip.open(RAW / "GSE211088_gene.txt.gz", "rt") as fh:
        other = pd.read_csv(fh, sep="	", index_col=0)
    other.index = other.index.str.replace(r"\.\d+$", "", regex=True)
    shared = counts.index.intersection(other.index)
    a = counts.loc[shared, [f"HC5_{i}" for i in range(1, 6)] + [f"SD5_{i}" for i in range(1, 6)]].to_numpy().ravel()
    b = other.loc[shared].round().to_numpy().ravel()
    r = np.corrcoef(np.log1p(a), np.log1p(b))[0, 1]
    print(f"GSE211088 vs GSE237419 HC5/SD5: r = {r:.4f} across {len(shared)} genes (same samples)")
    return round(float(r), 4)


def load_counts() -> pd.DataFrame:
    with gzip.open(RAW / "GSE237419_counts.txt.gz", "rt") as fh:
        fh.readline()  # first line holds GSM ids, second holds sample names
        df = pd.read_csv(fh, sep="\t", index_col=0)
    df.index = df.index.str.replace(r"\.\d+$", "", regex=True)  # drop Ensembl version
    df = df.groupby(level=0).sum()
    # Salmon gives estimated (fractional) counts; DESeq2 needs integers.
    return df.round().astype(int)


def run_block(counts: pd.DataFrame, block: str, groups: list[str]):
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


# ---------------------------------------------------------------------------
# Annotation via g:Profiler (Ensembl ID -> symbol/description, mouse -> human ortholog)
# ---------------------------------------------------------------------------
def gprofiler_post(endpoint: str, payload: dict) -> list[dict]:
    r = requests.post(f"{GPROFILER}/{endpoint}/", json=payload, timeout=300,
                      headers={"User-Agent": "unsleep-pipeline"})
    r.raise_for_status()
    body = r.json()
    # remember which Ensembl/GO release g:Profiler answered from (provenance)
    version = body.get("meta", {}).get("version")
    if version:
        (CACHE / "gprofiler_version.txt").write_text(version)
    return body["result"]


def provenance() -> dict:
    """Everything needed to reproduce (or audit) this exact run."""
    import platform
    from datetime import date
    from importlib.metadata import version

    gp = CACHE / "gprofiler_version.txt"
    return {
        "date": date.today().isoformat(),
        "python": platform.python_version(),
        "packages": {p: version(p) for p in ["pydeseq2", "anndata", "numpy", "pandas", "scipy", "scikit-learn"]},
        "inputs": {name: hashlib.md5((RAW / name).read_bytes()).hexdigest() for name in GEO_FILES},
        "gprofiler": gp.read_text() if gp.exists() else "unknown",
        "parameters": {"alpha": ALPHA, "min_count": MIN_COUNT, "min_samples": MIN_SAMPLES,
                       "design": "~group, fit per batch", "test": "Wald, Benjamini-Hochberg",
                       "rescue_rule": "padj_RS >= alpha and |LFC_RS| <= 0.5*|LFC_SD|",
                       "enrichment": "g:GOSt ORA, GO:BP/CC/MF + KEGG + Reactome, custom background, BH-FDR, term size 10-1000"},
    }


def annotate(ids: list[str]) -> pd.DataFrame:
    cache = CACHE / "annotation.pkl"
    if cache.exists():
        return pd.read_pickle(cache)
    rows = gprofiler_post("convert/convert", {"organism": "mmusculus", "query": ids, "target": "ENSG"})
    ann = (pd.DataFrame(rows)[["incoming", "name", "description"]]
           .drop_duplicates("incoming").set_index("incoming"))
    ann["description"] = ann["description"].str.replace(r"\s*\[Source:.*\]$", "", regex=True)
    orth = gprofiler_post("orth/orth", {"organism": "mmusculus", "target": "hsapiens", "query": ids})
    orth = pd.DataFrame(orth)
    orth = orth[orth["name"].notna() & (orth["name"] != "N/A")]
    human = orth.groupby("incoming")["name"].first()
    ann["human"] = human.reindex(ann.index)
    ann.loc[ann["name"].isin(["None", "N/A"]), "name"] = np.nan
    pd.to_pickle(ann, cache)
    return ann


# ---------------------------------------------------------------------------
# Classification. Same rules are re-implemented in web/src/lib/classify.ts so the
# threshold sliders in the app reclassify live.
#
# Disrupted by sleep loss : padj_SD < alpha and |LFC_SD| >= minLfc
# Still different after RS: padj_RS < alpha (fold cutoff deliberately NOT applied,
#                           so a gene only counts as "rescued" if recovery shows
#                           no significant difference at all - the cautious choice)
# Rescued    : disrupted, not different after RS, and moved at least halfway back
# Persistent : disrupted and still different after RS in the same direction
# Overshoot  : disrupted and different after RS in the opposite direction
# Recovery-only: not disrupted by sleep loss, but changed after recovery sleep
# Unclear    : disrupted, not significant after RS, but still > half the original change
# ---------------------------------------------------------------------------
def classify(lfc_sd, padj_sd, lfc_rs, padj_rs, min_lfc=0.0, alpha=ALPHA) -> str:
    def ok(x):
        return x is not None and not (isinstance(x, float) and math.isnan(x))
    if not (ok(lfc_sd) and ok(padj_sd) and ok(lfc_rs) and ok(padj_rs)):
        return "na"
    sd = padj_sd < alpha and abs(lfc_sd) >= min_lfc
    rs = padj_rs < alpha
    if sd and rs:
        return "persistent" if np.sign(lfc_sd) == np.sign(lfc_rs) else "overshoot"
    if sd:
        return "rescued" if abs(lfc_rs) <= 0.5 * abs(lfc_sd) else "unclear"
    if rs and abs(lfc_rs) >= min_lfc:
        return "recovery"
    return "unaffected"


def enrich(genes: list[str], background: list[str]) -> list[dict]:
    if len(genes) < 5:
        return []
    key = hashlib.md5(("v2|" + "|".join(sorted(genes)) + str(len(background))).encode()).hexdigest()[:12]
    cache = CACHE / f"gost_{key}.json"
    if cache.exists():
        return json.loads(cache.read_text())
    rows = gprofiler_post("gost/profile", {
        "organism": "mmusculus", "query": genes, "sources": ["GO:BP", "GO:CC", "GO:MF", "KEGG", "REAC"],
        "user_threshold": 0.05, "significance_threshold_method": "fdr",
        "domain_scope": "custom", "background": background, "no_evidences": True,
    })
    terms = [{
        "id": r["native"], "name": r["name"], "source": r["source"],
        "p": float(f"{r['p_value']:.3g}"), "size": r["term_size"], "hits": r["intersection_size"],
    } for r in rows if 10 <= r["term_size"] <= 1000]
    terms.sort(key=lambda t: t["p"])
    terms = terms[:25]
    cache.write_text(json.dumps(terms))
    return terms


def compute_findings(t: pd.DataFrame) -> dict:
    """Headline numbers that answer the three research questions (shown on the site)."""
    from scipy.stats import fisher_exact, mannwhitneyu

    out: dict = {}
    # RQ1a: does the effect grow with time awake?
    out["dose"] = [{"id": c, "hours": h, "pct": round(float((t[f"{c}_padj"] < ALPHA).sum() / t[f"{c}_padj"].notna().sum() * 100), 1)}
                   for c, h in [("sd3", 3), ("sd5", 5), ("sd6", 6)]]
    # RQ1b: is it reproducible across two labs?
    both = t.sd5_padj.notna() & t.sd6_padj.notna()
    a, b = (t.sd5_padj < ALPHA)[both], (t.sd6_padj < ALPHA)[both]
    odds, p = fisher_exact(pd.crosstab(a, b).values)
    m = both & (t.sd5_padj < ALPHA) & (t.sd6_padj < ALPHA)
    out["replication"] = {
        "n": int(t.replicated.sum()), "of": int(a.sum()), "odds": round(float(odds), 2), "p": float(f"{p:.1e}"),
        "sameDirection": round(float((np.sign(t.sd5_lfc[m]) == np.sign(t.sd6_lfc[m])).mean() * 100), 1),
    }
    # RQ2: what fraction of disrupted genes recover?
    dis = ["rescued", "unclear", "persistent", "overshoot"]
    for key in ("early", "late"):
        d = t[key][t[key].isin(dis)]
        out[f"recovery_{key}"] = {"n": int(len(d)), **{k: round(float(v * 100), 1) for k, v in d.value_counts(normalize=True).items()}}
    # RQ2b: are bigger changes harder to undo?
    d = t[t.early.isin(dis)]
    bins = []
    for lo, hi, label in [(0, 0.25, "< 1.2x"), (0.25, 0.5, "1.2-1.4x"), (0.5, 1, "1.4-2x"), (1, 99, "> 2x")]:
        bb = d[(d.sd5_lfc.abs() >= lo) & (d.sd5_lfc.abs() < hi)]
        bins.append({"label": label, "n": int(len(bb)), "persistent": round(float((bb.early == "persistent").mean() * 100), 1),
                     "rescued": round(float((bb.early == "rescued").mean() * 100), 1)})
    rp = t[t.early.isin(["rescued", "persistent"])]
    mw = mannwhitneyu(rp[rp.early == "rescued"].sd5_lfc.abs(), rp[rp.early == "persistent"].sd5_lfc.abs())
    ct = pd.crosstab(np.sign(rp.sd5_lfc), rp.early)
    o2, p2 = fisher_exact(ct.values)
    out["effect_size"] = {
        "bins": bins, "p": float(f"{mw.pvalue:.1e}"),
        "medianRescued": round(float(rp[rp.early == "rescued"].sd5_lfc.abs().median()), 3),
        "medianPersistent": round(float(rp[rp.early == "persistent"].sd5_lfc.abs().median()), 3),
    }
    out["direction"] = {
        "downPersistent": round(float((d[d.sd5_lfc < 0].early == "persistent").mean() * 100), 1),
        "upPersistent": round(float((d[d.sd5_lfc > 0].early == "persistent").mean() * 100), 1),
        "odds": round(float(o2), 2), "p": float(f"{p2:.1e}"),
    }
    core = t[(t.early == "persistent") & (t.late == "persistent")].sort_values("sd5_padj")
    out["core_persistent"] = {"n": int(len(core)), "top": core["name"].head(12).tolist()}
    return out


def r2(x, nd=3):
    return None if x is None or (isinstance(x, float) and math.isnan(x)) else round(float(x), nd)


def main():
    download()
    counts = load_counts()
    overlap_r = check_overlap(counts)
    print(f"Loaded {counts.shape[0]} genes x {counts.shape[1]} samples")

    blocks = {b: run_block(counts, b, g) for b, g in BLOCKS.items()}

    # Combine all contrasts into one gene table
    genes = sorted(set().union(*[set(b["vst"].index) for b in blocks.values()]))
    table = pd.DataFrame(index=genes)
    for cid, block, *_ in CONTRASTS:
        res = blocks[block]["results"][cid]
        table[f"{cid}_lfc"] = res["log2FoldChange"]
        table[f"{cid}_padj"] = res["padj"]
        table[f"{cid}_base"] = res["baseMean"]

    ann = annotate(genes)
    table = table.join(ann)
    table["name"] = table["name"].fillna(pd.Series(table.index, index=table.index))
    table = table[~table["name"].str.startswith("Gm")]  # drop unnamed predicted genes
    print(f"{len(table)} annotated, expressed genes")

    # Classify: primary = PFC, 2 h recovery. Late = cortex, 6 h recovery.
    table["early"] = [classify(r.sd5_lfc, r.sd5_padj, r.rs2_lfc, r.rs2_padj) for r in table.itertuples()]
    table["late"] = [classify(r.sd6_lfc, r.sd6_padj, r.rs6_lfc, r.rs6_padj) for r in table.itertuples()]
    rep = ((table.sd5_padj < ALPHA) & (table.sd6_padj < ALPHA)
           & (np.sign(table.sd5_lfc) == np.sign(table.sd6_lfc)))
    table["replicated"] = rep

    # DEG counts per contrast (for comparison with the paper)
    deg_counts = {}
    for cid, *_ in CONTRASTS:
        sig = table[f"{cid}_padj"] < ALPHA
        tested = table[f"{cid}_padj"].notna()
        deg_counts[cid] = {
            "tested": int(tested.sum()), "sig": int(sig.sum()),
            "up": int((sig & (table[f"{cid}_lfc"] > 0)).sum()),
            "down": int((sig & (table[f"{cid}_lfc"] < 0)).sum()),
            "sig_lfc1": int((sig & (table[f"{cid}_lfc"].abs() >= 1)).sum()),
        }
        print(cid, deg_counts[cid])
    print("early classes", table["early"].value_counts().to_dict())
    print("late classes", table["late"].value_counts().to_dict())
    print("replicated across labs", int(rep.sum()))

    findings = compute_findings(table)
    print("findings", json.dumps(findings)[:400])

    # Enrichment per class & direction (background = all expressed, tested genes)
    background = table.loc[table.sd5_padj.notna(), "name"].tolist()
    enrichment = {}
    for cls in ["rescued", "persistent", "recovery", "unclear"]:
        for direction, sign in [("down", -1), ("up", 1)]:
            col = "rs2_lfc" if cls == "recovery" else "sd5_lfc"
            sel = table[(table.early == cls) & (np.sign(table[col]) == sign)]
            enrichment[f"{cls}_{direction}"] = {"n": len(sel), "terms": enrich(sel["name"].tolist(), background)}
            print(f"enrich {cls}_{direction}: {len(sel)} genes, {len(enrichment[f'{cls}_{direction}']['terms'])} terms")
    bg_late = table.loc[table.sd6_padj.notna(), "name"].tolist()
    core = table[(table.early == "persistent") & (table.late == "persistent")]
    enrichment["core_persistent"] = {"n": len(core), "terms": enrich(core["name"].tolist(), background)}
    print(f"enrich core_persistent: {len(core)} genes, {len(enrichment['core_persistent']['terms'])} terms")
    for direction, sign in [("down", -1), ("up", 1)]:
        sel = table[(table.late == "persistent") & (np.sign(table.sd6_lfc) == sign)]
        enrichment[f"late_persistent_{direction}"] = {"n": len(sel), "terms": enrich(sel["name"].tolist(), bg_late)}
        print(f"enrich late_persistent_{direction}: {len(sel)} genes")

    # ---------------- deliverable: classified gene table ----------------
    out_cols = ["name", "human", "description", "early", "late", "replicated"] + \
        [f"{c}_{k}" for c, *_ in CONTRASTS for k in ("lfc", "padj")]
    table[out_cols].rename_axis("ensembl").to_csv(RESULTS / "classified_genes.csv")

    # ---------------- web export ----------------
    # Group means of VST expression (log2-like scale) for heatmap / trajectory
    means = {}
    sample_vals = {}
    for block in blocks.values():
        vst, meta = block["vst"], block["meta"]
        for g in meta["group"].unique():
            cols = meta.index[meta["group"] == g]
            means[g] = vst[cols].mean(axis=1)
            sample_vals[g] = vst[cols]

    order = table.sort_values("sd5_padj", na_position="last").index
    t = table.loc[order]
    payload = {
        "symbol": t["name"].tolist(),
        "ensembl": t.index.tolist(),
        "human": [h if isinstance(h, str) else None for h in t["human"]],
        "early": t["early"].tolist(),
        "late": t["late"].tolist(),
        "replicated": [int(x) for x in t["replicated"]],
        "lfc": {c: [r2(v, 4) for v in t[f"{c}_lfc"]] for c, *_ in CONTRASTS},
        # store -log10(padj) to keep the volcano y-axis ready and the file small
        # 4 decimals so genes right at FDR = 0.05 classify exactly like the Python side
        "nlp": {c: [r2(-math.log10(max(v, 1e-300)), 4) if not pd.isna(v) else None for v in t[f"{c}_padj"]]
                for c, *_ in CONTRASTS},
        "mean": {g: [r2(means[g].get(e, np.nan), 2) for e in t.index] for g in GROUP_ORDER},
    }
    (WEB_DATA / "genes.json").write_text(json.dumps(payload, separators=(",", ":")))

    # Per-gene detail shards (description + per-sample values), fetched on demand
    shards: dict[int, dict] = {i: {} for i in range(N_SHARDS)}
    for e, row in t.iterrows():
        sym = row["name"]
        shard = int(hashlib.md5(sym.upper().encode()).hexdigest(), 16) % N_SHARDS
        shards[shard][sym] = {
            "d": row["description"] if isinstance(row["description"], str) else "",
            "s": {g: [r2(v, 2) for v in sample_vals[g].loc[e]] if e in sample_vals[g].index else []
                  for g in GROUP_ORDER},
        }
    for i, data in shards.items():
        (WEB_DATA / "genes" / f"{i}.json").write_text(json.dumps(data, separators=(",", ":")))

    prov = provenance()
    summary = {
        "alpha": ALPHA,
        "contrasts": [{"id": c, "block": b, "treated": tr, "control": ct, "label": lab,
                       **deg_counts[c]} for c, b, tr, ct, lab in CONTRASTS],
        "groups": {g: int((blocks["pfc" if g in BLOCKS["pfc"] else "ctx"]["meta"]["group"] == g).sum())
                   for g in GROUP_ORDER},
        "early": table["early"].value_counts().to_dict(),
        "late": table["late"].value_counts().to_dict(),
        "replicated": int(rep.sum()),
        "nGenes": len(table),
        "enrichment": enrichment,
        "shards": N_SHARDS,
        "gse211088_overlap_r": overlap_r,
        "findings": findings,
        "provenance": prov,
    }
    (WEB_DATA / "summary.json").write_text(json.dumps(summary, indent=1))
    (RESULTS / "run_manifest.json").write_text(json.dumps(prov, indent=1))
    print("Wrote", WEB_DATA)


if __name__ == "__main__":
    main()
