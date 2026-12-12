import { useState } from "react";
import { Icon, type icons } from "./icons";
import type { VectorEditor, VectorMode } from "./use-vector-editor";
const modes: { mode: VectorMode; icon: keyof typeof icons; title: string }[] = [
  { mode: "Déplacer", icon: "VectorMove", title: "Déplacer les points et les poignées (V)" },
  { mode: "Lasso", icon: "Lasso", title: "Sélectionner des points au lasso" },
  { mode: "Peinture", icon: "PaintBucket", title: "Remplir ou vider une forme fermée" },
  { mode: "Courber", icon: "Spline", title: "Courber un point : clic pour lisser ou redresser" },
  { mode: "Couper", icon: "Scissors", title: "Couper le tracé au point cliqué" },
  { mode: "Effacer", icon: "Eraser", title: "Effacer le point cliqué" },
];
/** Barre flottante du mode d’édition vectorielle, affichée au-dessus de la barre d’outils. */
export function VectorToolbar({
  editor: v,
  canClose,
}: {
  editor: VectorEditor;
  canClose: boolean;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <div
      className="vector-toolbar"
      role="toolbar"
      aria-label="Édition vectorielle"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {modes.map((m, i) => (
        <span
          key={m.mode}
          className={i === 2 ? "vector-tool-group separated" : "vector-tool-group"}
        >
          <button
            title={m.title}
            className={v.mode === m.mode ? "active" : ""}
            aria-pressed={v.mode === m.mode}
            onClick={() => v.setMode(m.mode)}
          >
            <Icon name={m.icon} size={15} />
            <span>{m.mode}</span>
          </button>
        </span>
      ))}
      <span className="vector-tool-group separated">
        <button
          title="Plus d’options"
          className={menu ? "opened" : ""}
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          <span>Plus d’options</span>
          <Icon name="ChevronDown" size={11} />
        </button>
      </span>
      <button className="vector-close" title="Terminer la modification (Échap)" onClick={v.end}>
        <Icon name="X" size={15} />
      </button>
      {menu && (
        <div className="vector-options floating-menu" role="menu">
          {[
            { label: "Tout sélectionner", kbd: "Ctrl+A", run: v.selectAll, disabled: false },
            { label: "Fermer le tracé", kbd: "", run: v.close, disabled: !canClose },
            {
              label: "Supprimer les points sélectionnés",
              kbd: "Suppr",
              run: () => v.erase(),
              disabled: !v.nodesSelected.length,
            },
            { label: "Terminer la modification", kbd: "Échap", run: v.end, disabled: false },
          ].map((o) => (
            <button
              key={o.label}
              role="menuitem"
              disabled={o.disabled}
              onClick={() => {
                o.run();
                setMenu(false);
              }}
            >
              {o.label}
              {o.kbd && <kbd>{o.kbd}</kbd>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
