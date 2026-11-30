// Error boundary for every page, so one crash never leaves a blank screen.
// Says plainly that something broke and shows the error message.
// Offers a button that retries rendering the page.
// Keeps the same colours and type as the rest of the site.
// Next.js requires this file to be a client component.
"use client";

export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-32 text-center">
      <h1 className="text-xl text-ink">Something broke on this page</h1>
      <p className="mt-2 text-sm text-muted">{error.message}</p>
      <button type="button" onClick={reset}
        className="press mt-6 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-canvas shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]">
        Try again
      </button>
    </main>
  );
}
