import { PositionFields, PositionAction, LayoutFields } from "./position-layout-panel";
import { appendFill } from "./fill-stack";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { EffectControls } from "./effect-controls";
import { DevInspector } from "./dev-mode";
import { LayoutGuides } from "./layout-guides";
import { FillRows, BlendControl } from "./paint-properties";
import type { Layer } from "./model";
import { VectorPanel } from "./vector-properties";
import { hasFill, type VectorEditor } from "./use-vector-editor";
function Field({
  label,
  value,
  onChange,
  prefix,
}: {
  label: string;
  value: number | string;
  onChange: (v: string) => void;
  prefix?: React.ReactNode;
}) {
  return (
    <label className="property-input">
      <span aria-hidden="true">{prefix || label}</span>
      <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
export function Properties({
  layer,
  update,
  onColor,
  mode,
  setMode,
  onExport,
  zoom,
  setZoom,
  share,
  present,
  align,
  menu,
  setMenu,
  profileName,
  profile,
  preview,
  notify,
  onHelp,
  vector,
  focusSelection,
  createLayout,
}: {
  layer: Layer | undefined;
  update: (patch: Partial<Layer>) => void;
  onColor: (target: string) => void;
  mode: string;
  setMode: (s: string) => void;
  onExport: (s: string) => void;
  zoom: number;
  setZoom: (n: number) => void;
  share: () => void;
  present: () => void;
  align: (s: string) => void;
  menu: string | null;
  setMenu: (s: string | null) => void;
  profileName: string;
  profile: () => void;
  preview: () => void;
  notify: (s: string) => void;
  onHelp: () => void;
  vector?: VectorEditor;
  focusSelection: () => void;
  createLayout?: () => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([
    "Position",
    "Mise en page automatique",
    "Apparence",
    "Remplissage",
  ]);
  const [format, setFormat] = useState("PNG");
  const editingVector = !!layer?.vector && vector?.editingId === layer.id;
  const isVector = !!layer?.vector;
  useEffect(() => {
    if (isVector) setExpanded((v) => (v.includes("Tracé") ? v : [...v, "Tracé"]));
  }, [layer?.id, isVector]);
  const open = (s: string) => setExpanded((v) => (v.includes(s) ? v : [...v, s]));
  const toggle = (s: string) =>
    setExpanded((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]));
  const section = (name: string, content: React.ReactNode, extra?: React.ReactNode) => (
    <section
      className={`property-section${name === "Position" || name === "Mise en page automatique" ? " reference-section" : ""}`}
    >
      <div className="section-heading">
        <button onClick={() => toggle(name)}>{name}</button>
        {extra || (
          <button title={"Afficher " + name} onClick={() => toggle(name)}>
            <Icon name="Plus" size={14} />
          </button>
        )}
      </div>
      {expanded.includes(name) && content}
    </section>
  );
  return (
    <aside className="properties">
      <div className="right-top">
        <button className="avatar" title="Profil local" onClick={profile}>
          {profileName.charAt(0).toUpperCase()}
          <Icon name="ChevronDown" size={9} />
        </button>
        <div className="right-actions">
          <button title="Présenter" onClick={present}>
            <Icon name="Play" size={15} />
          </button>
          <button
            title="Options de présentation"
            className={menu === "present" ? "presentation-chevron opened" : "presentation-chevron"}
            onClick={() => setMenu(menu === "present" ? null : "present")}
          >
            <Icon name="ChevronDown" size={11} />
          </button>
          <button className="share-button" onClick={share}>
            Partager
          </button>
        </div>
      </div>
      {menu === "present" && (
        <div className="present-menu floating-menu">
          <button
            className="selected-menu"
            onClick={() => {
              present();
              setMenu(null);
            }}
          >
            <Icon name="Check" />
            <Icon name="Play" />
            Présenter<kbd>Ctrl+Alt+↵</kbd>
          </button>
          <button
            onClick={() => {
              preview();
              setMenu(null);
            }}
          >
            <span className="menu-check" />
            <Icon name="Image" />
            Aperçu<kbd>⇧Espace</kbd>
          </button>
        </div>
      )}
      <div className="design-tabs">
        <button className={mode !== "prototype" ? "chosen" : ""} onClick={() => setMode("design")}>
          Design
        </button>
        <button
          className={mode === "prototype" ? "chosen" : ""}
          onClick={() => setMode("prototype")}
        >
          Prototype
        </button>
        <div className="zoom-control">
          <input
            aria-label="Zoom"
            value={Math.round(zoom * 100)}
            onChange={(e) =>
              setZoom(Math.max(0.02, Math.min(3, (Number(e.target.value) || 8) / 100)))
            }
          />
          %<Icon name="ChevronDown" size={10} />
          <select
            aria-label="Préréglages de zoom"
            value=""
            onChange={(e) => setZoom(Number(e.target.value))}
          >
            <option value="">Zoom</option>
            <option value=".08">8 %</option>
            <option value=".1">10 %</option>
            <option value=".25">25 %</option>
            <option value=".5">50 %</option>
            <option value="1">100 %</option>
          </select>
        </div>
      </div>
      {mode === "prototype" ? (
        <>
          <section
            className={`property-section${name === "Position" || name === "Mise en page automatique" ? " reference-section" : ""}`}
          >
            <div className="section-heading">Prototype</div>
            <p className="muted">Prévisualisez votre page dans une présentation plein écran.</p>
            <button className="wide-button" onClick={present}>
              <Icon name="Play" />
              Lancer la présentation
            </button>
          </section>
          {section(
            "Interactions",
            <div>
              <label className="property-input">
                Déclencheur
                <select aria-label="Déclencheur">
                  <option>Au clic</option>
                  <option>Au survol</option>
                </select>
              </label>
              <label className="property-input">
                Action
                <select aria-label="Action">
                  <option>Ouvrir la présentation</option>
                  <option>Défiler jusqu’à</option>
                </select>
              </label>
            </div>,
          )}
          <div className="muted panel-note">
            Les connexions avancées de Figma ne sont pas disponibles dans cet éditeur.
          </div>
        </>
      ) : mode === "code" ? (
        <DevInspector layer={layer} onExport={onExport} notify={notify} />
      ) : (
        <>
          {editingVector && layer && vector && <VectorPanel layer={layer} editor={vector} />}
          {!editingVector && (
            <section className="property-section object-heading">
              <button
                onClick={() => {
                  if (layer) update({ type: layer.type === "frame" ? "rectangle" : "frame" });
                }}
              >
                {layer
                  ? layer.type === "image"
                    ? "Frame"
                    : layer.type === "text"
                      ? "Texte"
                      : layer.vector
                        ? "Vecteur"
                        : "Forme"
                  : "Page"}{" "}
                <Icon name="ChevronDown" size={11} />
              </button>
              <div>
                <button title="Verrouiller" onClick={() => update({ locked: !layer?.locked })}>
                  <Icon name={layer?.locked ? "LockKeyhole" : "Grip"} size={15} />
                </button>
                <button
                  title="Rotation"
                  onClick={() => update({ rotation: (layer?.rotation || 0) + 90 })}
                >
                  <Icon name="RotateCw" size={15} />
                </button>
                <button
                  title="Dupliquer les propriétés"
                  onClick={() => navigator.clipboard?.writeText(JSON.stringify(layer))}
                >
                  <Icon name="Copy" size={14} />
                </button>
              </div>
            </section>
          )}
          {!editingVector &&
            section(
              "Position",
              <PositionFields layer={layer} update={update} align={align} />,
              <PositionAction focus={focusSelection} />,
            )}
          {!editingVector &&
            section(
              "Mise en page automatique",
              <LayoutFields layer={layer} update={update} />,
              <button
                title={
                  createLayout
                    ? "Créer un cadre de mise en page automatique"
                    : "Basculer la mise en page"
                }
                onClick={() => {
                  if (createLayout) {
                    createLayout();
                    open("Mise en page automatique");
                  } else toggle("Mise en page automatique");
                }}
                className="blue-icon auto-layout-action"
              >
                <Icon name="LayoutGrid" size={14} />
              </button>,
            )}
          {!editingVector &&
            section(
              "Apparence",
              <>
                <BlendControl layer={layer} update={update} />
                <div className="sub-label">
                  Opacité <span>Rayon d’angle</span>
                </div>
                <div className="field-row">
                  <Field
                    label="◌"
                    value={layer?.opacity ?? 100}
                    onChange={(v) => update({ opacity: Math.min(100, Math.max(0, Number(v))) })}
                  />
                  <Field
                    label="⌜"
                    value={layer?.radius || 0}
                    onChange={(v) => update({ radius: Math.max(0, Number(v)) })}
                  />
                  <button
                    title="Masquer le calque"
                    onClick={() => update({ visible: !layer?.visible })}
                  >
                    <Icon name="Eye" size={14} />
                  </button>
                </div>
              </>,
            )}
          {(layer?.type === "text" || layer?.type === "textPath") &&
            section(
              "Texte",
              <>
                <textarea
                  aria-label="Contenu du texte"
                  value={layer.text || ""}
                  onChange={(e) => update({ text: e.target.value })}
                />
                {layer.type === "textPath" && (
                  <Field
                    label="Courbure"
                    value={layer.pathCurve ?? 80}
                    onChange={(v) => update({ pathCurve: Number(v) })}
                  />
                )}
                <Field
                  label="Taille"
                  value={layer.fontSize || layer.h}
                  onChange={(v) => update({ fontSize: Math.max(12, Number(v)) })}
                />
              </>,
            )}
          {section(
            "Remplissage",
            layer && !hasFill(layer) ? null : (
              <FillRows layer={layer} update={update} onColor={onColor} />
            ),
            <div className="panel-actions">
              <button
                title="Bibliothèque de remplissages"
                onClick={() => layer && onColor("fill-library")}
              >
                <Icon name="LayoutGrid" size={14} />
              </button>
              <button
                title="Ajouter un remplissage"
                disabled={!layer}
                onClick={() => {
                  if (!layer) return;
                  update(
                    hasFill(layer)
                      ? appendFill(layer)
                      : {
                          fill: "#D9D9D9",
                          paint: { kind: "solid" },
                          fillVisible: true,
                          fillOpacity: 100,
                          fillVariable: undefined,
                        },
                  );
                  open("Remplissage");
                }}
              >
                <Icon name="Plus" size={15} />
              </button>
            </div>,
          )}
          {section(
            "Tracé",
            isVector && !layer?.stroke ? null : (
              <>
                <div className="fill-row">
                  <button
                    title="Modifier le tracé"
                    className="fill-value"
                    onClick={() => onColor("stroke")}
                  >
                    <span style={{ background: layer?.stroke || "#000000" }} />
                    {(layer?.stroke || "#000000").replace("#", "")}
                  </button>
                  <span>100 %</span>
                  <button
                    title="Afficher/masquer le tracé"
                    onClick={() => update({ strokeVisible: layer?.strokeVisible === false })}
                  >
                    <Icon name={layer?.strokeVisible === false ? "EyeOff" : "Eye"} size={13} />
                  </button>
                  <button title="Retirer le tracé" onClick={() => update({ stroke: "" })}>
                    <Icon name="Minus" size={12} />
                  </button>
                </div>
                <div className="sub-label">
                  Position<span>Épaisseur</span>
                </div>
                <div className="field-row">
                  <select
                    aria-label="Position du tracé"
                    value={layer?.strokePosition || "Intérieur"}
                    onChange={(e) => update({ strokePosition: e.target.value })}
                  >
                    {["Intérieur", "Centre", "Extérieur"].map((v) => (
                      <option key={v} value={v}>
                        {v === "Centre" ? "Centré" : v}
                      </option>
                    ))}
                  </select>
                  <Field
                    label="Épaisseur"
                    prefix={<Icon name="AlignCenterHorizontal" size={13} />}
                    value={layer?.strokeWidth ?? 1}
                    onChange={(v) => {
                      if (Number.isFinite(Number(v)))
                        update({ strokeWidth: Math.max(0, Number(v)) });
                    }}
                  />
                </div>
                {(!editingVector || !layer?.vector?.closed) && (
                  <>
                    <div className="sub-label">Extrémités</div>
                    <select
                      aria-label="Extrémités du tracé"
                      value={layer?.strokeCap || "Aucun"}
                      onChange={(e) => update({ strokeCap: e.target.value })}
                    >
                      {["Aucun", "Rond", "Carré"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </>
                )}
              </>
            ),
            layer && !layer.stroke ? (
              <button
                title="Ajouter un tracé"
                onClick={() => {
                  update({
                    stroke: "#000000",
                    strokeVisible: true,
                    strokeWidth: layer.strokeWidth ?? 1,
                  });
                  open("Tracé");
                }}
              >
                <Icon name="Plus" size={14} />
              </button>
            ) : undefined,
          )}
          {!editingVector && (
            <>
              <section
                className={`property-section${name === "Position" || name === "Mise en page automatique" ? " reference-section" : ""}`}
              >
                <EffectControls layer={layer} update={update} />
              </section>
              <LayoutGuides layer={layer} update={update} />
              {section(
                "Exporter",
                <>
                  <div className="field-row">
                    <select
                      aria-label="Format d’export"
                      value={format}
                      onChange={(e) => setFormat(e.target.value)}
                    >
                      {["PNG", "SVG", "PDF", "JSON"].map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                    <span>1×</span>
                  </div>
                  <button className="wide-button" onClick={() => onExport(format)}>
                    <Icon name="Download" size={14} />
                    Exporter {layer?.name || "la page"}
                  </button>
                </>,
              )}
              <section
                className={`property-section${name === "Position" || name === "Mise en page automatique" ? " reference-section" : ""}`}
              >
                <div className="section-heading">Couleurs sélectionnées</div>
                <button className="wide-button" onClick={() => onColor("fill")}>
                  Afficher les couleurs sélectionnées
                </button>
              </section>
            </>
          )}
        </>
      )}
      <button className="help-button" title="Aide et raccourcis" onClick={onHelp}>
        <Icon name="HelpCircle" size={21} />
      </button>
    </aside>
  );
}
