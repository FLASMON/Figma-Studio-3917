import { useEffect, useState } from "react";
import { Icon } from "./icons";
import type { Layer } from "./model";
import type { VectorEditor } from "./use-vector-editor";
function NumberField({
  label,
  value,
  onCommit,
  icon,
  disabled = value === null,
}: {
  label: string;
  value: number | null;
  onCommit: (n: number) => void;
  icon?: React.ReactNode;
  disabled?: boolean;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  useEffect(() => setText(value === null ? "" : String(value)), [value]);
  const commit = () => {
    if (text.trim() !== "" && Number.isFinite(Number(text)) && Number(text) !== value)
      onCommit(Number(text));
    else setText(value === null ? "" : String(value));
  };
  return (
    <label className="property-input">
      <span>{icon || label}</span>
      <input
        aria-label={label}
        value={text}
        disabled={disabled}
        placeholder={value === null && !disabled ? "Mixte" : undefined}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </label>
  );
}
const mirrorIcon = (kind: "none" | "angle" | "both") => (
  <svg width="22" height="12" viewBox="0 0 22 12" aria-hidden="true">
    <path
      d={
        kind === "none"
          ? "M2 9 L11 6 L18 2"
          : kind === "angle"
            ? "M3 8 L11 5 L17 2.5"
            : "M2 9 Q11 1 20 9"
      }
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <circle
      cx="11"
      cy={kind === "both" ? 5 : kind === "angle" ? 5 : 6}
      r="1.8"
      fill="currentColor"
    />
    <circle cx="2.5" cy="9" r="1.3" fill="none" stroke="currentColor" />
    <circle
      cx={kind === "none" ? 18 : kind === "angle" ? 17 : 19.5}
      cy={kind === "both" ? 9 : 2.5}
      r="1.3"
      fill="none"
      stroke="currentColor"
    />
  </svg>
);
/** Panneau « Vecteur » affiché pendant l’édition des points, comme dans Figma. */
export function VectorPanel({ layer, editor: v }: { layer: Layer; editor: VectorEditor }) {
  const nodes = v.picked.length ? v.picked : layer.vector?.nodes || [];
  const mirror =
    nodes.length && nodes.every((n) => (n.mirror || "both") === (nodes[0]!.mirror || "both"))
      ? nodes[0]!.mirror || "both"
      : null;
  const radii = nodes.map((n) => n.radius ?? layer.vector?.cornerRadius ?? 0);
  const radius = radii.length && radii.every((r) => r === radii[0]) ? radii[0]! : null;
  return (
    <section className="property-section vector-panel">
      <div className="vector-heading">Vecteur</div>
      <div className="sub-label">Alignement</div>
      <div className="alignment">
        {(
          [
            ["AlignStartVertical", "left", "Aligner les points à gauche"],
            ["AlignCenterVertical", "center", "Centrer les points horizontalement"],
            ["AlignEndVertical", "right", "Aligner les points à droite"],
            ["AlignStartHorizontal", "top", "Aligner les points en haut"],
            ["AlignCenterHorizontal", "middle", "Centrer les points verticalement"],
            ["AlignEndHorizontal", "bottom", "Aligner les points en bas"],
          ] as const
        ).map(([icon, side, title]) => (
          <button key={side} title={title} onClick={() => v.alignNodes(side)}>
            <Icon name={icon} size={15} />
          </button>
        ))}
      </div>
      <div className="sub-label">Position</div>
      <div className="field-row">
        <NumberField
          label="X"
          value={v.position?.x ?? null}
          onCommit={(n) => v.coordinate("x", n)}
        />
        <NumberField
          label="Y"
          value={v.position?.y ?? null}
          onCommit={(n) => v.coordinate("y", n)}
        />
      </div>
      <div className="sub-label">Synchronisation</div>
      <div className="vector-sync" role="radiogroup" aria-label="Synchronisation des poignées">
        {(
          [
            ["none", "Aucune synchronisation"],
            ["angle", "Synchroniser l’angle"],
            ["both", "Synchroniser l’angle et la longueur"],
          ] as const
        ).map(([kind, title]) => (
          <label key={kind} title={title} className={mirror === kind ? "active" : ""}>
            <input
              type="radio"
              name="vector-mirror"
              className="vector-radio"
              aria-label={title}
              checked={mirror === kind}
              onChange={() => v.sync(kind)}
            />
            {mirrorIcon(kind)}
          </label>
        ))}
      </div>
      <div className="sub-label">Rayon d’angle</div>
      <div className="field-row vector-radius">
        <NumberField
          label="Rayon d’angle"
          icon={<Icon name="Frame" size={12} />}
          value={radius}
          disabled={false}
          onCommit={(n) => v.radius(n)}
        />
      </div>
    </section>
  );
}
