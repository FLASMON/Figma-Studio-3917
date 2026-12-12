import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { PaintControls } from "./paint-controls";
import type { Layer, Paint } from "./model";
import { hsvToHex, rgbToHsv, gradientStops, blendModes } from "./paint";
import { FillTypeIcon } from "./fill-type-icon";
import {
  defaultLibrary,
  allVariables,
  type ColorLibrary,
  type ColorVariable,
} from "./color-library";
export const palette = [
  "#68A617",
  "#FFCC00",
  "#67AC25",
  "#098B25",
  "#D4E131",
  "#FFFFFF",
  "#000000",
  "#333333",
  "#E4E4E4",
  "#9747FF",
  "#F5A800",
  "#FFE500",
  "#19C4D0",
  "#FF0000",
  "#B90000",
];
const accents = [
  "#FF4545",
  "#FF9D19",
  "#FFD51A",
  "#59C939",
  "#08C99D",
  "#00C3CF",
  "#00ACDE",
  "#009EFF",
  "#6750E8",
  "#9D40F0",
  "#ED22AA",
  "#EC5075",
  "#A87964",
  "#B6B6B6",
];
export function ColorPicker({
  color,
  onChange,
  onClose,
  library = defaultLibrary,
  onVariable,
  onManageVariables,
  boundVariable,
  onDetach,
  layer,
  onUpdate,
  initialTab = "Personnalisé",
}: {
  color: string;
  onChange: (s: string) => void;
  onClose: () => void;
  library?: ColorLibrary;
  onVariable?: (v: ColorVariable) => void;
  onManageVariables?: () => void;
  boundVariable?: string;
  onDetach?: () => void;
  layer?: Layer;
  onUpdate?: (p: Partial<Layer>) => void;
  initialTab?: string;
}) {
  const [tab, setTab] = useState(initialTab);
  const [hex, setHex] = useState(color.replace("#", ""));
  const [query, setQuery] = useState("");
  const [blendOpen, setBlendOpen] = useState(false);
  const [collectionId, setCollectionId] = useState("miami");
  const [hsv, setHsv] = useState(rgbToHsv(/^#[a-f\d]{6}$/i.test(color) ? color : "#FFFFFF"));
  useEffect(() => {
    setHex(color.replace("#", ""));
    if (/^#[a-f\d]{6}$/i.test(color)) setHsv(rgbToHsv(color));
  }, [color]);
  const kind = layer?.paint?.kind || (layer?.src ? "image" : "solid");
  const bound = allVariables(library).find((v) => v.id === boundVariable);
  const collection =
    library.collections.find((c) => c.id === collectionId) || library.collections[0];
  const change = (c: string) => {
    setHex(c.replace("#", ""));
    onChange(c);
  };
  return (
    <div className="color-popup" onPointerDown={(e) => e.stopPropagation()}>
      <div className="popup-tabs">
        <button
          className={tab === "Personnalisé" ? "chosen" : ""}
          onClick={() => setTab("Personnalisé")}
        >
          Personnalisé
        </button>
        <button
          className={tab === "Bibliothèque" ? "chosen" : ""}
          onClick={() => setTab("Bibliothèque")}
        >
          Bibliothèque
        </button>
        <button
          title="Ajouter la couleur"
          onClick={() => {
            const p = JSON.parse(localStorage.getItem("custom-colors") || "[]");
            localStorage.setItem("custom-colors", JSON.stringify([...p, color]));
          }}
        >
          <Icon name="Plus" size={13} />
        </button>
        <button onClick={onClose} title="Fermer">
          <Icon name="X" size={14} />
        </button>
      </div>
      {bound && (
        <div className="picker-bound-variable">
          <Icon name="Diamond" size={12} />
          <span>{bound.name}</span>
          <button title="Détacher la variable" onClick={onDetach}>
            <Icon name="X" size={12} />
          </button>
        </div>
      )}
      {tab === "Personnalisé" ? (
        <>
          <div className="fill-types">
            {["Square", "LayoutGrid", "Boxes", "Image", "Play", "Grip"].map((n, i) => (
              <button
                title={["Couleur unie", "Dégradé", "Motif", "Image", "Vidéo", "Bruit"][i]}
                key={n}
                className={
                  kind === ["solid", "gradient", "pattern", "image", "video", "noise"][i]
                    ? "active"
                    : ""
                }
                disabled={i > 0 && !onUpdate}
                onClick={() => {
                  const next = ["solid", "gradient", "pattern", "image", "video", "noise"][
                    i
                  ] as Paint["kind"];
                  onUpdate?.({
                    paint: {
                      ...layer?.paint,
                      kind: next,
                      ...(next !== kind ? { angle: next === "gradient" ? 90 : 0 } : {}),
                      ...(next === "video"
                        ? { src: layer?.paint?.videoSrc }
                        : next === "image" || next === "pattern"
                          ? {
                              src:
                                layer?.paint?.imageSrc ||
                                (layer?.paint?.src?.startsWith("data:video")
                                  ? undefined
                                  : layer?.paint?.src),
                            }
                          : {}),
                      ...(next === "gradient" ? { stops: gradientStops(layer?.paint, color) } : {}),
                    },
                    fillVisible: true,
                  });
                }}
              >
                <FillTypeIcon index={i} />
              </button>
            ))}
            <button
              title="Mode de fusion du remplissage"
              disabled={!onUpdate}
              className={blendOpen ? "active" : ""}
              onClick={() => setBlendOpen(!blendOpen)}
            >
              <FillTypeIcon index={6} />
            </button>
          </div>
          {blendOpen && (
            <div className="paint-blend-menu">
              {Object.keys(blendModes).map((v) => (
                <button
                  key={v}
                  className={(layer?.blendMode || "Normal") === v ? "selected" : ""}
                  onClick={() => {
                    onUpdate?.({ blendMode: v });
                    setBlendOpen(false);
                  }}
                >
                  {(layer?.blendMode || "Normal") === v && <Icon name="Check" size={12} />}
                  <span>{v}</span>
                </button>
              ))}
            </div>
          )}
          {layer && onUpdate && kind !== "solid" ? (
            <PaintControls
              layer={{ ...layer, paint: layer.paint || { kind: "image" } }}
              update={onUpdate}
            />
          ) : (
            <>
              <div
                className="spectrum"
                style={{
                  backgroundColor: hsvToHex(hsv.h, 1, 1),
                }}
                onPointerDown={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const s = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
                    v = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
                  change(hsvToHex(hsv.h, s, v));
                }}
                onPointerMove={(e) => {
                  if (!e.buttons) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  change(
                    hsvToHex(
                      hsv.h,
                      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
                      Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)),
                    ),
                  );
                }}
              >
                <span
                  className="spectrum-handle"
                  style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
                />
              </div>
              <div className="color-sliders">
                <button
                  title="Choisir une couleur"
                  onClick={() => document.getElementById("native-color")?.click()}
                >
                  <Icon name="Pipette" size={17} />
                </button>
                <div>
                  <input
                    className="hue-slider"
                    aria-label="Teinte"
                    type="range"
                    min="0"
                    max="360"
                    value={hsv.h}
                    onChange={(e) => {
                      const h = +e.target.value;
                      setHsv({ ...hsv, h });
                      change(hsvToHex(h, hsv.s, hsv.v));
                    }}
                  />
                  <input
                    className="alpha-slider"
                    style={{
                      backgroundImage: `linear-gradient(to right,transparent,${color}),repeating-conic-gradient(#999 0% 25%,#ccc 0% 50%)`,
                      backgroundSize: "auto,8px 8px",
                    }}
                    aria-label="Opacité du remplissage"
                    type="range"
                    min="0"
                    max="100"
                    value={layer?.fillOpacity ?? 100}
                    onChange={(e) => {
                      onUpdate?.({ fillOpacity: Number(e.target.value) });
                    }}
                  />
                </div>
              </div>
              <input
                aria-label="Sélecteur de couleur"
                id="native-color"
                className="native-color"
                type="color"
                value={/^#[a-f\d]{6}$/i.test(color) ? color : "#ffffff"}
                onChange={(e) => change(e.target.value)}
              />
              <div className="hex-input">
                <span>
                  Hex <Icon name="ChevronDown" size={10} />
                </span>
                <input
                  aria-label="Couleur hexadécimale"
                  value={hex.toUpperCase()}
                  onChange={(e) => {
                    setHex(e.target.value);
                    if (/^[a-f\d]{6}$/i.test(e.target.value)) onChange("#" + e.target.value);
                  }}
                />
                <label className="picker-opacity">
                  <input
                    aria-label="Pourcentage d’opacité du remplissage"
                    type="number"
                    min="0"
                    max="100"
                    value={layer?.fillOpacity ?? 100}
                    onChange={(e) =>
                      onUpdate?.({ fillOpacity: Math.max(0, Math.min(100, +e.target.value)) })
                    }
                  />
                  %
                </label>
              </div>
              <div className="library-label">
                Sur cette page <Icon name="ChevronDown" size={10} />
              </div>
              <div className="swatches">
                {[
                  ...palette,
                  ...accents,
                  ...JSON.parse(localStorage.getItem("custom-colors") || "[]"),
                ].map((c, i) => (
                  <button
                    key={i}
                    style={{ background: c }}
                    onClick={() => change(c)}
                    aria-label={c}
                    title={c}
                  />
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <div className="library-search">
            <Icon name="Search" size={13} />
            <input
              aria-label="Rechercher une couleur"
              placeholder="Recherche"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="picker-variable-heading">
            <select
              aria-label="Collection de couleurs"
              value={collection?.id || ""}
              onChange={(e) => setCollectionId(e.target.value)}
            >
              {library.collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {onManageVariables && (
              <button title="Gérer les variables de couleur" onClick={onManageVariables}>
                <Icon name="Settings2" size={15} />
              </button>
            )}
          </div>
          <div className="picker-variable-list">
            {collection?.variables
              .filter((v) =>
                (v.name + v.value + (v.group || "")).toLowerCase().includes(query.toLowerCase()),
              )
              .map((v) => (
                <button
                  key={v.id}
                  aria-label={"Appliquer la variable " + v.name}
                  title={v.value}
                  className={boundVariable === v.id ? "bound" : ""}
                  onClick={() => {
                    setHex(v.value.slice(1));
                    if (onVariable) onVariable(v);
                    else change(v.value);
                  }}
                >
                  <span style={{ background: v.value }} />
                  <span>
                    {v.group ? v.group + "/" : ""}
                    {v.name}
                  </span>
                  {boundVariable === v.id && <Icon name="Check" size={12} />}
                </button>
              ))}
          </div>
          <div className="library-label">
            Toutes les bibliothèques <Icon name="ChevronDown" size={10} />
            <Icon name="LayoutGrid" size={13} />
          </div>
          <div className="swatches large">
            {palette
              .filter((c) => c.toLowerCase().includes(query.toLowerCase()))
              .map((c) => (
                <button
                  key={c}
                  aria-label={c}
                  title={c}
                  style={{ background: c }}
                  onClick={() => change(c)}
                />
              ))}
          </div>
          <div className="palette-title">iOS and iPadOS 27 / Colors</div>
          <div className="library-label">Accents</div>
          <div className="swatches large">
            {accents.map((c) => (
              <button
                key={c}
                aria-label={c}
                title={c}
                style={{ background: c }}
                onClick={() => change(c)}
              />
            ))}
          </div>
          <div className="library-label">Backgrounds</div>
          <div className="swatches large">
            {["#000000", "#1C1C1E", "#2C2C2E", "#FFFFFF", "#F2F2F7"].map((c) => (
              <button
                key={c}
                aria-label={c}
                title={c}
                style={{ background: c }}
                onClick={() => change(c)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
