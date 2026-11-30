# Talks to the g:Profiler web service for gene names, human genes and pathways.
# annotate turns Ensembl IDs into symbols and descriptions and finds each gene's human version.
# enrich tests whether a gene list holds more of a GO, KEGG or Reactome group than chance.
# provenance records versions, input checksums and settings for the run manifest.
# Every answer is cached so reruns give the same result even if the service updates.
import hashlib
import json
import platform
from datetime import date
from importlib.metadata import version

import numpy as np
import pandas as pd
import requests

from config import ALPHA, CACHE, GEO_FILES, GPROFILER, MIN_COUNT, MIN_SAMPLES, RAW


def post(endpoint: str, payload: dict, full: bool = False):
    r = requests.post(f"{GPROFILER}/{endpoint}/", json=payload, timeout=300, headers={"User-Agent": "unsleep-pipeline"})
    r.raise_for_status()
    body = r.json()
    release = body.get("meta", {}).get("version")
    if release:
        (CACHE / "gprofiler_version.txt").write_text(release)
    return body if full else body["result"]


def annotate(ids: list[str]) -> pd.DataFrame:
    cache = CACHE / "annotation.pkl"
    if cache.exists():
        return pd.read_pickle(cache)
    rows = post("convert/convert", {"organism": "mmusculus", "query": ids, "target": "ENSG"})
    ann = pd.DataFrame(rows)[["incoming", "name", "description"]].drop_duplicates("incoming").set_index("incoming")
    ann["description"] = ann["description"].str.replace(r"\s*\[Source:.*\]$", "", regex=True)
    orth = pd.DataFrame(post("orth/orth", {"organism": "mmusculus", "target": "hsapiens", "query": ids}))
    orth = orth[orth["name"].notna() & (orth["name"] != "N/A")]
    ann["human"] = orth.groupby("incoming")["name"].first().reindex(ann.index)
    ann.loc[ann["name"].isin(["None", "N/A"]), "name"] = np.nan
    pd.to_pickle(ann, cache)
    return ann


def enrich(genes: list[str], background: list[str]) -> list[dict]:
    if len(genes) < 5:
        return []
    key = hashlib.md5(("v2|" + "|".join(sorted(genes)) + str(len(background))).encode()).hexdigest()[:12]
    cache = CACHE / f"gost_{key}.json"
    if cache.exists():
        return json.loads(cache.read_text())
    rows = post("gost/profile", {
        "organism": "mmusculus", "query": genes, "sources": ["GO:BP", "GO:CC", "GO:MF", "KEGG", "REAC"],
        "user_threshold": 0.05, "significance_threshold_method": "fdr",
        "domain_scope": "custom", "background": background, "no_evidences": True,
    })
    terms = [{"id": r["native"], "name": r["name"], "source": r["source"], "p": float(f"{r['p_value']:.3g}"),
              "size": r["term_size"], "hits": r["intersection_size"]} for r in rows if 10 <= r["term_size"] <= 1000]
    terms = sorted(terms, key=lambda t: t["p"])[:25]
    cache.write_text(json.dumps(terms))
    return terms


def enrich_all(table: pd.DataFrame) -> dict:
    background = table.loc[table.sd5_padj.notna(), "name"].tolist()
    out = {}
    for cls in ["rescued", "persistent", "recovery", "unclear"]:
        col = "rs2_lfc" if cls == "recovery" else "sd5_lfc"
        for direction, sign in [("down", -1), ("up", 1)]:
            sel = table[(table.early == cls) & (np.sign(table[col]) == sign)]
            out[f"{cls}_{direction}"] = {"n": len(sel), "terms": enrich(sel["name"].tolist(), background)}
    core = table[(table.early == "persistent") & (table.late == "persistent")]
    out["core_persistent"] = {"n": len(core), "terms": enrich(core["name"].tolist(), background)}
    bg_late = table.loc[table.sd6_padj.notna(), "name"].tolist()
    for direction, sign in [("down", -1), ("up", 1)]:
        sel = table[(table.late == "persistent") & (np.sign(table.sd6_lfc) == sign)]
        out[f"late_persistent_{direction}"] = {"n": len(sel), "terms": enrich(sel["name"].tolist(), bg_late)}
    for k, v in out.items():
        print(f"enrich {k}: {v['n']} genes, {len(v['terms'])} terms")
    return out


def provenance() -> dict:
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
