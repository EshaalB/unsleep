# Builds the five gene "teams" the website draws as constellations in the night sky.
# Each team is one enriched pathway from the analysis, given a plain name for non-scientists.
# Members are exactly the genes g:Profiler reports in that pathway, never hand-picked.
# A team is drawn from one fate and direction, for example still-off genes that went up.
# Results are cached so reruns give the same members even if the service updates.
import hashlib
import json

import numpy as np
import pandas as pd

from config import CACHE
from gprofiler import post

TEAMS = [
    {"id": "repair", "name": "Protein repair crew", "plain": "Fold and fix proteins in the cell's protein factory",
     "fate": "persistent", "sign": 1, "source": "KEGG", "term": "Protein processing in endoplasmic reticulum"},
    {"id": "stress", "name": "Stress responders", "plain": "React to stress hormones",
     "fate": "persistent", "sign": 1, "source": "GO:BP", "term": "response to steroid hormone"},
    {"id": "cholesterol", "name": "Cholesterol builders", "plain": "Make cholesterol for cell membranes",
     "fate": "persistent", "sign": -1, "source": "REAC", "term": "Cholesterol biosynthesis"},
    {"id": "packing", "name": "DNA packers", "plain": "Fold and unfold DNA so genes can be read",
     "fate": "rescued", "sign": 1, "source": "GO:BP", "term": "chromatin remodeling"},
    {"id": "power", "name": "Power-plant builders", "plain": "Build parts of mitochondria, the cell's power supply",
     "fate": "recovery", "sign": 1, "source": "REAC", "term": "Mitochondrial translation"},
]


def members(genes: list[str], background: list[str], source: str, term: str) -> dict:
    key = hashlib.md5((source + term + "|".join(sorted(genes))).encode()).hexdigest()[:12]
    cache = CACHE / f"team_{key}.json"
    if cache.exists():
        return json.loads(cache.read_text())
    body = post("gost/profile", {
        "organism": "mmusculus", "query": genes, "sources": [source], "user_threshold": 0.05,
        "significance_threshold_method": "fdr", "domain_scope": "custom", "background": background,
        "no_evidences": False,
    }, full=True)
    hit = next((r for r in body["result"] if r["name"] == term), None)
    if hit is None:
        raise ValueError(f"Pathway '{term}' is not enriched in this gene set")
    meta = body["meta"]["genes_metadata"]["query"]["query_1"]
    symbol = {e: s for s, ids in meta["mapping"].items() for e in ids}
    found = sorted({symbol[e] for e, ev in zip(meta["ensgs"], hit["intersections"]) if ev})
    out = {"p": float(f"{hit['p_value']:.3g}"), "size": hit["term_size"], "genes": found}
    cache.write_text(json.dumps(out))
    return out


def build(table: pd.DataFrame) -> list[dict]:
    background = table.loc[table.sd5_padj.notna(), "name"].tolist()
    teams = []
    for t in TEAMS:
        col = "rs2_lfc" if t["fate"] == "recovery" else "sd5_lfc"
        genes = table[(table.early == t["fate"]) & (np.sign(table[col]) == t["sign"])]["name"].tolist()
        m = members(genes, background, t["source"], t["term"])
        teams.append({**t, **m})
        print(f"team {t['id']}: {len(m['genes'])} genes, p = {m['p']}")
    return teams
