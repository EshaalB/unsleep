import type { ContrastId, GeneData } from "./data";

/** Mirrors classify() in pipeline/run_pipeline.py so sliders reclassify live. */
export type Fate = "rescued" | "persistent" | "overshoot" | "recovery" | "unclear" | "unaffected" | "na";

export const FATES: Fate[] = ["rescued", "unclear", "persistent", "overshoot", "recovery", "unaffected"];

export const FATE_INFO: Record<Fate, { name: string; plain: string; sci: string }> = {
  rescued: {
    name: "Rescued",
    plain: "Knocked off balance by sleep loss, then put back by sleep.",
    sci: "FDR < α in SD vs HC; not significant in RS vs time-matched HC, and |LFC| at least halved.",
  },
  unclear: {
    name: "Not sure yet",
    plain: "Probably healing, but still partly off. The data can't tell yet.",
    sci: "Significant in SD; not significant after RS, but |LFC_RS| > ½ |LFC_SD| (absence of evidence ≠ evidence of return).",
  },
  persistent: {
    name: "Still disrupted",
    plain: "Sleep didn't fix it. Still off even after catching up.",
    sci: "Significant in both SD vs HC and RS vs HC, same sign.",
  },
  overshoot: {
    name: "Overshoot",
    plain: "Swung past normal the other way during recovery.",
    sci: "Significant in both contrasts with opposite signs.",
  },
  recovery: {
    name: "Changed by sleep itself",
    plain: "Untouched by staying awake, but changed by the catch-up sleep.",
    sci: "Not significant in SD; significant in RS vs HC.",
  },
  unaffected: {
    name: "Unaffected",
    plain: "Carried on as normal the whole time.",
    sci: "Not significant in either contrast.",
  },
  na: { name: "Not tested", plain: "Too lowly expressed to judge.", sci: "Filtered (low counts) or NA padj." },
};

export interface Thresholds {
  alpha: number;
  minLfc: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { alpha: 0.05, minLfc: 0 };

export function classifyAll(
  g: GeneData,
  sd: ContrastId,
  rs: ContrastId,
  { alpha, minLfc }: Thresholds,
): Uint8Array {
  const cut = -Math.log10(alpha);
  const out = new Uint8Array(g.n);
  const L1 = g.lfc[sd], N1 = g.nlp[sd], L2 = g.lfc[rs], N2 = g.nlp[rs];
  for (let i = 0; i < g.n; i++) {
    const l1 = L1[i], n1 = N1[i], l2 = L2[i], n2 = N2[i];
    let f: Fate;
    if (Number.isNaN(l1) || Number.isNaN(n1) || Number.isNaN(l2) || Number.isNaN(n2)) f = "na";
    else {
      const sdSig = n1 > cut && Math.abs(l1) >= minLfc;
      const rsSig = n2 > cut;
      if (sdSig && rsSig) f = Math.sign(l1) === Math.sign(l2) ? "persistent" : "overshoot";
      else if (sdSig) f = Math.abs(l2) <= 0.5 * Math.abs(l1) ? "rescued" : "unclear";
      else if (rsSig && Math.abs(l2) >= minLfc) f = "recovery";
      else f = "unaffected";
    }
    out[i] = FATE_CODE[f];
  }
  return out;
}

export const FATE_LIST: Fate[] = ["na", "unaffected", "rescued", "unclear", "persistent", "overshoot", "recovery"];
export const FATE_CODE = Object.fromEntries(FATE_LIST.map((f, i) => [f, i])) as Record<Fate, number>;

export function countFates(codes: Uint8Array): Record<Fate, number> {
  const c = Object.fromEntries(FATE_LIST.map((f) => [f, 0])) as Record<Fate, number>;
  for (let i = 0; i < codes.length; i++) c[FATE_LIST[codes[i]]]++;
  return c;
}
