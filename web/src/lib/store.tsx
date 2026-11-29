"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { classifyAll, DEFAULT_THRESHOLDS, type Thresholds } from "./classify";
import { loadData, type GeneData, type Summary } from "./data";

export type Mode = "plain" | "sci";
export type Theme = "night" | "day";

interface Store {
  genes: GeneData | null;
  summary: Summary | null;
  error: string | null;
  mode: Mode;
  setMode: (m: Mode) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  thresholds: Thresholds;
  setThresholds: (t: Thresholds) => void;
  /** fate codes at 2 h recovery (prefrontal) and 6 h recovery (cortex) */
  early: Uint8Array | null;
  late: Uint8Array | null;
  selected: number | null;
  select: (i: number | null) => void;
  /** bumps whenever the theme changes so canvases re-read CSS colors */
  paletteVersion: number;
}

const Ctx = createContext<Store | null>(null);

// Preferences live outside React (localStorage / <html data-theme>), so subscribe to them.
const PREF_EVENT = "unsleep-pref";
const subscribePrefs = (cb: () => void) => {
  window.addEventListener(PREF_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PREF_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const readMode = (): Mode => {
  try {
    return localStorage.getItem("unsleep-mode") === "sci" ? "sci" : "plain";
  } catch {
    return "plain";
  }
};
const readTheme = (): Theme => (document.documentElement.dataset.theme === "day" ? "day" : "night");

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [genes, setGenes] = useState<GeneData | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mode = useSyncExternalStore(subscribePrefs, readMode, () => "plain" as Mode);
  const theme = useSyncExternalStore(subscribePrefs, readTheme, () => "night" as Theme);
  const [paletteVersion, setPaletteVersion] = useState(0);
  const [thresholds, setThresholds] = useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    loadData()
      .then(({ genes, summary }) => {
        setGenes(genes);
        setSummary(summary);
        const homer = genes.bySymbol.get("HOMER1");
        if (homer !== undefined) setSelected(homer);
      })
      .catch((e) => setError(String(e)));
  }, []);

  const setMode = useCallback((m: Mode) => {
    try {
      localStorage.setItem("unsleep-mode", m);
    } catch {}
    window.dispatchEvent(new Event(PREF_EVENT));
  }, []);

  const setTheme = useCallback((t: Theme) => {
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem("unsleep-theme", t);
    } catch {}
    window.dispatchEvent(new Event(PREF_EVENT));
    requestAnimationFrame(() => setPaletteVersion((v) => v + 1));
  }, []);

  const early = useMemo(() => (genes ? classifyAll(genes, "sd5", "rs2", thresholds) : null), [genes, thresholds]);
  const late = useMemo(() => (genes ? classifyAll(genes, "sd6", "rs6", thresholds) : null), [genes, thresholds]);

  const value: Store = {
    genes, summary, error, mode, setMode, theme, setTheme, thresholds, setThresholds,
    early, late, selected, select: setSelected, paletteVersion,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}

/** Two voices for the same idea: one for everyone, one for bioinformaticians. */
export function Say({ plain, sci }: { plain: React.ReactNode; sci: React.ReactNode }) {
  const { mode } = useStore();
  return <>{mode === "plain" ? plain : sci}</>;
}
