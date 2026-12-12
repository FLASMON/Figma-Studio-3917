import { useEffect, useState } from "react";
import { Icon } from "./icons";
import type { Layer, LayoutGuide } from "./model";
import { rgba } from "./paint";
export const defaultGuide = (): LayoutGuide => ({
  visible: true,
  size: 10,
  color: "#FF0000",
  opacity: 10,
  type: "Grille",
  count: 12,
  sizing: "Étirement",
  margin: 0,
  gutter: 20,
});
export function LayoutGuides({
  layer,
  update,
}: {
  layer?: Layer;
  update: (v: Partial<Layer>) => void;
}) {
  const [expanded, setExpanded] = useState(false),
    [open, setOpen] = useState(-1);
  const list = layer?.grid ? [layer.grid, ...(layer.guides || [])] : [];
  useEffect(() => {
    setOpen(-1);
  }, [layer?.id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const save = (items: LayoutGuide[]) => update({ grid: items[0], guides: items.slice(1) });
  const patch = (i: number, v: Partial<LayoutGuide>) =>
    save(list.map((g, n) => (i === n ? { ...g, ...v } : g)));
  const add = () => {
    if (!layer) return;
    save([...list, defaultGuide()]);
    setExpanded(true);
    setOpen(list.length);
  };
  const current = list[open];
  const field = (label: string, key: keyof LayoutGuide, value: number, min = 0) => (
    <label className="guide-field">
      {label}
      <input
        aria-label={label === "Taille" ? "Maille" : label}
        type="number"
        min={min}
        value={value}
        onChange={(e) => patch(open, { [key]: Math.max(min, +e.target.value) })}
      />
    </label>
  );
  return (
    <section className="property-section guide-section">
      <div className="section-heading">
        <button onClick={() => setExpanded(!expanded)}>Guide de mise en page</button>
        <button title="Créer une grille" disabled={!layer} onClick={add}>
          <Icon name="Plus" size={14} />
        </button>
      </div>
      {expanded && (
        <>
          <label className="checkbox-label">
            <input
              aria-label="Afficher la grille"
              type="checkbox"
              checked={layer?.grid?.visible || false}
              onChange={(e) => {
                if (!list.length) save([{ ...defaultGuide(), visible: e.target.checked }]);
                else patch(0, { visible: e.target.checked });
              }}
            />
            Afficher la grille
          </label>
          {list.map((g, i) => (
            <div className="guide-row" key={i}>
              <button
                className="blue-icon"
                title={"Configurer le guide " + (i + 1)}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                <Icon
                  name={
                    g.type === "Colonnes"
                      ? "AlignStartVertical"
                      : g.type === "Lignes"
                        ? "AlignStartHorizontal"
                        : "LayoutGrid"
                  }
                  size={15}
                />
              </button>
              <button className="guide-summary" onClick={() => setOpen(open === i ? -1 : i)}>
                {g.type === "Colonnes" || g.type === "Lignes"
                  ? `${g.count ?? 12} ${g.type.toLowerCase()}`
                  : `Grille ${g.size} px`}
                <Icon name="ChevronDown" size={12} />
              </button>
              <button
                title={"Visibilité du guide " + (i + 1)}
                onClick={() => patch(i, { visible: !g.visible })}
              >
                <Icon name={g.visible ? "Eye" : "EyeOff"} size={13} />
              </button>
              <button
                title={"Supprimer le guide " + (i + 1)}
                onClick={() => {
                  save(list.filter((_, n) => n !== i));
                  setOpen(-1);
                }}
              >
                <Icon name="Minus" size={13} />
              </button>
            </div>
          ))}
          {open < 0 && layer?.grid && (
            <label className="property-input">
              Maille
              <input
                aria-label="Maille"
                type="number"
                min="2"
                value={layer.grid.size}
                onChange={(e) => patch(0, { size: Math.max(2, +e.target.value) })}
              />
            </label>
          )}
        </>
      )}
      {current && (
        <div className="guide-popup" onPointerDown={(e) => e.stopPropagation()}>
          <div className="guide-popup-header">
            <select
              aria-label="Type de guide"
              value={current.type || "Grille"}
              onChange={(e) => patch(open, { type: e.target.value as LayoutGuide["type"] })}
            >
              {["Grille", "Colonnes", "Lignes"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <button title="Fermer le guide" onClick={() => setOpen(-1)}>
              <Icon name="X" size={16} />
            </button>
          </div>
          <div className="guide-popup-body">
            {(current.type || "Grille") === "Grille"
              ? field("Taille", "size", current.size, 2)
              : field("Compte", "count", current.count ?? 12, 1)}
            <label className="guide-field">
              Couleur
              <span className="guide-color">
                <input
                  aria-label="Couleur du guide"
                  type="color"
                  value={current.color.slice(0, 7)}
                  onChange={(e) => patch(open, { color: e.target.value })}
                />
                <input
                  aria-label="Hex du guide"
                  key={current.color}
                  defaultValue={current.color.slice(1, 7).toUpperCase()}
                  onBlur={(e) => {
                    if (/^[a-f\d]{6}$/i.test(e.target.value))
                      patch(open, { color: "#" + e.target.value });
                    else e.target.value = current.color.slice(1, 7).toUpperCase();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                />
                <input
                  aria-label="Opacité du guide"
                  type="number"
                  min="0"
                  max="100"
                  value={current.opacity ?? 10}
                  onChange={(e) =>
                    patch(open, { opacity: Math.max(0, Math.min(100, +e.target.value)) })
                  }
                />
                %
              </span>
            </label>
            {current.type && current.type !== "Grille" && (
              <>
                <label className="guide-field">
                  Type
                  <select
                    aria-label="Disposition du guide"
                    value={current.sizing || "Étirement"}
                    onChange={(e) =>
                      patch(open, { sizing: e.target.value as LayoutGuide["sizing"] })
                    }
                  >
                    {["Étirement", "Gauche", "Centre", "Droite"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {current.sizing === "Étirement" || !current.sizing ? (
                  <label className="guide-field">
                    {current.type === "Lignes" ? "Hauteur" : "Largeur"}
                    <input aria-label="Dimension automatique" value="Auto" readOnly />
                  </label>
                ) : (
                  field(
                    current.type === "Lignes" ? "Hauteur" : "Largeur",
                    "width",
                    current.width ?? 80,
                    1,
                  )
                )}
                {field("Marge", "margin", current.margin ?? 0)}
                {field("Gouttière", "gutter", current.gutter ?? 20)}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
export function GuideOverlay({ guide: g, layer: l }: { guide: LayoutGuide; layer: Layer }) {
  const color = g.opacity === undefined ? g.color : rgba(g.color.slice(0, 7), g.opacity);
  if (!g.visible) return null;
  if (!g.type || g.type === "Grille")
    return (
      <div
        className="layout-guide"
        style={{
          backgroundSize: `${g.size}px ${g.size}px`,
          backgroundImage: `linear-gradient(to right,${color} 1px,transparent 1px),linear-gradient(to bottom,${color} 1px,transparent 1px)`,
        }}
      />
    );
  const horizontal = g.type === "Colonnes",
    count = Math.max(1, Math.min(200, g.count ?? 12)),
    margin = g.margin ?? 0,
    gutter = g.gutter ?? 20,
    dimension = horizontal ? l.w : l.h;
  const width =
    g.sizing === "Étirement" || !g.sizing
      ? Math.max(0, (dimension - 2 * margin - (count - 1) * gutter) / count)
      : (g.width ?? 80);
  const total = count * width + (count - 1) * gutter;
  const start =
    g.sizing === "Centre"
      ? (dimension - total) / 2
      : g.sizing === "Droite"
        ? dimension - margin - total
        : margin;
  return (
    <div className="layout-guide guide-stripes">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            background: color,
            ...(horizontal
              ? { left: start + i * (width + gutter), width, top: 0, bottom: 0 }
              : { top: start + i * (width + gutter), height: width, left: 0, right: 0 }),
          }}
        />
      ))}
    </div>
  );
}
