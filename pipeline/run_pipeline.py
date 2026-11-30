# Unsleep analysis pipeline: raw GEO counts in, classified genes and website data out.
# Steps: download, DESeq2 per lab, annotation, fate sorting, findings, pathway enrichment, export.
# Run from the pipeline folder with: python run_pipeline.py
# Expensive steps are cached in data/cache; delete it to recompute everything from scratch.
# A rerun with the pinned requirements reproduces classified_genes.csv byte for byte.
import pandas as pd

import de
import export
import findings
import geo
import gprofiler
import teams
from config import BLOCKS


def main():
    geo.download()
    counts = geo.load_counts()
    overlap_r = geo.check_overlap(counts)
    print(f"Loaded {counts.shape[0]} genes x {counts.shape[1]} samples")

    blocks = {b: de.run_block(counts, b, g) for b, g in BLOCKS.items()}
    table = de.combine(blocks)
    table = table.join(gprofiler.annotate(table.index.tolist()))
    table["name"] = table["name"].fillna(pd.Series(table.index, index=table.index))
    table = table[~table["name"].str.startswith("Gm")]
    print(f"{len(table)} annotated, expressed genes")

    table = findings.label(table)
    degs = findings.deg_counts(table)
    result = findings.compute(table)
    enrichment = gprofiler.enrich_all(table)
    groups = teams.build(table)

    export.write_table(table)
    export.write_web(table, blocks, {"degs": degs, "findings": result, "enrichment": enrichment,
                                     "overlap_r": overlap_r, "teams": groups,
                                     "provenance": gprofiler.provenance()})


if __name__ == "__main__":
    main()
