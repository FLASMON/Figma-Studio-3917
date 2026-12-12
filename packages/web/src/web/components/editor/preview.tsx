import { useState } from "react";
import { Icon } from "./icons";
import { LayerVisual } from "./layer-visual";
import type { Layer } from "./model";
export function Preview({
  layers,
  selected,
  name,
  inline,
  onClose,
}: {
  layers: Layer[];
  selected: string;
  name: string;
  inline: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(
    Math.max(
      0,
      layers.findIndex((l) => l.id === selected),
    ),
  );
  const [width, setWidth] = useState(inline ? 390 : 800);
  const l = layers[index] || layers[0];
  if (!l) return null;
  return (
    <div className={inline ? "inline-preview" : "presentation"}>
      <div className="preview-header">
        <strong>
          {name} — {inline ? "Aperçu" : "Présentation"}
        </strong>
        <button title="Fermer l’aperçu" onClick={onClose}>
          Fermer
          <Icon name="X" />
        </button>
      </div>
      <div className="preview-options">
        <button
          title="Frame précédente"
          onClick={() => setIndex((index - 1 + layers.length) % layers.length)}
        >
          <Icon name="ArrowLeft" />
        </button>
        <span>
          {l.name} · {index + 1}/{layers.length}
        </span>
        <button title="Frame suivante" onClick={() => setIndex((index + 1) % layers.length)}>
          <Icon name="ArrowRight" />
        </button>
        <select
          aria-label="Largeur de l’aperçu"
          value={width}
          onChange={(e) => setWidth(Number(e.target.value))}
        >
          <option value="390">Mobile · 390</option>
          <option value="800">Desktop · 800</option>
          <option value="1200">Desktop · 1200</option>
        </select>
      </div>
      <section className="preview-scroll">
        <div style={{ width, height: (l.h * width) / l.w, position: "relative", flexShrink: 0 }}>
          <div
            style={{
              width: l.w,
              height: l.h,
              transform: `scale(${width / l.w})`,
              transformOrigin: "0 0",
            }}
          >
            <LayerVisual layer={l} zoom={width / l.w} />
          </div>
        </div>
      </section>
    </div>
  );
}
