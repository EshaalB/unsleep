// A titled block on the How it works page, separated by the baseline line.
// The title is a plain question or label in sentence case, never a number.
// An optional subtitle is used only where the block would be confusing without one.
// The id lets the page contents list link straight to the block.
// Keeps spacing identical between every block on the page.
export function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="baseline mb-8" />
      <h2 className="text-xl text-ink">{title}</h2>
      {sub && <p className="mt-1 max-w-2xl text-sm text-muted">{sub}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
