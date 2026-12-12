import { useState, type ReactNode } from "react";
import {
  AlignVerticalSpaceAround,
  CornerDownLeft,
  ChevronsUpDown,
  Focus,
  FlipHorizontal2,
  FlipVertical2,
  LayoutGrid,
  Maximize,
  RotateCw,
  SlidersHorizontal,
} from "lucide-react";
import { Icon } from "./icons";
import type { Layer } from "./model";

function Num({
  label,
  prefix,
  value,
  change,
  suffix,
}: {
  label: string;
  prefix: ReactNode;
  value: number;
  change: (n: number) => void;
  suffix?: string;
}) {
  return (
    <label className="reference-num">
      <span aria-hidden="true">{prefix}</span>
      <input
        className={suffix ? "unit-input" : undefined}
        aria-label={label}
        value={value}
        inputMode="decimal"
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) change(n);
        }}
      />
      {suffix && <span>{suffix}</span>}
    </label>
  );
}
const positionIcons = [
  "AlignStartVertical",
  "AlignCenterVertical",
  "AlignEndVertical",
  "AlignStartHorizontal",
  "AlignCenterHorizontal",
  "AlignEndHorizontal",
] as const;
const posLabels = [
  "Aligner à gauche",
  "Centrer horizontalement",
  "Aligner à droite",
  "Aligner en haut",
  "Centrer verticalement",
  "Aligner en bas",
];
const posKeys = ["left", "center", "right", "top", "middle", "bottom"];
export function PositionFields({
  layer: l,
  update,
  align,
}: {
  layer?: Layer;
  update: (l: Partial<Layer>) => void;
  align: (s: string) => void;
}) {
  const [more, setMore] = useState(false);
  return (
    <div className="reference-fields">
      <div className="sub-label">Alignement</div>
      <div className="reference-align">
        {[0, 3].map((i) => (
          <div className="segments" key={i}>
            {positionIcons.slice(i, i + 3).map((icon, j) => (
              <button key={icon} title={posLabels[i + j]} onClick={() => align(posKeys[i + j]!)}>
                <Icon name={icon} size={15} />
              </button>
            ))}
          </div>
        ))}
        <button title="Options d’alignement" aria-expanded={more} onClick={() => setMore(!more)}>
          <AlignVerticalSpaceAround size={14} />
        </button>
      </div>
      {more && (
        <div className="segments">
          <button onClick={() => align("center")}>Centrer horizontalement</button>
          <button onClick={() => align("middle")}>Centrer verticalement</button>
        </div>
      )}
      <div className="sub-label">Position</div>
      <div className="reference-two coordinates">
        <Num label="X" prefix="X" value={l?.x ?? 0} change={(x) => update({ x })} />
        <Num label="Y" prefix="Y" value={l?.y ?? 0} change={(y) => update({ y })} />
      </div>
      <div className="sub-label">Rotation</div>
      <div className="reference-two">
        <Num
          label="Rotation"
          prefix="∠"
          suffix="°"
          value={l?.rotation ?? 0}
          change={(rotation) => update({ rotation })}
        />
        <div className="segments">
          <button
            title="Pivoter de 90°"
            onClick={() => update({ rotation: ((l?.rotation ?? 0) + 90) % 360 })}
          >
            <RotateCw size={14} />
          </button>
          <button
            title="Retourner horizontalement"
            aria-pressed={!!l?.flipX}
            onClick={() => update({ flipX: !l?.flipX })}
          >
            <FlipHorizontal2 size={14} />
          </button>
          <button
            title="Retourner verticalement"
            aria-pressed={!!l?.flipY}
            onClick={() => update({ flipY: !l?.flipY })}
          >
            <FlipVertical2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
export function PositionAction({ focus }: { focus: () => void }) {
  return (
    <button title="Cadrer la sélection" onClick={focus}>
      <Focus size={15} />
    </button>
  );
}
const flows = [
  ["free", "Libre"],
  ["vertical", "Vertical"],
  ["horizontal", "Horizontal"],
  ["grid", "Grille"],
] as const;
function FlowGlyph({ flow }: { flow: (typeof flows)[number][0] }) {
  if (flow === "grid") return <LayoutGrid size={15} />;
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {flow === "free" ? (
        <>
          <circle cx="4" cy="4" r="2" />
          <circle cx="11" cy="6" r="2" />
          <circle cx="6" cy="11" r="2" />
        </>
      ) : (
        <g transform={flow === "horizontal" ? "translate(0 16) rotate(-90)" : undefined}>
          <rect x="2.5" y="2.5" width="4" height="4" rx="1.2" />
          <rect x="2.5" y="9.5" width="4" height="4" rx="1.2" />
          <path d="M11 3v10m-2-2 2 2 2-2" />
        </g>
      )}
    </svg>
  );
}
export function LayoutFields({
  layer: l,
  update,
}: {
  layer?: Layer;
  update: (l: Partial<Layer>) => void;
}) {
  const [advanced, setAdvanced] = useState(false);
  const [ratio, setRatio] = useState(false);
  const currentFlow = l?.flow ?? "free";
  const w = l?.w ?? 1920,
    h = l?.h ?? 909;
  return (
    <div className="reference-fields">
      <div className="sub-label">Flux</div>
      <div className="reference-control">
        <fieldset className="segments flow-segments" aria-label="Flux">
          {flows.map(([id, label]) => (
            <button
              key={id}
              title={label}
              aria-pressed={currentFlow === id}
              onClick={() => update({ flow: id })}
            >
              <FlowGlyph flow={id} />
            </button>
          ))}
        </fieldset>
        <button
          title="Changer l’axe du flux"
          onClick={() => update({ flow: currentFlow === "horizontal" ? "vertical" : "horizontal" })}
        >
          <CornerDownLeft size={14} />
        </button>
      </div>
      <div className="sub-label">Redimensionnement</div>
      <div className="reference-control">
        <div className="reference-two">
          {(["W", "H"] as const).map((axis) => {
            const horizontal = axis === "W",
              key = horizontal ? "layoutWidth" : "layoutHeight";
            return (
              <div className="resize-dimension" key={axis}>
                <Num
                  label={axis}
                  prefix={axis}
                  value={horizontal ? w : h}
                  change={(v) => {
                    const n = Math.max(1, v);
                    update(
                      horizontal
                        ? {
                            w: n,
                            ...(ratio ? { h: Math.max(1, Math.round((n * h) / w)) } : {}),
                            layoutWidth: "fixed",
                          }
                        : {
                            h: n,
                            ...(ratio ? { w: Math.max(1, Math.round((n * w) / h)) } : {}),
                            layoutHeight: "fixed",
                          },
                    );
                  }}
                />
                {horizontal && l?.[key] && l[key] !== "fixed" && (
                  <span className="resize-mode-text" aria-hidden="true">
                    {l[key] === "fill" ? "Re…" : "Ép…"}
                  </span>
                )}
                <select
                  aria-label={
                    horizontal ? "Redimensionnement horizontal" : "Redimensionnement vertical"
                  }
                  value={l?.[key] ?? "fixed"}
                  onChange={(e) => update({ [key]: e.target.value })}
                >
                  <option value="fixed">Fixe</option>
                  <option value="hug">Épouser le contenu</option>
                  {l?.layoutOwner && <option value="fill">Remplir le conteneur</option>}
                </select>
              </div>
            );
          })}
        </div>
        <button
          title="Verrouiller les proportions"
          aria-pressed={ratio}
          onClick={() => setRatio(!ratio)}
        >
          <Maximize size={14} />
        </button>
      </div>
      <div className="reference-control alignment-space">
        <div className="reference-two">
          <div>
            <div className="sub-label">Alignement</div>
            <div className="reference-align-grid">
              {Array.from({ length: 9 }, (_, i) => (
                <button
                  title={`Position ${i + 1}`}
                  aria-pressed={(l?.layoutAlign ?? 4) === i}
                  key={i}
                  onClick={() => update({ layoutAlign: i })}
                >
                  {(l?.layoutAlign ?? 4) === i ? (
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M4 2.5h4M2 6h8M4 9.5h4" />
                    </svg>
                  ) : (
                    "·"
                  )}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="sub-label">Espace</div>
            <div className="resize-dimension">
              <Num
                label="Espacement"
                prefix={<ChevronsUpDown size={13} />}
                value={l?.gap ?? 60}
                change={(gap) => update({ gap, layoutGapMode: "fixed" })}
              />
              <select
                aria-label="Mode d’espacement"
                value={l?.layoutGapMode ?? "fixed"}
                onChange={(e) => update({ layoutGapMode: e.target.value as "fixed" | "auto" })}
              >
                <option value="fixed">Fixe</option>
                <option value="auto">Auto</option>
              </select>
            </div>
          </div>
        </div>
        <button
          title="Options de mise en page"
          aria-expanded={advanced}
          onClick={() => setAdvanced(!advanced)}
        >
          <SlidersHorizontal size={14} />
        </button>
      </div>
      {advanced && (
        <>
          <div className="sub-label">Marge</div>
          <div className="reference-two">
            <Num
              label="Marge horizontale"
              prefix="↔"
              value={l?.paddingX ?? 0}
              change={(paddingX) => update({ paddingX: Math.max(0, paddingX) })}
            />
            <Num
              label="Marge verticale"
              prefix="↕"
              value={l?.paddingY ?? 0}
              change={(paddingY) => update({ paddingY: Math.max(0, paddingY) })}
            />
          </div>
          <label className="checkbox-label">
            <input
              type="checkbox"
              aria-label="Masquer le contenu extérieur"
              checked={!!l?.clip}
              onChange={(e) => update({ clip: e.target.checked })}
            />
            Masquer le contenu extérieur
          </label>
        </>
      )}
    </div>
  );
}
