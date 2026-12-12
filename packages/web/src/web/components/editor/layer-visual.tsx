import type { CSSProperties } from "react";
import type { Layer } from "./model";
import { PaintVisual, GradientDefinition } from "./paint-visual";
import { paintBackground, rgba } from "./paint";
import { fillLayer } from "./fill-stack";
import { VectorShape } from "./vector-shape";
import { GuideOverlay } from "./layout-guides";
export function effectStyle(l: Layer): CSSProperties {
  const filters: string[] = [],
    shadows: string[] = [];
  let backdrop = "";
  for (const e of l.effects || []) {
    if (!e.visible) continue;
    const a = e.amount;
    if (e.type === "Ombre portée" || e.type === "Ombre interne")
      shadows.push(
        `${e.type === "Ombre interne" ? "inset " : ""}${e.x}px ${e.y}px ${a}px ${e.color}`,
      );
    if (e.type === "Calque de floutage") filters.push(`blur(${a}px)`);
    if (e.type === "Flou de fond" || e.type === "Verre") backdrop = `blur(${a}px)`;
    if (e.type === "Shader") filters.push(`hue-rotate(${a * 8}deg) saturate(1.6)`);
  }
  if (l.shadow) shadows.push("0 20px 40px #0008");
  return {
    filter: filters.join(" ") || undefined,
    boxShadow: shadows.join(",") || undefined,
    backdropFilter: backdrop || undefined,
  };
}
export function curvePath(l: Layer) {
  return `M 0 ${l.h * 0.7} Q ${l.w / 2} ${l.h * 0.7 - (l.pathCurve ?? 80)} ${l.w} ${l.h * 0.7}`;
}
export function LayerVisual({
  layer: l,
  zoom = 1,
  detail = true,
}: {
  layer: Layer;
  zoom?: number;
  detail?: boolean;
}) {
  const pathId = "path-" + l.id;
  const font = l.fontSize || 48;
  const fill = l.fillVisible === false ? "transparent" : rgba(l.fill, l.fillOpacity ?? 100);
  const svgFill =
    l.fillVisible !== false && l.paint?.kind === "gradient" ? `url(#paint-${l.id})` : fill;
  return (
    <div
      className={"layer-content shape-" + l.type}
      style={{
        background: "transparent",
        color: fill,
        padding: `${l.paddingY || 0}px ${l.paddingX || 0}px`,
        overflow: l.clip ? "hidden" : undefined,
        ...effectStyle(l),
        borderRadius: l.type === "ellipse" ? "50%" : l.radius,
        outline:
          !l.vector && l.stroke && l.strokeVisible !== false
            ? `${l.strokeWidth ?? 1}px solid ${l.stroke}`
            : undefined,
        outlineOffset:
          l.strokePosition === "Extérieur"
            ? (l.strokeWidth ?? 1)
            : l.strokePosition === "Intérieur"
              ? -(l.strokeWidth ?? 1)
              : 0,
        fontSize: l.type === "text" ? l.fontSize || l.h : undefined,
        fontFamily: l.fontFamily || "Arial",
        fontWeight: l.fontWeight || 400,
        fontStyle: l.italic ? "italic" : undefined,
        textDecoration:
          [l.underline ? "underline" : "", l.strike ? "line-through" : ""]
            .filter(Boolean)
            .join(" ") || undefined,
        textAlign: l.textAlign || "left",
        direction: l.direction || "ltr",
        transform: `scale(${l.flipX ? -1 : 1},${l.flipY ? -1 : 1})`,
      }}
    >
      {l.fills
        ?.slice()
        .reverse()
        .map((entry) => (
          <div key={entry.id} className="back-fill" style={{ borderRadius: "inherit" }}>
            <LayerVisual
              layer={{
                ...fillLayer(l, entry),
                stroke: "",
                effects: undefined,
                shadow: false,
                grid: undefined,
                guides: undefined,
                flipX: false,
                flipY: false,
              }}
              zoom={zoom}
              detail={false}
            />
          </div>
        ))}
      {!l.vector && <PaintVisual layer={l} zoom={zoom} detail={detail} />}
      {l.vector ? (
        <VectorShape layer={l} fill={svgFill} />
      ) : l.type === "text" ? (
        <div
          className="text-inner"
          style={{
            width: "100%",
            minHeight: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent:
              l.verticalAlign === "bottom"
                ? "flex-end"
                : l.verticalAlign === "middle"
                  ? "center"
                  : "flex-start",
          }}
        >
          <span
            style={
              l.paint?.kind === "gradient"
                ? {
                    backgroundImage: paintBackground(l),
                    backgroundSize: "100% 100%",
                    backgroundClip: "text",
                    color: "transparent",
                    opacity: l.fillVisible === false ? 0 : (l.fillOpacity ?? 100) / 100,
                  }
                : undefined
            }
          >
            {l.text}
          </span>
        </div>
      ) : l.type === "textPath" ? (
        <svg viewBox={`0 0 ${l.w} ${l.h}`}>
          <GradientDefinition layer={l} />
          <defs>
            <path id={pathId} d={curvePath(l)} />
          </defs>
          <text fill={svgFill} fontSize={font}>
            <textPath
              href={"#" + pathId}
              startOffset={
                l.textAlign === "center" ? "50%" : l.textAlign === "right" ? "100%" : "0%"
              }
              textAnchor={
                l.textAlign === "center" ? "middle" : l.textAlign === "right" ? "end" : "start"
              }
            >
              {l.text || "Votre texte sur le tracé"}
            </textPath>
          </text>
        </svg>
      ) : l.type === "comment" ? (
        <div className="canvas-comment">{l.text}</div>
      ) : l.type === "pen" || l.type === "pencil" ? (
        <svg viewBox={`0 0 ${l.w} ${l.h}`} preserveAspectRatio="none">
          <GradientDefinition layer={l} />
          <polyline
            points={l.points || "0,0"}
            fill="none"
            stroke={svgFill}
            strokeWidth={l.strokeWidth || Math.max(3, 2 / zoom)}
            strokeLinecap={
              l.strokeCap === "Carré" ? "square" : l.strokeCap === "Aucun" ? "butt" : "round"
            }
            strokeLinejoin="round"
          />
        </svg>
      ) : l.type === "star" || l.type === "polygon" ? (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <GradientDefinition layer={l} />
          <polygon
            points={
              l.type === "star"
                ? "50,0 61,35 98,35 68,57 79,94 50,72 21,94 32,57 2,35 39,35"
                : "50,0 100,100 0,100"
            }
            fill={svgFill}
          />
        </svg>
      ) : l.type === "arrow" ? (
        <span className="arrow-tip" style={{ borderLeftColor: l.fill }} />
      ) : null}
      {(l.effects || [])
        .filter((e) => e.visible && ["Bruit", "Texture", "Verre"].includes(e.type))
        .map((e) => (
          <div
            key={e.id}
            className={
              "effect-overlay effect-" +
              (e.type === "Bruit" ? "noise" : e.type === "Texture" ? "texture" : "glass")
            }
            style={{ opacity: Math.min(0.8, e.amount / 100) }}
          />
        ))}
      {[...(l.grid ? [l.grid] : []), ...(l.guides || [])].map((g, i) => (
        <GuideOverlay key={i} guide={g} layer={l} />
      ))}
    </div>
  );
}
