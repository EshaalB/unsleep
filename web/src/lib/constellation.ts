// Joins a group of stars into a constellation with the fewest, shortest lines.
// Uses a minimum spanning tree (Prim's method) on the stars' resting positions.
// Every star in the group is connected and no line is duplicated.
// Groups have at most about 90 stars, so the simple quadratic method is instant.
// Returns pairs of gene indices that the sky renderer draws as lines.
import type { Sky } from "./skyDraw";

export function constellation(sky: Sky, members: Set<number>): [number, number][] {
  const pts: { g: number; x: number; y: number }[] = [];
  for (let j = 0; j < sky.idx.length; j++) if (members.has(sky.idx[j])) pts.push({ g: sky.idx[j], x: sky.bx[j] * 1.6, y: sky.by[j] });
  const n = pts.length;
  if (n < 2) return [];
  const inTree = new Uint8Array(n);
  const best = new Float64Array(n).fill(Infinity);
  const from = new Int32Array(n).fill(-1);
  const edges: [number, number][] = [];
  best[0] = 0;
  for (let step = 0; step < n; step++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!inTree[i] && (u < 0 || best[i] < best[u])) u = i;
    inTree[u] = 1;
    if (from[u] >= 0) edges.push([pts[from[u]].g, pts[u].g]);
    for (let v = 0; v < n; v++) {
      if (inTree[v]) continue;
      const d = (pts[u].x - pts[v].x) ** 2 + (pts[u].y - pts[v].y) ** 2;
      if (d < best[v]) { best[v] = d; from[v] = u; }
    }
  }
  return edges;
}
