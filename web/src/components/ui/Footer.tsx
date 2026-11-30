// Footer shown on every page: one hairline and a line of small print.
// Credits the dataset and the published study the analysis reproduces.
// Links to the method page and the source code.
// Names the author of the project.
// Kept to two short lines so it stays out of the way.
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 py-8 text-xs text-muted md:flex-row md:justify-between md:px-8">
        <p>
          Data from <a className="text-ink underline underline-offset-4" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE237419">GSE237419</a>,
          Popescu et al., <i>Physiological Genomics</i> 2025
        </p>
        <p className="flex gap-5">
          <Link className="text-ink underline underline-offset-4" href="/how-it-works">How it works</Link>
          <a className="text-ink underline underline-offset-4" href="https://github.com/EshaalB/unsleep">Source code</a>
          <span>Eshaal Rehmatullah</span>
        </p>
      </div>
    </footer>
  );
}
