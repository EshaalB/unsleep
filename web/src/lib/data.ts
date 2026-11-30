// Types and loaders for the pre-computed results the pipeline exports as JSON.
// genes.json holds fold changes and significance for every gene and comparison.
// summary.json holds counts, pathway results, findings and run provenance.
// Per-gene detail sits in 64 shard files chosen by md5 of the symbol, like the exporter.
// Human gene names map to their mouse genes so either symbol can be searched.
import { md5 } from "./md5";

export const CONTRASTS = ["sd3", "sd5", "sd6", "rs2", "rs6"] as const;
export type ContrastId = (typeof CONTRASTS)[number];
export const GROUPS = ["HC3", "SD3", "HC5", "SD5", "HC6", "SD6", "HC7", "RS2", "HC12", "RS6"] as const;
export type GroupId = (typeof GROUPS)[number];

export const CONTRAST_META: Record<ContrastId, { short: string; plain: string; stats: string; lab: "A" | "B" }> = {
  sd3: { short: "3 h awake", plain: "After 3 hours awake", stats: "SD3 vs HC3, cortex", lab: "B" },
  sd5: { short: "5 h awake", plain: "After 5 hours awake", stats: "SD5 vs HC5, prefrontal cortex", lab: "A" },
  sd6: { short: "6 h awake", plain: "After 6 hours awake", stats: "SD6 vs HC6, cortex", lab: "B" },
  rs2: { short: "+2 h sleep", plain: "5 hours awake, then 2 hours of sleep", stats: "RS2 vs HC7, prefrontal cortex", lab: "A" },
  rs6: { short: "+6 h sleep", plain: "6 hours awake, then 6 hours of sleep", stats: "RS6 vs HC12, cortex", lab: "B" },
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

type Pct = Partial<Record<"rescued" | "unclear" | "persistent" | "overshoot", number>>;

export interface Findings {
  dose: { id: ContrastId; hours: number; pct: number }[];
  replication: { n: number; of: number; odds: number; p: number; sameDirection: number };
  recovery_early: { n: number } & Pct;
  recovery_late: { n: number } & Pct;
  effect_size: { bins: { label: string; n: number; persistent: number; rescued: number }[]; p: number; medianRescued: number; medianPersistent: number };
  direction: { downPersistent: number; upPersistent: number; odds: number; p: number };
  core_persistent: { n: number; top: string[] };
}

export interface Team {
  id: string;
  name: string;
  plain: string;
  fate: "persistent" | "rescued" | "recovery";
  sign: number;
  source: string;
  term: string;
  p: number;
  size: number;
  genes: string[];
}

export interface Summary {
  alpha: number;
  nGenes: number;
  replicated: number;
  contrasts: { id: ContrastId; tested: number; sig: number; up: number; down: number; sig_lfc1: number }[];
  groups: Record<GroupId, number>;
  enrichment: Record<string, { n: number; terms: Term[] }>;
  shards: number;
  gse211088_overlap_r: number;
  findings: Findings;
  teams: Team[];
  provenance: { date: string; python: string; packages: Record<string, string>; inputs: Record<string, string>; gprofiler: string; parameters: Record<string, string | number> };
}

export interface GeneDetail {
  d: string;
  s: Record<GroupId, number[]>;
}

const toF32 = (a: (number | null)[]) => Float32Array.from(a, (v) => (v === null ? NaN : v));

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`);
  return r.json() as Promise<T>;
}

export async function loadData(): Promise<{ genes: GeneData; summary: Summary }> {
  const [raw, summary] = await Promise.all([getJson<RawGenes>("/data/genes.json"), getJson<Summary>("/data/summary.json")]);
  const lfc = {} as GeneData["lfc"];
  const nlp = {} as GeneData["nlp"];
  for (const c of CONTRASTS) {
    lfc[c] = toF32(raw.lfc[c]);
    nlp[c] = toF32(raw.nlp[c]);
  }
  const bySymbol = new Map<string, number>();
  raw.symbol.forEach((s, i) => bySymbol.set(s.toUpperCase(), i));
  raw.human.forEach((h, i) => {
    if (h && !bySymbol.has(h.toUpperCase())) bySymbol.set(h.toUpperCase(), i);
  });
  const genes = { n: raw.symbol.length, symbol: raw.symbol, ensembl: raw.ensembl, human: raw.human, replicated: Uint8Array.from(raw.replicated), lfc, nlp, bySymbol };
  return { genes, summary };
}

const shardCache = new Map<number, Promise<Record<string, GeneDetail>>>();

export async function loadDetail(symbol: string, shards: number): Promise<GeneDetail | null> {
  const shard = Number(BigInt("0x" + md5(symbol.toUpperCase())) % BigInt(shards));
  if (!shardCache.has(shard)) shardCache.set(shard, getJson<Record<string, GeneDetail>>(`/data/genes/${shard}.json`));
  const data = await shardCache.get(shard)!;
  return data[symbol] ?? null;
}

export function fdrText(nlp: number) {
  if (Number.isNaN(nlp)) return "not tested";
  const p = Math.pow(10, -nlp);
  return p < 1e-4 ? p.toExponential(1) : p.toPrecision(2);
}
