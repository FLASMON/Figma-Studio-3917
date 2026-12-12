import type { Layer } from "./model";
import type { VectorEditor } from "./use-vector-editor";
import { vectorPath } from "./vector-path";
/** Ancres, poignées et sélection du mode d’édition vectorielle, dessinées à taille d’écran. */
export function VectorOverlay({
  layer: l,
  editor: v,
  zoom,
  pan,
}: {
  layer: Layer;
  editor: VectorEditor;
  zoom: number;
  pan: { x: number; y: number };
}) {
  const nodes = l.vector?.nodes || [];
  const sx = (x: number) => (l.x + x) * zoom + pan.x,
    sy = (y: number) => (l.y + y) * zoom + pan.y;
  const last = nodes.at(-1);
  const marquee = v.marquee?.points.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ");
  const [a, b] = v.marquee?.points || [];
  return (
    <svg className="vector-overlay" aria-label="Édition vectorielle">
      <path
        className="vector-outline"
        d={vectorPath(l)}
        transform={`translate(${pan.x + l.x * zoom} ${pan.y + l.y * zoom}) scale(${zoom})`}
      />
      {v.draftId === l.id && last && v.cursor && (
        <line
          className="vector-rubber"
          x1={sx(last.x)}
          y1={sy(last.y)}
          x2={sx(v.cursor.x)}
          y2={sy(v.cursor.y)}
        />
      )}
      {nodes.map((n, i) =>
        v.nodesSelected.includes(i)
          ? (["incoming", "outgoing"] as const).map(
              (part) =>
                n[part] && (
                  <g key={n.id + part}>
                    <line
                      className="vector-handle-line"
                      x1={sx(n.x)}
                      y1={sy(n.y)}
                      x2={sx(n[part]!.x)}
                      y2={sy(n[part]!.y)}
                    />
                    <circle
                      className="vector-handle"
                      data-handle={part}
                      cx={sx(n[part]!.x)}
                      cy={sy(n[part]!.y)}
                      r={3.5}
                      onPointerDown={(e) => v.nodeDown(e, i, part)}
                    >
                      <title>{part === "incoming" ? "Poignée entrante" : "Poignée sortante"}</title>
                    </circle>
                  </g>
                ),
            )
          : null,
      )}
      {nodes.map((n, i) => (
        <circle
          key={n.id}
          className={
            "vector-anchor" +
            (v.nodesSelected.includes(i) ? " selected" : "") +
            (v.draftId === l.id && i === 0 && nodes.length >= 3 ? " closable" : "")
          }
          data-index={i}
          cx={sx(n.x)}
          cy={sy(n.y)}
          r={4}
          onPointerDown={(e) => v.nodeDown(e, i)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (v.mode !== "Effacer" && v.mode !== "Couper") v.bend(i);
          }}
        >
          <title>{"Point " + (i + 1)}</title>
        </circle>
      ))}
      {v.marquee?.kind === "free" && marquee && (
        <polygon className="vector-marquee" points={marquee} />
      )}
      {v.marquee?.kind === "rect" && a && b && (
        <rect
          className="vector-marquee"
          x={Math.min(sx(a.x), sx(b.x))}
          y={Math.min(sy(a.y), sy(b.y))}
          width={Math.abs(sx(b.x) - sx(a.x))}
          height={Math.abs(sy(b.y) - sy(a.y))}
        />
      )}
    </svg>
  );
}
