import { fillLayer, editFill, removePrimaryFill } from "./fill-stack";
import { Icon } from "./icons";
import type { Layer } from "./model";
import { paintBackground, blendModes } from "./paint";
export function BlendControl({
  layer,
  update,
}: {
  layer?: Layer;
  update: (v: Partial<Layer>) => void;
}) {
  return (
    <select
      aria-label="Mode de fusion"
      value={layer?.blendMode || "Normal"}
      onChange={(e) => update({ blendMode: e.target.value })}
    >
      {Object.keys(blendModes).map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
export function FillRows({
  layer,
  update,
  onColor,
}: {
  layer?: Layer;
  update: (v: Partial<Layer>) => void;
  onColor: (s: string) => void;
}) {
  return (
    <>
      <FillRow
        layer={layer}
        update={update}
        onOpen={() => onColor("fill")}
        onRemove={() => layer && update(removePrimaryFill(layer))}
      />
      {layer?.fills?.map((entry, i) => (
        <FillRow
          key={entry.id}
          layer={fillLayer(layer, entry)}
          index={i + 2}
          update={(patch) =>
            update({
              fills: layer.fills?.map((f) => (f.id === entry.id ? editFill(layer, f, patch) : f)),
            })
          }
          onOpen={() => onColor(`fill:${entry.id}`)}
          onRemove={() => update({ fills: layer.fills?.filter((f) => f.id !== entry.id) })}
        />
      ))}
      <label className="checkbox-label fill-export">
        <input
          aria-label="Afficher dans les exports"
          type="checkbox"
          checked={layer?.fillExport !== false}
          onChange={(e) => update({ fillExport: e.target.checked })}
        />
        Afficher dans les exports
      </label>
    </>
  );
}
function FillRow({
  layer,
  update,
  onOpen,
  onRemove,
  index,
}: {
  layer?: Layer;
  update: (v: Partial<Layer>) => void;
  onOpen: () => void;
  onRemove: () => void;
  index?: number;
}) {
  const suffix = index ? ` ${index}` : "";
  const p = layer?.paint,
    kind = p?.kind || (layer?.src ? "image" : "solid");
  const thumbnail = kind === "image" || kind === "pattern" ? p?.src || layer?.src : undefined;
  const label =
    kind === "gradient"
      ? p?.gradient || "Linéaire"
      : kind === "image"
        ? "Image"
        : kind === "pattern"
          ? "Motif"
          : kind === "video"
            ? "Vidéo"
            : kind === "noise"
              ? "Bruit"
              : (layer?.fill || "#FFFFFF").replace("#", "").toUpperCase();
  return (
    <>
      <div className="fill-row stack-fill-row">
        <div className="stack-fill-control">
          <button
            className="fill-value"
            title={"Modifier le remplissage" + suffix}
            onClick={onOpen}
          >
            <span
              style={{
                background: thumbnail
                  ? `center / cover url(${JSON.stringify(thumbnail)})`
                  : layer
                    ? paintBackground(layer)
                    : "#FFFFFF",
              }}
            />
            {label}
          </button>
          <label className="fill-percentage">
            <input
              aria-label={"Opacité du remplissage dans les propriétés" + suffix}
              type="number"
              min="0"
              max="100"
              value={layer?.fillOpacity ?? 100}
              onChange={(e) => update({ fillOpacity: Math.max(0, Math.min(100, +e.target.value)) })}
            />
            %
          </label>
        </div>
        <button
          title={"Visibilité du remplissage" + suffix}
          onClick={() => update({ fillVisible: layer?.fillVisible === false })}
        >
          <Icon name={layer?.fillVisible === false ? "EyeOff" : "Eye"} size={13} />
        </button>
        <button title={"Retirer le remplissage" + suffix} onClick={onRemove}>
          <Icon name="Minus" size={12} />
        </button>
      </div>
    </>
  );
}
