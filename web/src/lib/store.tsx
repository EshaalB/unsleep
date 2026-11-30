// Shared state for the whole site, provided once in the root layout.
// Downloads the gene data, waits for fonts, then marks the app ready to fade in.
// Holds the selected gene, the significance thresholds and the night or day theme.
// Recomputes every gene's fate at 2 h and 6 h of recovery when thresholds change.
// Exposes useStore so any component can read or update this state.
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { classifyAll, DEFAULT_THRESHOLDS, type Thresholds } from "./classify";
import { loadData, type GeneData, type Summary } from "./data";

export type Theme = "night" | "day";

interface Store {
  genes: GeneData | null;
  summary: Summary | null;
  ready: boolean;
  error: string | null;
  theme: Theme;
  setTheme: (t: Theme) => void;
  thresholds: Thresholds;
  setThresholds: (t: Thresholds) => void;
  early: Uint8Array | null;
  late: Uint8Array | null;
  selected: number | null;
  select: (i: number | null) => void;
  paletteVersion: number;
}

const Ctx = createContext<Store | null>(null);
const THEME_EVENT = "unsleep-theme";

const subscribeTheme = (cb: () => void) => {
  window.addEventListener(THEME_EVENT, cb);
  return () => window.removeEventListener(THEME_EVENT, cb);
};
const readTheme = (): Theme => (document.documentElement.dataset.theme === "night" ? "night" : "day");

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [genes, setGenes] = useState<GeneData | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thresholds, setThresholds] = useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [selected, setSelected] = useState<number | null>(null);
  const [paletteVersion, setPaletteVersion] = useState(0);
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "day" as Theme);

  useEffect(() => {
    Promise.all([loadData(), document.fonts.ready])
      .then(([{ genes, summary }]) => {
        setGenes(genes);
        setSummary(summary);
        setSelected(genes.bySymbol.get("HOMER1") ?? null);
        setReady(true);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const setTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    root.classList.add("theming");
    root.dataset.theme = t;
    try {
      localStorage.setItem("unsleep-theme-v2", t);
    } catch {}
    window.dispatchEvent(new Event(THEME_EVENT));
    requestAnimationFrame(() => {
      setPaletteVersion((v) => v + 1);
      requestAnimationFrame(() => root.classList.remove("theming"));
    });
  }, []);

  const early = useMemo(() => (genes ? classifyAll(genes, "sd5", "rs2", thresholds) : null), [genes, thresholds]);
  const late = useMemo(() => (genes ? classifyAll(genes, "sd6", "rs6", thresholds) : null), [genes, thresholds]);

  const value: Store = {
    genes, summary, ready, error, theme, setTheme, thresholds, setThresholds,
    early, late, selected, select: setSelected, paletteVersion,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}
