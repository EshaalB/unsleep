// Holds the page back until the data and fonts have arrived, then fades it in once.
// While waiting it shows the baseline filling, with the size of the download.
// If the data cannot load it says so plainly and offers a retry.
// This keeps the page from popping in piece by piece.
// Used by both the home page and the method page.
"use client";

import { useStore } from "@/lib/store";

export function Ready({ children }: { children: React.ReactNode }) {
  const { ready, error } = useStore();
  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-32 text-center">
        <p className="text-lg text-ink">The gene data did not load</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <button type="button" onClick={() => location.reload()}
          className="press mt-6 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-canvas shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]">
          Try again
        </button>
      </div>
    );
  }
  if (!ready) {
    return (
      <div className="mx-auto flex max-w-xs flex-col items-center gap-3 px-4 py-40" role="status">
        <div className="relative h-px w-full overflow-hidden bg-line-strong">
          <div className="absolute inset-y-0 left-0 w-1/3 animate-[load_1.2s_cubic-bezier(0.2,0.8,0.2,1)_infinite] bg-accent" />
        </div>
        <p className="text-sm text-muted">Loading 16,624 genes, about 0.6 MB</p>
      </div>
    );
  }
  return <div className="app-in">{children}</div>;
}
