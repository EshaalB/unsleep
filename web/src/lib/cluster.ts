// Average-linkage hierarchical clustering (UPGMA) for the heatmap rows.
// Distances are Euclidean between each gene's fold changes across conditions.
// Repeatedly merges the two closest groups until one tree remains.
// Returns the leaf order plus the line segments needed to draw the tree.
// Built for small inputs of about forty rows, so the simple method is fast enough.
export interface Dendro {
  order: number[];
  links: { a: number; b: number; h: number; ya: number; yb: number }[];
  maxH: number;
}

export function cluster(rows: number[][]): Dendro {
  const n = rows.length;
  if (n === 0) return { order: [], links: [], maxH: 1 };
  const dist = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
  type Node = { members: number[]; height: number; id: number; left?: Node; right?: Node };
  let nodes: Node[] = rows.map((_, i) => ({ members: [i], height: 0, id: i }));
  const D = new Map<string, number>();
  const key = (a: Node, b: Node) => (a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) D.set(key(nodes[i], nodes[j]), dist(rows[i], rows[j]));
  let nextId = n;
  while (nodes.length > 1) {
    let best = Infinity, bi = 0, bj = 1;
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const d = D.get(key(nodes[i], nodes[j]))!;
        if (d < best) { best = d; bi = i; bj = j; }
      }
    const a = nodes[bi], b = nodes[bj];
    const merged: Node = { members: [...a.members, ...b.members], height: best, id: nextId++, left: a, right: b };
    nodes = nodes.filter((_, k) => k !== bi && k !== bj);
    for (const o of nodes) {
      const d = (D.get(key(a, o))! * a.members.length + D.get(key(b, o))! * b.members.length) / merged.members.length;
      D.set(key(merged, o), d);
    }
    nodes.push(merged);
  }
  const root = nodes[0];
  const order: number[] = [];
  const links: Dendro["links"] = [];
  const walk = (node: Node): number => {
    if (!node.left || !node.right) {
      order.push(node.members[0]);
      return order.length - 1;
    }
    const ya = walk(node.left), yb = walk(node.right);
    links.push({ a: node.left.height, b: node.right.height, h: node.height, ya, yb });
    return (ya + yb) / 2;
  };
  walk(root);
  return { order, links, maxH: root.height || 1 };
}
