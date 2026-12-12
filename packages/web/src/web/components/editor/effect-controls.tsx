import { useState } from "react";
import { Icon } from "./icons";
import type { EffectKind, Layer, LayerEffect } from "./model";
const kinds: EffectKind[] = [
  "Ombre interne",
  "Ombre portée",
  "Calque de floutage",
  "Flou de fond",
  "Bruit",
  "Texture",
  "Verre",
  "Shader",
];
export function EffectControls({
  layer,
  update,
}: {
  layer: Layer | undefined;
  update: (p: Partial<Layer>) => void;
}) {
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const effects = layer?.effects || [];
  const patch = (id: string, p: Partial<LayerEffect>) =>
    update({ effects: effects.map((e) => (e.id === id ? { ...e, ...p } : e)) });
  const add = (type: EffectKind) => {
    update({
      effects: [
        ...effects,
        {
          id: crypto.randomUUID(),
          type,
          visible: true,
          amount: type === "Bruit" || type === "Texture" ? 20 : 8,
          x: 0,
          y: 4,
          color: "#00000066",
        },
      ],
    });
    setMenu(false);
  };
  return (
    <div className="effects-control">
      <div className="section-heading">
        <strong>Effets</strong>
        <button title="Ajouter un effet" onClick={() => setMenu(!menu)}>
          <Icon name="Plus" size={14} />
        </button>
      </div>
      {effects.map((e) => (
        <div key={e.id}>
          <div className="effect-row">
            <button onClick={() => setEditing(editing === e.id ? null : e.id)}>
              <Icon
                name={
                  e.type.includes("Ombre") ? "Square" : e.type === "Verre" ? "Circle" : "LayoutGrid"
                }
                size={13}
              />
              {e.type}
            </button>
            <button
              title="Afficher/masquer l’effet"
              onClick={() => patch(e.id, { visible: !e.visible })}
            >
              <Icon name={e.visible ? "Eye" : "EyeOff"} size={13} />
            </button>
            <button
              title="Supprimer l’effet"
              onClick={() => update({ effects: effects.filter((f) => f.id !== e.id) })}
            >
              <Icon name="Minus" size={13} />
            </button>
          </div>
          {editing === e.id && (
            <div className="effect-settings">
              <label>
                Intensité
                <input
                  aria-label="Intensité de l’effet"
                  type="number"
                  min="0"
                  max="100"
                  value={e.amount}
                  onChange={(v) => patch(e.id, { amount: Math.max(0, Number(v.target.value)) })}
                />
              </label>
              {e.type.includes("Ombre") && (
                <>
                  <label>
                    X
                    <input
                      aria-label="Décalage X de l’ombre"
                      type="number"
                      value={e.x}
                      onChange={(v) => patch(e.id, { x: Number(v.target.value) })}
                    />
                  </label>
                  <label>
                    Y
                    <input
                      aria-label="Décalage Y de l’ombre"
                      type="number"
                      value={e.y}
                      onChange={(v) => patch(e.id, { y: Number(v.target.value) })}
                    />
                  </label>
                  <label>
                    Couleur
                    <input
                      aria-label="Couleur de l’ombre"
                      value={e.color}
                      onChange={(v) => patch(e.id, { color: v.target.value })}
                    />
                  </label>
                </>
              )}
            </div>
          )}
        </div>
      ))}
      {menu && (
        <div className="effect-menu">
          {kinds.map((k) => (
            <button key={k} onClick={() => add(k)}>
              <Icon name={k === "Verre" ? "Circle" : "Square"} size={12} />
              {k}
              {k === "Shader" && <span>Bêta</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
