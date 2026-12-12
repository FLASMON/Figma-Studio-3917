import type { Layer, FillEntry } from "./model";
import { patchLayer } from "./color-library";

export function fillLayer(layer: Layer, entry: FillEntry): Layer {
  return {
    ...layer,
    fill: entry.fill,
    paint: entry.paint,
    fillOpacity: entry.fillOpacity,
    fillVisible: entry.fillVisible,
    fillVariable: entry.fillVariable,
    id: `${layer.id}-${entry.id}`,
    src: undefined,
    detailSrc: undefined,
    fills: undefined,
  };
}
export function editFill(layer: Layer, entry: FillEntry, patch: Partial<Layer>): FillEntry {
  const next = patchLayer(fillLayer(layer, entry), patch);
  return {
    id: entry.id,
    fill: next.fill,
    paint: next.paint,
    fillOpacity: next.fillOpacity,
    fillVisible: next.fillVisible,
    fillVariable: next.fillVariable,
  };
}
export function appendFill(layer: Layer): Partial<Layer> {
  return {
    fills: [
      ...(layer.fills || []),
      {
        id: crypto.randomUUID(),
        fill: "#FFCD00",
        paint: { kind: "solid" },
        fillOpacity: 100,
        fillVisible: true,
      },
    ],
  };
}
export function removePrimaryFill(layer: Layer): Partial<Layer> {
  const [next, ...fills] = layer.fills || [];
  return next
    ? {
        fill: next.fill,
        paint: next.paint || { kind: "solid" },
        fillOpacity: next.fillOpacity ?? 100,
        fillVisible: next.fillVisible !== false,
        fillVariable: next.fillVariable,
        fills,
      }
    : { fill: "transparent", paint: { kind: "solid" }, fillVariable: undefined };
}
