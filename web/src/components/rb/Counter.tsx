// Rolling-digit display, like a mechanical clock, used for the hours-awake clock.
// Adapted from Counter in React Bits by David Haz (reactbits.dev), licence in REACT-BITS-LICENSE.md.
// Each digit is a column of 0 to 9 that slides to the right number.
// Separators such as the colon stay still; the top and bottom edges fade.
// Uses only CSS transforms, and reduced motion removes the slide.
"use client";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Digit({ d }: { d: number }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden"
      style={{ maskImage: "linear-gradient(transparent, #000 18%, #000 82%, transparent)" }}>
      <span className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
        style={{ transform: `translateY(${-d}em)` }}>
        {DIGITS.map((n) => (
          <span key={n} className="block h-[1em] text-center leading-none">{n}</span>
        ))}
      </span>
    </span>
  );
}

export function Counter({ value, className }: { value: string; className?: string }) {
  return (
    <span className={`inline-flex items-center tabular-nums leading-none ${className ?? ""}`} role="timer" aria-label={value}>
      {value.split("").map((ch, i) =>
        /\d/.test(ch) ? <Digit key={i} d={Number(ch)} /> : <span key={i} aria-hidden className="px-[0.04em] leading-none">{ch}</span>,
      )}
    </span>
  );
}
