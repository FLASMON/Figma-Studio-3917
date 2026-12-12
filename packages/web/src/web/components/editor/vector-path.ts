import type { Layer, VectorNode } from "./model";
type Point = { x: number; y: number };
const shiftPoint = (p: Point, dx: number, dy: number) => ({ x: p.x + dx, y: p.y + dy });
export const moveNode = (n: VectorNode, dx: number, dy: number): VectorNode => ({
  ...n,
  x: n.x + dx,
  y: n.y + dy,
  incoming: n.incoming ? shiftPoint(n.incoming, dx, dy) : undefined,
  outgoing: n.outgoing ? shiftPoint(n.outgoing, dx, dy) : undefined,
});
/** Recalcule la boîte englobante du vecteur : les nœuds restent à la même position absolue. */
export function normalizeVector(
  l: Layer,
  nodes: VectorNode[],
  closed = l.vector?.closed || false,
): Partial<Layer> {
  const positions = nodes.flatMap((n) => [
    n,
    ...(n.incoming ? [n.incoming] : []),
    ...(n.outgoing ? [n.outgoing] : []),
  ]);
  if (!positions.length) return { vector: { nodes: [], closed: false }, points: "", w: 1, h: 1 };
  const minX = Math.min(...positions.map((p) => p.x)),
    minY = Math.min(...positions.map((p) => p.y));
  const adjusted = nodes.map((n) => moveNode(n, -minX, -minY));
  return {
    x: l.x + minX,
    y: l.y + minY,
    w: Math.max(1, Math.max(...positions.map((p) => p.x)) - minX),
    h: Math.max(1, Math.max(...positions.map((p) => p.y)) - minY),
    points: adjusted.map((n) => `${n.x},${n.y}`).join(" "),
    vector: { ...l.vector, nodes: adjusted, closed: closed && adjusted.length > 2 },
  };
}
/** Mise à l’échelle des nœuds quand le calque vecteur est redimensionné. */
export function scaleVector(l: Layer, w: number, h: number): Partial<Layer> {
  if (!l.vector) return {};
  const sx = w / Math.max(1, l.w),
    sy = h / Math.max(1, l.h);
  const s = (p: Point) => ({ x: p.x * sx, y: p.y * sy });
  const nodes = l.vector.nodes.map((n) => ({
    ...n,
    ...s(n),
    incoming: n.incoming ? s(n.incoming) : undefined,
    outgoing: n.outgoing ? s(n.outgoing) : undefined,
  }));
  return { vector: { ...l.vector, nodes }, points: nodes.map((n) => `${n.x},${n.y}`).join(" ") };
}
const xy = (p: Point) => `${Number(p.x.toFixed(3))} ${Number(p.y.toFixed(3))}`;
export function vectorPath(l: Layer) {
  const v = l.vector;
  if (!v?.nodes.length) return "";
  const nodes = v.nodes,
    count = nodes.length,
    straight = nodes.every((n) => !n.incoming && !n.outgoing);
  if (straight && nodes.some((n) => (n.radius ?? v.cornerRadius ?? 0) > 0) && count > 2) {
    const corners = nodes.map((n, i) => {
      const endpoint = !v.closed && (i === 0 || i === count - 1),
        r = endpoint ? 0 : (n.radius ?? v.cornerRadius ?? 0);
      const prev = nodes[(i + count - 1) % count]!,
        next = nodes[(i + 1) % count]!;
      const d1 = Math.hypot(prev.x - n.x, prev.y - n.y) || 1,
        d2 = Math.hypot(next.x - n.x, next.y - n.y) || 1,
        radius = Math.min(r, d1 / 2, d2 / 2);
      return {
        n,
        radius,
        entry: { x: n.x + ((prev.x - n.x) * radius) / d1, y: n.y + ((prev.y - n.y) * radius) / d1 },
        exit: { x: n.x + ((next.x - n.x) * radius) / d2, y: n.y + ((next.y - n.y) * radius) / d2 },
      };
    });
    return (
      corners
        .map((c, i) =>
          c.radius > 0
            ? `${i ? "L" : "M"} ${xy(c.entry)} Q ${xy(c.n)} ${xy(c.exit)}`
            : `${i ? "L" : "M"} ${xy(c.n)}`,
        )
        .join(" ") + (v.closed ? " Z" : "")
    );
  }
  let d = `M ${xy(nodes[0]!)}`;
  const segment = (a: VectorNode, b: VectorNode) =>
    a.outgoing || b.incoming
      ? ` C ${xy(a.outgoing || a)} ${xy(b.incoming || b)} ${xy(b)}`
      : ` L ${xy(b)}`;
  for (let i = 1; i < count; i++) d += segment(nodes[i - 1]!, nodes[i]!);
  if (v.closed && count > 2) {
    if (nodes[count - 1]!.outgoing || nodes[0]!.incoming)
      d += segment(nodes[count - 1]!, nodes[0]!);
    d += " Z";
  }
  return d;
}
/** Poignées symétriques calculées à partir des sommets voisins (outil Courber). */
export function curvedNode(nodes: VectorNode[], index: number): VectorNode {
  const n = nodes[index]!,
    before = nodes[(index + nodes.length - 1) % nodes.length]!,
    after = nodes[(index + 1) % nodes.length]!,
    dx = after.x - before.x,
    dy = after.y - before.y;
  return {
    ...n,
    incoming: { x: n.x - dx / 6, y: n.y - dy / 6 },
    outgoing: { x: n.x + dx / 6, y: n.y + dy / 6 },
  };
}
let context: CanvasRenderingContext2D | null = null;
/** Teste si un point local se trouve dans la forme (courbes comprises). */
export function pointInVector(l: Layer, p: Point) {
  context ||= document.createElement("canvas").getContext("2d");
  return !!context?.isPointInPath(new Path2D(vectorPath(l)), p.x, p.y);
}
/** Synchronise la poignée opposée selon le réglage du nœud. */
export function mirrorHandle(
  n: VectorNode,
  moved: Point,
  mode = n.mirror || "both",
  other?: Point,
) {
  if (mode === "none") return other;
  const dx = n.x - moved.x,
    dy = n.y - moved.y;
  if (mode === "both") return { x: n.x + dx, y: n.y + dy };
  const length = other ? Math.hypot(other.x - n.x, other.y - n.y) : Math.hypot(dx, dy),
    d = Math.hypot(dx, dy) || 1;
  return { x: n.x + (dx / d) * length, y: n.y + (dy / d) * length };
}
