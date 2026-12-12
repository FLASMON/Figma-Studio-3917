import { Icon } from "./icons";
import type { Layer } from "./model";
import { vectorPath } from "./vector-path";

export function LayerListIcon({ layer }: { layer: Layer }) {
  if (!layer.vector) {
    return <Icon name={layer.type === "image" ? "Frame" : layer.type} size={12} />;
  }

  const singlePoint = layer.vector.nodes.length < 2;
  const padding = Math.max(layer.w, layer.h, 1) / 10;
  const viewBox = singlePoint
    ? "0 0 12 12"
    : `${-padding} ${-padding} ${Math.max(layer.w, 1) + 2 * padding} ${Math.max(layer.h, 1) + 2 * padding}`;

  return (
    <svg className="layer-vector-icon" width={12} height={12} viewBox={viewBox} aria-hidden="true"
      fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round">
      {singlePoint ? <circle cx={6} cy={6} r={2.15} /> : (
        <path d={vectorPath(layer)} vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}
