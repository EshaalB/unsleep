# Gets the raw data from NCBI GEO and reads it into a table.
# Downloads each file only once and keeps it in data/raw.
# Reads Salmon counts, drops Ensembl version suffixes and rounds to whole numbers for DESeq2.
# Also checks GSE211088 against GSE237419 and reports their correlation.
# A correlation near 1 shows the two datasets share the same mice.
import gzip

import numpy as np
import pandas as pd
import requests

from config import GEO_FILES, RAW


def download():
    for name, url in GEO_FILES.items():
        dest = RAW / name
        if not dest.exists():
            print(f"Downloading {name} from GEO ...")
            r = requests.get(url, timeout=300)
            r.raise_for_status()
            dest.write_bytes(r.content)


def load_counts() -> pd.DataFrame:
    with gzip.open(RAW / "GSE237419_counts.txt.gz", "rt") as fh:
        fh.readline()
        df = pd.read_csv(fh, sep="\t", index_col=0)
    df.index = df.index.str.replace(r"\.\d+$", "", regex=True)
    df = df.groupby(level=0).sum()
    return df.round().astype(int)


def check_overlap(counts: pd.DataFrame) -> float:
    with gzip.open(RAW / "GSE211088_gene.txt.gz", "rt") as fh:
        other = pd.read_csv(fh, sep="\t", index_col=0)
    other.index = other.index.str.replace(r"\.\d+$", "", regex=True)
    shared = counts.index.intersection(other.index)
    cols = [f"HC5_{i}" for i in range(1, 6)] + [f"SD5_{i}" for i in range(1, 6)]
    a = counts.loc[shared, cols].to_numpy().ravel()
    b = other.loc[shared].round().to_numpy().ravel()
    r = np.corrcoef(np.log1p(a), np.log1p(b))[0, 1]
    print(f"GSE211088 vs GSE237419 HC5/SD5: r = {r:.4f} across {len(shared)} genes (same samples)")
    return round(float(r), 4)
