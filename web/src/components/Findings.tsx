"use client";

import { FATE_INFO, type Fate } from "@/lib/classify";
import { Say, useStore } from "@/lib/store";
import { RQS } from "./Question";

/** 3.9e-317 → "3.9 × 10⁻³¹⁷" */
function P({ p }: { p: number }) {
  const [m, e] = p.toExponential(1).split("e");
  const sup = String(Number(e)).replace(/[-0-9]/g, (c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);
  return <span className="font-mono tabular">p = {m} × 10{sup}</span>;
}

function Answer({ n, children, verdict }: { n: number; children: React.ReactNode; verdict: React.ReactNode }) {
  const q = RQS[n];
  return (
    <article id={q.id} className="grid scroll-mt-20 gap-8 border-t border-line pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div className="flex flex-col gap-4">
        <p className="font-mono text-sm text-accent">RQ{n + 1}</p>
        <p className="text-ink-3"><Say plain={q.plain} sci={q.sci} /></p>
        <h3 className="font-display text-3xl leading-tight text-ink md:text-4xl">{verdict}</h3>
      </div>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </article>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-l border-line pl-4">
      <span className="font-mono text-3xl tabular text-ink">{value}</span>
      <span className="text-sm leading-snug text-ink-3">{label}</span>
    </div>
  );
}

const STACK: Fate[] = ["rescued", "unclear", "persistent", "overshoot"];

function RecoveryBar({ label, data }: { label: React.ReactNode; data: Partial<Record<Fate, number>> }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm text-ink-2">
        <span>{label}</span>
        <span className="font-mono text-xs text-ink-3">
          {data.rescued}% <Say plain="fixed" sci="rescued" /> · {data.persistent}% <Say plain="still off" sci="persistent" />
        </span>
      </div>
      <div className="flex h-7 overflow-hidden rounded-md" role="img" aria-label={STACK.map((f) => `${FATE_INFO[f].name} ${data[f] ?? 0}%`).join(", ")}>
        {STACK.map((f) => (
          <div key={f} style={{ width: `${data[f] ?? 0}%`, background: `var(--fate-${f})` }} title={`${FATE_INFO[f].name}: ${data[f] ?? 0}%`} />
        ))}
      </div>
    </div>
  );
}

export function Findings() {
  const { summary, genes, select } = useStore();
  if (!summary?.findings) return <div className="h-96" />;
  const f = summary.findings;
  const maxDose = Math.max(...f.dose.map((d) => d.pct));
  const core = summary.enrichment.core_persistent?.terms ?? [];

  return (
    <div className="flex flex-col gap-16">
      {/* ------------------------------------------------ RQ1 */}
      <Answer
        n={0}
        verdict={<Say plain={<>About a third of active genes shift, more the longer you stay awake, <i>and a second lab sees the same thing.</i></>} sci={<>~⅓ of the transcriptome responds, scaling with time awake; the signature replicates across labs.</>} />}
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-3"><Say plain="Share of measured genes that changed" sci="% of tested genes with FDR < 0.05 vs time-matched HC" /></p>
          {f.dose.map((d) => (
            <div key={d.id} className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-3">
              <span className="font-mono text-xs text-ink-2">{d.hours} h awake</span>
              <div className="h-6 rounded-sm bg-[var(--cell)]">
                <div className="h-full rounded-sm bg-accent transition-[width] duration-700" style={{ width: `${(d.pct / maxDose) * 100}%`, opacity: 0.35 + (d.pct / maxDose) * 0.65 }} />
              </div>
              <span className="text-right font-mono text-sm tabular text-ink">{d.pct}%</span>
            </div>
          ))}
          <p className="text-sm leading-relaxed text-ink-2">
            <Say
              plain="The effect almost doubles between 3 and 5 hours, then levels off. That's the same shape as 'sleep pressure', the build-up of tiredness measured in brain waves."
              sci="Response roughly doubles 3 h → 5 h then plateaus (5–6 h), mirroring the EEG-defined sleep-pressure curve described by Popescu et al."
            />
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat value={f.replication.n.toLocaleString()} label={<Say plain="genes changed in both labs" sci={`replicated DEGs (SD5 ∩ SD6, same sign) of ${f.replication.of.toLocaleString()}`} />} />
          <Stat value={`${f.replication.sameDirection}%`} label={<Say plain="of those moved the same direction in both labs" sci="sign agreement among genes significant in both" />} />
          <Stat value={`${f.replication.odds}×`} label={<><Say plain="more likely than chance to overlap" sci="Fisher odds ratio," /> <P p={f.replication.p} /></>} />
        </div>
      </Answer>

      {/* ------------------------------------------------ RQ2 */}
      <Answer
        n={1}
        verdict={<Say plain={<>Two hours of sleep fixes about a third. The bigger the change, <i>the less likely sleep undoes it.</i></>} sci={<>37% rescued at 2 h RS, 57% by 6 h; persistence rises with effect size.</>} />}
      >
        <div className="flex flex-col gap-4">
          <RecoveryBar label={<Say plain="After 2 h of catch-up sleep (lab A)" sci={`RS2 · ${f.recovery_early.n.toLocaleString()} SD-disrupted genes`} />} data={f.recovery_early} />
          <RecoveryBar label={<Say plain="After 6 h of catch-up sleep (lab B)" sci={`RS6 · ${f.recovery_late.n.toLocaleString()} SD-disrupted genes`} />} data={f.recovery_late} />
          <p className="text-xs text-ink-3">
            <Say plain="Careful: the two bars come from different labs, so part of the difference may be the lab, not the extra sleep." sci="RS duration is confounded with lab/region; treat the 2 h vs 6 h contrast as suggestive." />
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-3"><Say plain="Still off after 2 h of sleep, by how much the gene changed while awake" sci="% persistent at RS2, binned by |fold change| at SD5" /></p>
          <div className="grid grid-cols-4 items-end gap-3" style={{ height: 150 }}>
            {f.effect_size.bins.map((b) => (
              <div key={b.label} className="flex h-full flex-col justify-end gap-1">
                <span className="text-center font-mono text-sm tabular text-ink">{b.persistent}%</span>
                <div className="rounded-t-sm" style={{ height: `${b.persistent * 1.8}px`, background: "var(--fate-persistent)", opacity: 0.4 + (b.persistent / 60) * 0.6 }} />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-3 text-center font-mono text-[11px] text-ink-3">
            {f.effect_size.bins.map((b) => <span key={b.label}>{b.label}<br />n={b.n.toLocaleString()}</span>)}
          </div>
          <p className="text-sm leading-relaxed text-ink-2">
            <Say
              plain={<>Small nudges mostly settle; big swings tend to stick. Genes that were turned <b className="text-ink">down</b> are also harder to fix than genes turned up ({f.direction.downPersistent}% vs {f.direction.upPersistent}% still off).</>}
              sci={<>Median |log2FC| {f.effect_size.medianPersistent} (persistent) vs {f.effect_size.medianRescued} (rescued), Mann–Whitney <P p={f.effect_size.p} />. Down-regulated DEGs persist more often ({f.direction.downPersistent}% vs {f.direction.upPersistent}%; OR {f.direction.odds}, <P p={f.direction.p} />).</>}
            />
          </p>
        </div>
      </Answer>

      {/* ------------------------------------------------ RQ3 */}
      <Answer
        n={2}
        verdict={<Say plain={<>Sleep resets the &lsquo;busy brain&rsquo; alarms and DNA packing. <i>The stress and protein-repair crew is still working.</i></>} sci={<>Rescued: chromatin/IEGs. Persistent: cholesterol ↓, ER proteostasis ↑. Recovery-only: mitochondrial translation. 3½ of 4 published claims reproduced.</>} />}
      >
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-2">
            <Say
              plain={<><b className="text-ink">{f.core_persistent.n}</b> genes are still off after <i>both</i> 2 h and 6 h of sleep, in both labs. They&apos;re mostly the cell&apos;s protein-folding machinery: the crew that fixes proteins damaged by stress.</>}
              sci={<><b className="text-ink">{f.core_persistent.n}</b> genes are persistent at both RS2 and RS6 (core persistent set). Top enrichment:</>}
            />
          </p>
          <ul className="flex flex-col gap-1">
            {core.slice(0, 3).map((t) => (
              <li key={t.id} className="flex flex-wrap justify-between gap-x-4 border-t border-line py-1.5 text-sm">
                <span className="text-ink-2">{t.name}</span>
                <span className="font-mono text-xs text-ink-3">{t.source} · {t.hits}/{t.size} · <P p={t.p} /></span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5">
            {f.core_persistent.top.map((g) => {
              const i = genes?.bySymbol.get(g.toUpperCase());
              return (
                <button key={g} type="button" disabled={i === undefined}
                  onClick={() => { if (i !== undefined) { select(i); document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth" }); } }}
                  className="rounded-full border border-line-2 px-2.5 py-0.5 font-mono text-xs text-ink-2 transition-colors hover:border-ink hover:text-ink">
                  {g}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
          {[
            { fate: "rescued" as Fate, ours: "Chromatin remodeling", ok: "◐" },
            { fate: "persistent" as Fate, ours: "Cholesterol biosynthesis ↓", ok: "✓" },
            { fate: "persistent" as Fate, ours: "ER protein folding, steroid response ↑", ok: "✓" },
            { fate: "recovery" as Fate, ours: "Mitochondrial translation ↑", ok: "✓" },
          ].map((r) => (
            <div key={r.ours} className="flex items-start gap-3 bg-bg p-4 text-sm">
              <span className="font-mono" style={{ color: r.ok === "✓" ? "var(--fate-rescued)" : "var(--fate-unclear)" }}>{r.ok}</span>
              <span>
                <span className="block text-xs" style={{ color: `var(--fate-${r.fate})` }}>{FATE_INFO[r.fate].name}</span>
                <span className="text-ink-2">{r.ours}</span>
              </span>
            </div>
          ))}
        </div>
        <a href="#pathways" className="text-sm text-ink-3 underline decoration-line-2 underline-offset-4 hover:text-ink">
          <Say plain="See how this compares with the original paper ↓" sci="Full enrichment vs. Popescu et al. 2025 ↓" />
        </a>
      </Answer>

      <Interpretation />
    </div>
  );
}

const READINGS = [
  {
    tag: "Fast genes reset fast",
    plain: "The genes sleep fixes first are 'activity alarms' like Arc and Fos. They react to how busy the brain is, so once the brain rests, they quiet down within hours.",
    sci: "Rescued set is dominated by activity-dependent immediate-early genes (Arc, Fos, Nr4a1) and chromatin regulators: rapid-turnover transcripts that track neuronal activity rather than accumulated damage.",
  },
  {
    tag: "Slow repairs take longer",
    plain: "What stays broken is slow, heavy-duty work: fixing damaged proteins and making cholesterol for cell membranes. Earlier research already showed sleep loss stresses the protein factory (Naidoo 2005) and that sleep supports building big molecules (Mackiewicz 2007). Our data suggests two hours isn't enough for either.",
    sci: "Persistent set = ER proteostasis/UPR (consistent with Naidoo et al. 2005) and cholesterol biosynthesis (consistent with sleep-supported macromolecule biosynthesis, Mackiewicz et al. 2007). Larger effects persist more (RQ2), compatible with slower-resolving processes.",
  },
  {
    tag: "Some of it may be stress, not sleep",
    plain: "Keeping a mouse awake is stressful in itself. Stress-hormone genes like Fkbp5 stay up, so part of the 'still disrupted' group may be the stress of the experiment, not missing sleep. The original authors flag this too.",
    sci: "Glucocorticoid-responsive genes (Fkbp5, Tsc22d3) and 'response to steroid hormone' enrichment suggest part of the persistent signature is procedure-induced stress (non-sleep-specific), as Popescu et al. propose.",
  },
  {
    tag: "Sleep isn't just 'undo'",
    plain: "685 genes only change during catch-up sleep, mostly ones that build the cell's power plants. Sleep seems to actively restore, not just stop the damage.",
    sci: "685 recovery-specific genes, enriched for mitochondrial translation: RS has its own transcriptional programme beyond reversing SD effects.",
  },
];

function Interpretation() {
  return (
    <article id="interpretation" className="grid scroll-mt-20 gap-8 rounded-2xl border border-line p-6 md:p-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
      <div className="flex flex-col gap-3">
        <p className="font-mono text-sm text-accent"><Say plain="So what does it mean?" sci="Interpretation" /></p>
        <h3 className="font-display text-3xl leading-tight text-ink md:text-4xl">
          <Say plain={<>A nap clears the alarms. <i>Repair takes longer.</i></>} sci={<>Fast activity genes reset; slow biosynthetic and proteostatic programmes lag.</>} />
        </h3>
        <p className="text-sm leading-relaxed text-ink-3">
          <Say
            plain="These are interpretations that fit the data and earlier studies, not proof of cause."
            sci="Interpretations are consistent with, not demonstrated by, transcript-level data; protein and functional assays would be needed."
          />
        </p>
      </div>
      <ol className="grid gap-6 sm:grid-cols-2">
        {READINGS.map((r, i) => (
          <li key={r.tag} className="flex flex-col gap-2">
            <p className="flex items-baseline gap-2 text-ink">
              <span className="font-mono text-xs text-ink-3">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-medium">{r.tag}</span>
            </p>
            <p className="text-sm leading-relaxed text-ink-2"><Say plain={r.plain} sci={r.sci} /></p>
          </li>
        ))}
      </ol>
    </article>
  );
}
