// Text that resolves from scrambled characters into the real words, left to right.
// Adapted from DecryptedText in React Bits by David Haz (reactbits.dev), licence in REACT-BITS-LICENSE.md.
// Used where a scientific name becomes plain language, so the decoding carries meaning.
// The scramble is deterministic, so the same text always decodes the same way.
// Screen readers get the final text at once; reduced motion skips the effect.
"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/useSize";

const GLYPHS = "abcdefghijklmnopqrstuvwxyz0123456789";

function scramble(text: string, revealed: number, tick: number) {
  return text
    .split("")
    .map((ch, i) => (i < revealed || ch === " " ? ch : GLYPHS[(i * 7 + tick * 13) % GLYPHS.length]))
    .join("");
}

function Decoder({ text, speed }: { text: string; speed: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= text.length) clearInterval(id);
        return s + 1;
      });
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return <>{step > text.length ? text : scramble(text, step, step)}</>;
}

export function DecryptedText({ text, speed = 26, className }: { text: string; speed?: number; className?: string }) {
  const reduced = usePrefersReducedMotion();
  return (
    <span className={className}>
      <span aria-hidden>{reduced ? text : <Decoder key={text} text={text} speed={speed} />}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
