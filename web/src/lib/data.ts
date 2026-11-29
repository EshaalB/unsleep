export const CONTRASTS = ["sd3", "sd5", "sd6", "rs2", "rs6"] as const;
export type ContrastId = (typeof CONTRASTS)[number];

export const GROUPS = ["HC3", "SD3", "HC5", "SD5", "HC6", "SD6", "HC7", "RS2", "HC12", "RS6"] as const;
export type GroupId = (typeof GROUPS)[number];

export const CONTRAST_META: Record<
  ContrastId,
  { short: string; plain: string; sci: string; region: "pfc" | "ctx"; hours: number; phase: "loss" | "recovery" }
> = {
  sd3: { short: "3 h awake", plain: "After 3 hours kept awake", sci: "SD3 vs HC3 · cortex", region: "ctx", hours: 3, phase: "loss" },
  sd5: { short: "5 h awake", plain: "After 5 hours kept awake", sci: "SD5 vs HC5 · prefrontal cortex", region: "pfc", hours: 5, phase: "loss" },
  sd6: { short: "6 h awake", plain: "After 6 hours kept awake", sci: "SD6 vs HC6 · cortex", region: "ctx", hours: 6, phase: "loss" },
  rs2: { short: "+2 h sleep", plain: "5 h awake, then 2 hours of catch-up sleep", sci: "RS2 vs HC7 · prefrontal cortex", region: "pfc", hours: 7, phase: "recovery" },
  rs6: { short: "+6 h sleep", plain: "6 h awake, then 6 hours of catch-up sleep", sci: "RS6 vs HC12 · cortex", region: "ctx", hours: 12, phase: "recovery" },
};

interface RawGenes {
  symbol: string[];
  ensembl: string[];
  human: (string | null)[];
  replicated: number[];
  lfc: Record<ContrastId, (number | null)[]>;
  nlp: Record<ContrastId, (number | null)[]>;
}

export interface GeneData {
  n: number;
  symbol: string[];
  ensembl: string[];
  human: (string | null)[];
  replicated: Uint8Array;
  lfc: Record<ContrastId, Float32Array>;
  /** -log10(FDR); NaN when the gene was not tested in that contrast */
  nlp: Record<ContrastId, Float32Array>;
  bySymbol: Map<string, number>;
}

export interface Term {
  id: string;
  name: string;
  source: string;
  p: number;
  size: number;
  hits: number;
}

export interface Summary {
  alpha: number;
  nGenes: number;
  replicated: number;
  contrasts: { id: ContrastId; label: string; tested: number; sig: number; up: number; down: number; sig_lfc1: number }[];
  groups: Record<GroupId, number>;
  enrichment: Record<string, { n: number; terms: Term[] }>;
  shards: number;
  findings: Findings;
  provenance: {
    date: string;
    python: string;
    packages: Record<string, string>;
    inputs: Record<string, string>;
    gprofiler: string;
    parameters: Record<string, string | number>;
  };
}

type Pct = Partial<Record<"rescued" | "unclear" | "persistent" | "overshoot", number>>;

/** Headline answers to the research questions, computed in pipeline/run_pipeline.py */
export interface Findings {
  dose: { id: ContrastId; hours: number; pct: number }[];
  replication: { n: number; of: number; odds: number; p: number; sameDirection: number };
  recovery_early: { n: number } & Pct;
  recovery_late: { n: number } & Pct;
  effect_size: {
    bins: { label: string; n: number; persistent: number; rescued: number }[];
    p: number;
    medianRescued: number;
    medianPersistent: number;
  };
  direction: { downPersistent: number; upPersistent: number; odds: number; p: number };
  core_persistent: { n: number; top: string[] };
}

export interface GeneDetail {
  d: string;
  s: Record<GroupId, number[]>;
}

const toF32 = (a: (number | null)[]) => Float32Array.from(a, (v) => (v === null ? NaN : v));

export async function loadData(): Promise<{ genes: GeneData; summary: Summary }> {
  const [raw, summary] = await Promise.all([
    fetch("/data/genes.json", { cache: "no-cache" }).then((r) => r.json() as Promise<RawGenes>),
    fetch("/data/summary.json", { cache: "no-cache" }).then((r) => r.json() as Promise<Summary>),
  ]);
  const lfc = {} as GeneData["lfc"];
  const nlp = {} as GeneData["nlp"];
  for (const c of CONTRASTS) {
    lfc[c] = toF32(raw.lfc[c]);
    nlp[c] = toF32(raw.nlp[c]);
  }
  const bySymbol = new Map<string, number>();
  raw.symbol.forEach((s, i) => bySymbol.set(s.toUpperCase(), i));
  // let people search by the human gene name too (homology!)
  raw.human.forEach((h, i) => {
    if (h && !bySymbol.has(h.toUpperCase())) bySymbol.set(h.toUpperCase(), i);
  });
  return {
    summary,
    genes: {
      n: raw.symbol.length,
      symbol: raw.symbol,
      ensembl: raw.ensembl,
      human: raw.human,
      replicated: Uint8Array.from(raw.replicated),
      lfc,
      nlp,
      bySymbol,
    },
  };
}

// Per-gene detail lives in 64 small shard files so we never download it all.
// Shard = md5(SYMBOL) mod 64 — the same hash the Python exporter uses.
import { md5 } from "./md5";

const shardCache = new Map<number, Promise<Record<string, GeneDetail>>>();
export async function loadDetail(symbol: string, shards: number): Promise<GeneDetail | null> {
  const hex = md5(symbol.toUpperCase());
  // python: int(hex, 16) % N  — compute with BigInt for exactness
  const shard = Number(BigInt("0x" + hex) % BigInt(shards));
  if (!shardCache.has(shard)) {
    shardCache.set(shard, fetch(`/data/genes/${shard}.json`).then((r) => r.json()));
  }
  const data = await shardCache.get(shard)!;
  return data[symbol] ?? null;
}
