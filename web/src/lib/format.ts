// Small formatting helpers shared by the method page.
// Numbers use thousands separators so long counts are easy to read.
// P-values are written as a power of ten with superscript digits.
// Percentages keep one decimal place as exported by the pipeline.
// Kept separate so every component formats numbers the same way.
const SUP = "⁻⁰¹²³⁴⁵⁶⁷⁸⁹";

export const num = (x: number) => x.toLocaleString("en-US");

export function pText(p: number) {
  const [m, e] = p.toExponential(1).split("e");
  const exp = String(Number(e)).replace(/[-0-9]/g, (c) => SUP["-0123456789".indexOf(c)]);
  return `${m} × 10${exp}`;
}

export const pct = (x: number | undefined) => `${x ?? 0}%`;
