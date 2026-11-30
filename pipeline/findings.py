# Sorts genes into fates and computes the headline findings shown on the site.
# A gene is rescued only if recovery shows no significant change and its fold change at least halved.
# The same rules run in the browser (web/src/lib/classify.ts) so both give identical counts.
# Findings cover the dose effect, agreement between labs, recovery rates and effect size.
# Tests used: Fisher's exact test and the Mann-Whitney U test from SciPy.
import math

import numpy as np
import pandas as pd
from scipy.stats import fisher_exact, mannwhitneyu

from config import ALPHA, CONTRASTS

DISRUPTED = ["rescued", "unclear", "persistent", "overshoot"]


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


def label(table: pd.DataFrame) -> pd.DataFrame:
    table["early"] = [classify(r.sd5_lfc, r.sd5_padj, r.rs2_lfc, r.rs2_padj) for r in table.itertuples()]
    table["late"] = [classify(r.sd6_lfc, r.sd6_padj, r.rs6_lfc, r.rs6_padj) for r in table.itertuples()]
    table["replicated"] = (table.sd5_padj < ALPHA) & (table.sd6_padj < ALPHA) & (np.sign(table.sd5_lfc) == np.sign(table.sd6_lfc))
    print("early classes", table["early"].value_counts().to_dict())
    print("late classes", table["late"].value_counts().to_dict())
    print("replicated across labs", int(table.replicated.sum()))
    return table


def deg_counts(table: pd.DataFrame) -> dict:
    out = {}
    for cid, *_ in CONTRASTS:
        sig = table[f"{cid}_padj"] < ALPHA
        lfc = table[f"{cid}_lfc"]
        out[cid] = {"tested": int(table[f"{cid}_padj"].notna().sum()), "sig": int(sig.sum()), "up": int((sig & (lfc > 0)).sum()),
                    "down": int((sig & (lfc < 0)).sum()), "sig_lfc1": int((sig & (lfc.abs() >= 1)).sum())}
        print(cid, out[cid])
    return out


def pct(x) -> float:
    return round(float(x * 100), 1)


def compute(t: pd.DataFrame) -> dict:
    out: dict = {}
    out["dose"] = [{"id": c, "hours": h, "pct": pct((t[f"{c}_padj"] < ALPHA).sum() / t[f"{c}_padj"].notna().sum())}
                   for c, h in [("sd3", 3), ("sd5", 5), ("sd6", 6)]]
    both = t.sd5_padj.notna() & t.sd6_padj.notna()
    a, b = (t.sd5_padj < ALPHA)[both], (t.sd6_padj < ALPHA)[both]
    odds, p = fisher_exact(pd.crosstab(a, b).values)
    m = both & (t.sd5_padj < ALPHA) & (t.sd6_padj < ALPHA)
    out["replication"] = {"n": int(t.replicated.sum()), "of": int(a.sum()), "odds": round(float(odds), 2), "p": float(f"{p:.1e}"),
                          "sameDirection": pct((np.sign(t.sd5_lfc[m]) == np.sign(t.sd6_lfc[m])).mean())}
    for key in ("early", "late"):
        d = t[key][t[key].isin(DISRUPTED)]
        out[f"recovery_{key}"] = {"n": int(len(d)), **{k: pct(v) for k, v in d.value_counts(normalize=True).items()}}
    d = t[t.early.isin(DISRUPTED)]
    bins = []
    for lo, hi, name in [(0, 0.25, "< 1.2x"), (0.25, 0.5, "1.2-1.4x"), (0.5, 1, "1.4-2x"), (1, 99, "> 2x")]:
        bb = d[(d.sd5_lfc.abs() >= lo) & (d.sd5_lfc.abs() < hi)]
        bins.append({"label": name, "n": int(len(bb)), "persistent": pct((bb.early == "persistent").mean()), "rescued": pct((bb.early == "rescued").mean())})
    rp = t[t.early.isin(["rescued", "persistent"])]
    rescued, persistent = rp[rp.early == "rescued"].sd5_lfc.abs(), rp[rp.early == "persistent"].sd5_lfc.abs()
    mw = mannwhitneyu(rescued, persistent)
    o2, p2 = fisher_exact(pd.crosstab(np.sign(rp.sd5_lfc), rp.early).values)
    out["effect_size"] = {"bins": bins, "p": float(f"{mw.pvalue:.1e}"), "medianRescued": round(float(rescued.median()), 3),
                          "medianPersistent": round(float(persistent.median()), 3)}
    out["direction"] = {"downPersistent": pct((d[d.sd5_lfc < 0].early == "persistent").mean()),
                        "upPersistent": pct((d[d.sd5_lfc > 0].early == "persistent").mean()), "odds": round(float(o2), 2), "p": float(f"{p2:.1e}")}
    core = t[(t.early == "persistent") & (t.late == "persistent")].sort_values("sd5_padj")
    out["core_persistent"] = {"n": int(len(core)), "top": core["name"].head(12).tolist()}
    return out
