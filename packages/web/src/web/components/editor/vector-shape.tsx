import type { Layer } from "./model";
import { GradientDefinition, PaintVisual } from "./paint-visual";
import { vectorPath } from "./vector-path";
/** Remplissage et tracé indépendants d’un calque vecteur, avec position de tracé réelle. */
export function VectorShape({ layer: l, fill }: { layer: Layer; fill: string }) {
  const d = vectorPath(l),
    width = l.strokeWidth ?? 1,
    closed = !!l.vector?.closed,
    position = closed ? l.strokePosition || "Centre" : "Centre",
    stroke = l.stroke && l.strokeVisible !== false ? l.stroke : "none",
    id = "vector-" + l.id;
  const raster =
    (l.paint && !["solid", "gradient"].includes(l.paint.kind)) || (!l.paint && !!l.src);
  const cap = l.strokeCap === "Carré" ? "square" : l.strokeCap === "Rond" ? "round" : "butt";
  return (
    <svg
      className="vector-shape"
      viewBox={`0 0 ${Math.max(1, l.w)} ${Math.max(1, l.h)}`}
      preserveAspectRatio="none"
      overflow="visible"
    >
      <GradientDefinition layer={l} />
      {(raster || position !== "Centre") && (
        <defs>
          <clipPath id={id + "-clip"}>
            <path d={d} />
          </clipPath>
          <mask
            id={id + "-mask"}
            maskUnits="userSpaceOnUse"
            x={-width * 2}
            y={-width * 2}
            width={l.w + width * 4}
            height={l.h + width * 4}
          >
            <rect
              x={-width * 2}
              y={-width * 2}
              width={l.w + width * 4}
              height={l.h + width * 4}
              fill="white"
            />
            <path d={d} fill="black" />
          </mask>
        </defs>
      )}
      <path className="vector-fill" d={d} fill={closed && !raster ? fill : "none"} stroke="none" />
      {closed && raster && (
        <foreignObject width={l.w} height={l.h} clipPath={`url(#${id}-clip)`}>
          <div style={{ width: "100%", height: "100%", position: "relative" }}>
            <PaintVisual layer={l} />
          </div>
        </foreignObject>
      )}
      {stroke !== "none" && width > 0 && (
        <path
          className="vector-stroke"
          d={d}
          fill="none"
          stroke={stroke}
          strokeWidth={position === "Centre" ? width : width * 2}
          strokeLinecap={cap}
          strokeLinejoin="miter"
          clipPath={position === "Intérieur" ? `url(#${id}-clip)` : undefined}
          mask={position === "Extérieur" ? `url(#${id}-mask)` : undefined}
        />
      )}
    </svg>
  );
}
