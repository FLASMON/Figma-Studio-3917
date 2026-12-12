import { useState } from "react";
import { Icon } from "./icons";
import type { Layer } from "./model";
export function layerCSS(l: Layer | undefined) {
  return l
    ? `/* ${l.name.replaceAll("*/", "")} */\nposition: absolute;\nleft: ${l.x}px;\ntop: ${l.y}px;\nwidth: ${l.w}px;\nheight: ${l.h}px;\nbackground: ${l.fill};\nborder: ${l.strokeWidth || 1}px solid ${l.stroke || "transparent"};\nborder-radius: ${l.radius}px;\nopacity: ${l.opacity / 100};\npadding: ${l.paddingY || 0}px ${l.paddingX || 0}px;${["text", "textPath"].includes(l.type) ? `\ncolor: ${l.fill};\nfont-family: ${l.fontFamily || "Arial"};\nfont-size: ${l.fontSize || (l.type === "textPath" ? 48 : l.h)}px;\nfont-weight: ${l.fontWeight || 400};\nfont-style: ${l.italic ? "italic" : "normal"};\ntext-align: ${l.textAlign || "left"};\ntext-decoration: ${[l.underline ? "underline" : "", l.strike ? "line-through" : ""].filter(Boolean).join(" ") || "none"};\ndirection: ${l.direction || "ltr"};` : ""}`
    : "/* Sélectionnez un calque */";
}
export function DevInspector({
  layer,
  onExport,
  notify,
}: {
  layer: Layer | undefined;
  onExport: (f: string) => void;
  notify: (s: string) => void;
}) {
  const [tab, setTab] = useState("Code");
  const code = layerCSS(layer);
  return (
    <>
      <section className="property-section">
        <div className="section-heading">{layer?.name || "Bouton"}</div>
        <div className="dev-boxmodel">
          <span>Margin</span>
          <div>
            Border
            <div>
              Padding
              <div>
                {Math.round(layer?.w || 0)} × {Math.round(layer?.h || 0)}
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="property-section">
        <div className="dev-tabs">
          <button onClick={() => setTab("Liste")} className={tab === "Liste" ? "chosen" : ""}>
            Liste
          </button>
          <button onClick={() => setTab("Code")} className={tab === "Code" ? "chosen" : ""}>
            Code
          </button>
          <span>CSS</span>
        </div>
        <div className="sub-label">Mise en page</div>
        {tab === "Code" ? (
          <pre>{code}</pre>
        ) : (
          <div className="inspect-list">
            {Object.entries({
              X: layer?.x,
              Y: layer?.y,
              Largeur: layer?.w,
              Hauteur: layer?.h,
              Opacité: layer?.opacity,
            }).map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        )}
        <button
          className="wide-button"
          onClick={() =>
            navigator.clipboard
              .writeText(code)
              .then(() => notify("Code CSS copié"))
              .catch(() => notify("Copie indisponible"))
          }
        >
          <Icon name="Copy" size={13} />
          Copier le code
        </button>
        <div className="sub-label">Couleurs</div>
        {[layer?.fill || "#FFFFFF", layer?.stroke || "#000000"].map((c, i) => (
          <button
            className="dev-color"
            key={i}
            onClick={() => navigator.clipboard.writeText(c).then(() => notify("Couleur copiée"))}
          >
            <span style={{ background: c }} />
            {c}
          </button>
        ))}
      </section>
      <section className="property-section">
        <div className="section-heading">Ressources</div>
        <button className="wide-button" onClick={() => onExport("SVG")}>
          Exporter SVG
        </button>
        <button className="wide-button" onClick={() => onExport("JSON")}>
          Exporter le contexte JSON
        </button>
      </section>
    </>
  );
}
export function DevDialog({
  onClose,
  onEnable,
  notify,
}: {
  onClose: () => void;
  onEnable: () => void;
  notify: (s: string) => void;
}) {
  return (
    <div className="dev-backdrop" onPointerDown={onClose}>
      <div className="dev-dialog-stack" onPointerDown={(e) => e.stopPropagation()}>
        <div className="dev-dialog">
          <img src="/reference/dev-illustration.png" alt="Inspection du design dans Dev Mode" />
          <h2>
            Mettez à niveau pour travailler
            <br />
            dans Dev Mode
          </h2>
          {[
            "Copiez le code dans la langue dont vous avez besoin",
            "Suivez les modifications du design et voir les différences détaillées.",
            "Personnalisez les plugins pour la synchronisation avec votre stack technologique",
            "Apportez des informations de design et un contexte aux agents IA avec le serveur MCP",
          ].map((s) => (
            <p key={s}>
              <Icon name="Check" size={13} />
              <span>{s}</span>
            </p>
          ))}
          <button className="wide-button dev-primary" onClick={onEnable}>
            Passer au forfait Professionnel
          </button>
          <button className="wide-button" onClick={onClose}>
            Retour au Design Mode
          </button>
          <small>
            Dans cette reproduction, l’inspection locale est gratuite. Aucun achat ni service Figma
            connecté.
          </small>
        </div>
        <div className="dev-mcp">
          <Icon name="Sparkles" />
          <span>
            Ou essayez gratuitement le serveur MCP
            <br />
            distant de Figma
          </span>
          <button
            onClick={() =>
              notify(
                "Aucun serveur MCP externe connecté. Exportez le contexte JSON depuis l’inspecteur.",
              )
            }
          >
            Commencer <Icon name="Link" size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
