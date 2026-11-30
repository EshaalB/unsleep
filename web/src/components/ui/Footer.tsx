// Footer shown on every page, sitting on the baseline line.
// Credits the dataset and the published study the analysis reproduces.
// Links to the method page and the source code.
// Names the author of the project.
// Kept to two short lines so it stays out of the way.
import Link from "next/link";

export function Footer() {
  return (
    <footer className="mx-auto mt-24 w-full max-w-[1440px] px-4 pb-10 md:px-8">
      <div className="baseline" />
      <div className="mt-6 flex flex-col gap-2 text-sm text-muted md:flex-row md:justify-between">
        <p>
          Data from <a className="text-support hover:text-ink" href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE237419">GSE237419</a>,
          Popescu et al., <i>Physiological Genomics</i> 2025
        </p>
        <p className="flex gap-5">
          <Link className="text-support hover:text-ink" href="/how-it-works">How it works</Link>
          <a className="text-support hover:text-ink" href="https://github.com/EshaalB/unsleep">Source code</a>
          <span>Eshaal Rehmatullah</span>
        </p>
      </div>
    </footer>
  );
}
