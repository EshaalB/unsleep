# Writes the results: the classified gene table and the files the website reads.
# classified_genes.csv lists every gene with fold changes, FDRs, fate and replication.
# genes.json is column-oriented and rounded so the site downloads under a megabyte.
# Per-gene detail goes into 64 shard files chosen by md5 of the symbol.
# summary.json holds counts, pathway results, findings and the run manifest.
import hashlib
import json
import math

import pandas as pd

from config import ALPHA, BLOCKS, CONTRASTS, GROUP_ORDER, N_SHARDS, RESULTS, WEB_DATA


def r(x, nd=3):
    return None if x is None or (isinstance(x, float) and math.isnan(x)) else round(float(x), nd)


def write_table(table: pd.DataFrame):
    cols = ["name", "human", "description", "early", "late", "replicated"] + [f"{c}_{k}" for c, *_ in CONTRASTS for k in ("lfc", "padj")]
    table[cols].rename_axis("ensembl").to_csv(RESULTS / "classified_genes.csv")


def write_web(table: pd.DataFrame, blocks: dict, extra: dict):
    t = table.loc[table.sort_values("sd5_padj", na_position="last").index]
    payload = {
        "symbol": t["name"].tolist(),
        "ensembl": t.index.tolist(),
        "human": [h if isinstance(h, str) else None for h in t["human"]],
        "replicated": [int(x) for x in t["replicated"]],
        "lfc": {c: [r(v, 4) for v in t[f"{c}_lfc"]] for c, *_ in CONTRASTS},
        "nlp": {c: [r(-math.log10(max(v, 1e-300)), 4) if not pd.isna(v) else None for v in t[f"{c}_padj"]] for c, *_ in CONTRASTS},
    }
    (WEB_DATA / "genes.json").write_text(json.dumps(payload, separators=(",", ":")))

    samples = {}
    for block in blocks.values():
        vst, meta = block["vst"], block["meta"]
        for g in meta["group"].unique():
            samples[g] = vst[meta.index[meta["group"] == g]]
    shards: dict[int, dict] = {i: {} for i in range(N_SHARDS)}
    for e, row in t.iterrows():
        sym = row["name"]
        shard = int(hashlib.md5(sym.upper().encode()).hexdigest(), 16) % N_SHARDS
        shards[shard][sym] = {
            "d": row["description"] if isinstance(row["description"], str) else "",
            "s": {g: [r(v, 2) for v in samples[g].loc[e]] if e in samples[g].index else [] for g in GROUP_ORDER},
        }
    for i, data in shards.items():
        (WEB_DATA / "genes" / f"{i}.json").write_text(json.dumps(data, separators=(",", ":")))

    summary = {
        "alpha": ALPHA,
        "contrasts": [{"id": c, "block": b, "treated": tr, "control": ct, "label": lab, **extra["degs"][c]} for c, b, tr, ct, lab in CONTRASTS],
        "groups": {g: int((blocks["pfc" if g in BLOCKS["pfc"] else "ctx"]["meta"]["group"] == g).sum()) for g in GROUP_ORDER},
        "early": table["early"].value_counts().to_dict(),
        "late": table["late"].value_counts().to_dict(),
        "replicated": int(table.replicated.sum()),
        "nGenes": len(table),
        "enrichment": extra["enrichment"],
        "shards": N_SHARDS,
        "gse211088_overlap_r": extra["overlap_r"],
        "findings": extra["findings"],
        "teams": extra["teams"],
        "provenance": extra["provenance"],
    }
    (WEB_DATA / "summary.json").write_text(json.dumps(summary, indent=1))
    (RESULTS / "run_manifest.json").write_text(json.dumps(extra["provenance"], indent=1))
    print("Wrote", WEB_DATA)
