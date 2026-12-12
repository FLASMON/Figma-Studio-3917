import { Icon } from "./icons";

type Side = "left" | "right" | "both";

export function PanelToggle<S extends Side>({ side, open, onClick }: {
  side: S;
  open: boolean;
  onClick: (side: S) => void;
}) {
  const both = side === "both";
  const label = both
    ? "Afficher ou masquer les panneaux"
    : `${open ? "Réduire" : "Afficher"} le panneau ${side === "left" ? "gauche" : "droit"}`;
  return (
    <button
      className={`panel-toggle panel-toggle-${side}`}
      title={label}
      aria-label={label}
      aria-expanded={both ? undefined : open}
      aria-controls={both ? "panel-left panel-right" : `panel-${side}`}
      onClick={() => onClick(side)}
    >
      <Icon name={both ? "Columns3" : side === "left" ? "PanelLeft" : "PanelRight"} size={14} />
    </button>
  );
}
