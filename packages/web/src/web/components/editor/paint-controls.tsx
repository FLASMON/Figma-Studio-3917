import { useRef, useState } from "react";
import { Icon } from "./icons";
import type { Layer, Paint } from "./model";
import { gradientStops, paintBackground, imageFilter } from "./paint";
export function PaintControls({
  layer,
  update,
}: {
  layer: Layer;
  update: (p: Partial<Layer>) => void;
}) {
  const p = layer.paint!;
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(gradientStops(p, layer.fill)[0]!.id);
  const patch = (v: Partial<Paint>) => update({ paint: { ...p, ...v } });
  const stops = gradientStops(p, layer.fill);
  const changeStop = (id: string, v: Partial<(typeof stops)[number]>) =>
    patch({ stops: stops.map((s) => (s.id === id ? { ...s, ...v } : s)) });
  const source = p.src || (p.kind === "image" || p.kind === "pattern" ? layer.src : undefined);
  return (
    <div className="paint-controls">
      {p.kind === "gradient" ? (
        <>
          <div className="paint-toolbar">
            <select
              aria-label="Type de dégradé"
              value={p.gradient || "Linéaire"}
              onChange={(e) => patch({ gradient: e.target.value as Paint["gradient"] })}
            >
              {["Linéaire", "Radial", "Angulaire", "Diamant"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <button
              title="Inverser le dégradé"
              onClick={() =>
                patch({ stops: stops.map((s) => ({ ...s, position: 100 - s.position })).reverse() })
              }
            >
              <Icon name="ArrowRight" />
            </button>
            <button
              title="Tourner le dégradé"
              onClick={() => patch({ angle: ((p.angle ?? 90) + 90) % 360 })}
            >
              <Icon name="RotateCw" />
            </button>
          </div>
          <div
            className="gradient-preview"
            style={{ backgroundImage: paintBackground(layer), backgroundSize: "100% 100%" }}
          >
            {stops.map((s) => (
              <button
                key={s.id}
                aria-label={"Sélectionner le point " + s.position + "%"}
                title={"Sélectionner le point " + s.position + "%"}
                className={selected === s.id ? "active" : ""}
                style={{ left: `${s.position}%`, background: s.color }}
                onClick={() => setSelected(s.id)}
              />
            ))}
          </div>
          <label className="paint-number">
            Angle
            <input
              aria-label="Angle du dégradé"
              type="number"
              value={p.angle ?? 90}
              onChange={(e) => patch({ angle: +e.target.value })}
            />
            °
          </label>
          <div className="paint-points-heading">
            Points
            <button
              title="Ajouter un point"
              onClick={() => {
                const id = crypto.randomUUID();
                patch({ stops: [...stops, { id, position: 50, color: layer.fill, opacity: 100 }] });
                setSelected(id);
              }}
            >
              <Icon name="Plus" />
            </button>
          </div>
          {[...stops]
            .sort((a, b) => a.position - b.position)
            .map((s, i) => (
              <div key={s.id} className={"gradient-point " + (selected === s.id ? "active" : "")}>
                <label>
                  <input
                    aria-label={"Position du point " + (i + 1)}
                    type="number"
                    min="0"
                    max="100"
                    value={s.position}
                    onFocus={() => setSelected(s.id)}
                    onChange={(e) =>
                      changeStop(s.id, { position: Math.max(0, Math.min(100, +e.target.value)) })
                    }
                  />
                  %
                </label>
                <input
                  aria-label={"Couleur du point " + (i + 1)}
                  type="color"
                  value={s.color}
                  onChange={(e) => changeStop(s.id, { color: e.target.value })}
                />
                <input
                  aria-label={"Hex du point " + (i + 1)}
                  defaultValue={s.color.slice(1).toUpperCase()}
                  key={s.color}
                  onBlur={(e) => {
                    if (/^[a-f\d]{6}$/i.test(e.target.value))
                      changeStop(s.id, { color: "#" + e.target.value });
                    else e.target.value = s.color.slice(1).toUpperCase();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                />
                <label>
                  <input
                    aria-label={"Opacité du point " + (i + 1)}
                    type="number"
                    min="0"
                    max="100"
                    value={s.opacity}
                    onChange={(e) =>
                      changeStop(s.id, { opacity: Math.max(0, Math.min(100, +e.target.value)) })
                    }
                  />
                  %
                </label>
                <button
                  title={"Supprimer le point " + (i + 1)}
                  disabled={stops.length <= 2}
                  onClick={() => patch({ stops: stops.filter((v) => v.id !== s.id) })}
                >
                  <Icon name="Minus" size={13} />
                </button>
              </div>
            ))}
        </>
      ) : (
        <>
          {(p.kind === "image" || p.kind === "video") && (
            <div className="paint-toolbar">
              <select
                aria-label="Mode de l’image"
                value={p.imageMode || "Remplir"}
                onChange={(e) => patch({ imageMode: e.target.value as Paint["imageMode"] })}
              >
                {["Remplir", "Ajuster", "Recadrer", "Répéter"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <button
                title="Tourner l’image"
                onClick={() => patch({ angle: ((p.angle || 0) + 90) % 360 })}
              >
                <Icon name="RotateCw" />
              </button>
            </div>
          )}
          <div
            className={
              "paint-source checkerboard " + (p.kind === "pattern" ? "pattern-source" : "")
            }
          >
            {source && p.kind !== "video" && (
              <img src={source} alt="Source du remplissage" style={{ filter: imageFilter(p) }} />
            )}
            {source && p.kind === "video" && (
              <video aria-label="Aperçu de la vidéo" src={source} controls muted />
            )}
            {p.kind === "noise" && (
              <div
                className="noise-preview effect-noise"
                style={{ opacity: (p.noiseAmount ?? 50) / 100, backgroundColor: layer.fill }}
              />
            )}
            {p.kind !== "noise" && (
              <div className={source ? "source-buttons has-source" : "source-buttons"}>
                <button
                  className={p.kind === "pattern" ? "" : "primary"}
                  onClick={() => file.current?.click()}
                >
                  {p.kind === "pattern" ? (
                    <>
                      <Icon name="Copy" size={14} />
                      Sélectionner la source…
                    </>
                  ) : (
                    "Importer depuis l’ordinateur"
                  )}
                </button>
                {p.kind === "image" && (
                  <button
                    disabled
                    title="La génération IA de Figma n’est pas connectée ; utilisez l’import local."
                  >
                    <Icon name="Sparkles" size={14} />
                    Créer une image
                  </button>
                )}
              </div>
            )}
          </div>
          <input
            ref={file}
            type="file"
            className="native-color"
            aria-label="Importer une source de remplissage"
            accept={p.kind === "video" ? "video/mp4,video/webm" : "image/*"}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 2 * 1024 * 1024) {
                setError("Source trop volumineuse (2 Mo maximum pour la sauvegarde locale).");
                return;
              }
              if (!f.type.startsWith(p.kind === "video" ? "video/" : "image/")) {
                setError("Format de fichier non pris en charge.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                const value = String(reader.result);
                const used = Object.keys(localStorage).reduce(
                  (n, k) => n + (localStorage.getItem(k)?.length || 0),
                  0,
                );
                if (used + value.length * 2 > 4_000_000) {
                  setError("Stockage local insuffisant. Choisissez un fichier plus léger.");
                  return;
                }
                patch({
                  src: value,
                  ...(p.kind === "video" ? { videoSrc: value } : { imageSrc: value }),
                });
                setError("");
              };
              reader.onerror = () => setError("Impossible de lire le fichier.");
              reader.readAsDataURL(f);
              e.target.value = "";
            }}
          />
          {error && <p role="alert">{error}</p>}
          {p.kind === "pattern" && (
            <div className="pattern-settings">
              <div className="pattern-setting">
                Type de panneau
                <span className="pattern-type">
                  <button
                    title="Répétition droite"
                    className={!p.stagger ? "active" : ""}
                    onClick={() => patch({ stagger: false })}
                  >
                    <Icon name="Grip" />
                  </button>
                  <button
                    title="Répétition décalée"
                    className={p.stagger ? "active" : ""}
                    onClick={() => patch({ stagger: true })}
                  >
                    <Icon name="LayoutGrid" />
                  </button>
                </span>
              </div>
              {[
                ["Échelle", "scale", 100],
                ["Espacement X", "spacingX", 0],
                ["Espacement Y", "spacingY", 0],
              ].map(([name, key, def]) => (
                <label key={String(key)}>
                  {name}
                  <span>
                    <input
                      aria-label={String(name)}
                      type="number"
                      min={key === "scale" ? 1 : 0}
                      max="1000"
                      value={p[key as "scale"] ?? def}
                      onChange={(e) =>
                        patch({ [String(key)]: Math.max(key === "scale" ? 1 : 0, +e.target.value) })
                      }
                    />
                    %
                  </span>
                </label>
              ))}
              <label>
                Alignement
                <div className="pattern-align">
                  {Array.from({ length: 9 }, (_, i) => (
                    <button
                      key={i}
                      title={"Alignement du motif " + (i + 1)}
                      className={(p.alignment ?? 0) === i ? "active" : ""}
                      onClick={() => patch({ alignment: i })}
                    >
                      ·
                    </button>
                  ))}
                </div>
              </label>
            </div>
          )}
          {p.kind === "image" && (
            <div className="image-adjustments">
              {[
                "Exposition",
                "Contraste",
                "Saturation",
                "Température",
                "Teinte",
                "Surlignements",
                "Ombres",
              ].map((name) => (
                <label key={name}>
                  {name}
                  <input
                    aria-label={name}
                    type="range"
                    min="-100"
                    max="100"
                    value={p.adjustments?.[name] || 0}
                    onChange={(e) =>
                      patch({ adjustments: { ...p.adjustments, [name]: +e.target.value } })
                    }
                  />
                </label>
              ))}
              <button className="wide-button" onClick={() => patch({ adjustments: {} })}>
                Réinitialiser les réglages
              </button>
              <small>Température, surlignements et ombres : approximation visuelle.</small>
            </div>
          )}
          {p.kind === "noise" && (
            <>
              {[
                ["Taille du bruit", "noiseSize", 2],
                ["Intensité du bruit", "noiseAmount", 50],
              ].map(([label, key, def]) => (
                <label className="paint-number" key={String(key)}>
                  {label}
                  <input
                    aria-label={String(label)}
                    type="number"
                    min="1"
                    max="100"
                    value={p[key as "noiseSize"] ?? def}
                    onChange={(e) =>
                      patch({ [String(key)]: Math.max(1, Math.min(100, +e.target.value)) })
                    }
                  />
                </label>
              ))}
            </>
          )}
          {p.kind === "video" && (
            <small>
              Vidéo locale lue dans le canevas. Les exports statiques ne contiennent pas la vidéo.
            </small>
          )}
        </>
      )}
    </div>
  );
}
