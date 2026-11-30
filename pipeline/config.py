# Settings shared by every step of the pipeline.
# Folder locations, significance thresholds and the data files to download from GEO.
# The study design: two labs sequenced separately, each with time-matched control mice.
# Each comparison pairs a treated group with controls sampled at the same clock time.
# Changing a value here changes every downstream result, so the run manifest records them.
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "data" / "raw"
CACHE = ROOT / "data" / "cache"
RESULTS = ROOT / "results"
WEB_DATA = ROOT.parent / "web" / "public" / "data"
for d in (RAW, CACHE, RESULTS, WEB_DATA, WEB_DATA / "genes"):
    d.mkdir(parents=True, exist_ok=True)

ALPHA = 0.05
MIN_COUNT = 10
MIN_SAMPLES = 3
N_SHARDS = 64
GPROFILER = "https://biit.cs.ut.ee/gprofiler/api"

BLOCKS = {
    "pfc": ["HC5", "SD5", "HC7", "RS2"],
    "ctx": ["HC3", "SD3", "HC6", "SD6", "HC12", "RS6"],
}

CONTRASTS = [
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
    "GSE211088_gene.txt.gz": "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE211nnn/GSE211088/suppl/GSE211088_RNAseq_gene.txt.gz",
}
