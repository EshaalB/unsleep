// Sorts every gene into a fate after sleep loss and recovery sleep.
// The rules match classify() in the Python pipeline so both give identical counts.
// A gene is rescued only if it is no longer different and its change at least halved.
// Thresholds can change in the browser, so classification runs over typed arrays.
// Also holds the short name and the plain and statistical description of each fate.
import type { ContrastId, GeneData } from "./data";

export type Fate = "rescued" | "persistent" | "overshoot" | "recovery" | "unclear" | "unaffected" | "na";

export const FATE_LIST: Fate[] = ["na", "unaffected", "rescued", "unclear", "persistent", "overshoot", "recovery"];
export const FATE_CODE = Object.fromEntries(FATE_LIST.map((f, i) => [f, i])) as Record<Fate, number>;

export const FATE_INFO: Record<Fate, { name: string; plain: string; stats: string }> = {
  rescued: {
    name: "Rescued",
    plain: "Moved by sleep loss, then back to normal after sleep",
    stats: "FDR < α after sleep loss; not significant after recovery, and the fold change at least halved",
  },
  unclear: {
    name: "Not sure yet",
    plain: "No longer clearly different, but only partly back",
    stats: "FDR < α after sleep loss; not significant after recovery, but more than half the change remains",
  },
  persistent: {
    name: "Still disrupted",
    plain: "Still moved after catch-up sleep",
    stats: "FDR < α after sleep loss and after recovery, same direction",
  },
  overshoot: {
    name: "Overshoot",
    plain: "Swung past normal the other way during recovery",
    stats: "FDR < α in both comparisons, opposite directions",
  },
  recovery: {
    name: "New after sleep",
    plain: "Left alone by sleep loss, changed by the catch-up sleep",
    stats: "Not significant after sleep loss; FDR < α after recovery",
  },
  unaffected: {
    name: "Unaffected",
    plain: "Stayed normal the whole time",
    stats: "Not significant in either comparison",
  },
  na: { name: "Not measured", plain: "Too few reads to judge", stats: "Filtered for low counts or no adjusted p-value" },
};

export interface Thresholds {
  alpha: number;
  minLfc: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = { alpha: 0.05, minLfc: 0 };

export function classifyAll(g: GeneData, sd: ContrastId, rs: ContrastId, { alpha, minLfc }: Thresholds): Uint8Array {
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

export function countFates(codes: Uint8Array): Record<Fate, number> {
  const c = Object.fromEntries(FATE_LIST.map((f) => [f, 0])) as Record<Fate, number>;
  for (let i = 0; i < codes.length; i++) c[FATE_LIST[codes[i]]]++;
  return c;
}
