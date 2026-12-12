import type { PointerEvent } from "react";
import type { Layer } from "./model";
import { LayerVisual } from "./layer-visual";
import { canvasLayerStyle } from "./canvas-view";

export function CanvasObject({
  layer: l,
  zoom,
  view,
  selected,
  editing,
  onPointerDown,
  onDoubleClick,
  onResize,
}: {
  layer: Layer;
  zoom: number;
  view: Record<string, boolean>;
  selected: boolean;
  editing: boolean;
  onPointerDown: (e: PointerEvent) => void;
  onDoubleClick: () => void;
  onResize: (e: PointerEvent, corner: string) => void;
}) {
  return (
    <div
      className={
        "canvas-layer" +
        (selected ? " selected-layer" : "") +
        (view.frames && ["image", "frame"].includes(l.type) ? " frame-outline" : "") +
        (view.masks && l.clip ? " mask-outline" : "") +
        (view.bounds ? " object-bounds" : "")
      }
      style={canvasLayerStyle(l)}
      onPointerDown={onPointerDown}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClick();
      }}
    >
      {!editing && (
        <span className="frame-name" style={{ fontSize: 11 / zoom, top: -17 / zoom }}>
          {l.name}
        </span>
      )}
      <LayerVisual layer={l} zoom={zoom} />
      {selected && !editing && (
        <>
          <div className="selection-border" style={{ borderWidth: 1 / zoom }} />
          {["tl", "tr", "bl", "br"].map((corner) => (
            <button
              key={corner}
              aria-label="Redimensionner"
              title="Redimensionner"
              className={"resize-handle " + corner}
              style={{ width: 5 / zoom, height: 5 / zoom, borderWidth: 1 / zoom }}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (!l.locked && e.button === 0) onResize(e, corner);
              }}
            />
          ))}
          <span
            className="dimension-tag"
            style={{
              fontSize: 11 / zoom,
              bottom: -24 / zoom,
              padding: `${2 / zoom}px ${5 / zoom}px`,
              borderRadius: 2 / zoom,
            }}
          >
            {Math.round(l.w)} × {Math.round(l.h)}
          </span>
        </>
      )}
    </div>
  );
}
