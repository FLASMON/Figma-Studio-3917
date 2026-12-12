import type { Layer } from "./model";
import { blendModes } from "./paint";
export const canvasLayerStyle = (l: Layer) => ({
  left: l.x,
  top: l.y,
  width: l.w,
  height: l.h,
  opacity: l.opacity / 100,
  transform: `rotate(${l.rotation}deg)`,
  borderRadius: l.radius,
  mixBlendMode: blendModes[l.blendMode || "Normal"],
});
export const fitToLayers = (
  layers: Layer[],
  canvas: HTMLDivElement | null,
  setZoom: (z: number) => void,
  setPan: (p: { x: number; y: number }) => void,
) => {
  if (!layers.length) return;
  const minX = Math.min(...layers.map((l) => l.x)),
    minY = Math.min(...layers.map((l) => l.y));
  const maxX = Math.max(...layers.map((l) => l.x + l.w)),
    maxY = Math.max(...layers.map((l) => l.y + l.h));
  const r = canvas?.getBoundingClientRect();
  if (r) {
    const z = Math.min((r.width - 100) / (maxX - minX), (r.height - 110) / (maxY - minY));
    setZoom(z);
    setPan({ x: (r.width - (maxX - minX) * z) / 2 - minX * z, y: 30 - minY * z });
  }
};
