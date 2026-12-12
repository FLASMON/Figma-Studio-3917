import type { Layer } from "./model";
import { curvePath } from "./layer-visual";
import { exportPaint } from "./paint-export";
import { fillLayer } from "./fill-stack";
import { vectorPath } from "./vector-path";
import { blendModes } from "./paint";
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
async function dataURL(src: string) {
  if (src.startsWith("data:")) return src;
  const blob = await (await fetch(src)).blob();
  return await new Promise<string>((resolve, reject) => {
    const f = new FileReader();
    f.onload = () => resolve(String(f.result));
    f.onerror = reject;
    f.readAsDataURL(blob);
  });
}
export async function exportLayer(l: Layer, x: number, y: number) {
  const paint = await exportPaint(l, dataURL);
  const fill = l.fillVisible === false ? "none" : paint.fill;
  const stroke = l.strokeVisible === false ? "none" : l.stroke || "none";
  const effects = (l.effects || []).filter((e) => e.visible);
  const filterId = "filter-" + l.id;
  let primitives = "";
  for (const e of effects) {
    if (e.type === "Ombre portée")
      primitives += `<feDropShadow dx="${e.x}" dy="${e.y}" stdDeviation="${e.amount / 2}" flood-color="${esc(e.color)}"/>`;
    if (e.type === "Calque de floutage" || e.type === "Flou de fond")
      primitives += `<feGaussianBlur stdDeviation="${e.amount / 2}"/>`;
    if (e.type === "Shader")
      primitives += `<feColorMatrix type="hueRotate" values="${e.amount * 8}"/>`;
    if (e.type === "Bruit")
      primitives += `<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" result="noise"/><feBlend in="SourceGraphic" in2="noise" mode="soft-light"/>`;
  }
  const alpha =
    l.paint?.kind === "gradient" || l.paint?.kind === "pattern" ? 1 : (l.fillOpacity ?? 100) / 100;
  const attrs = `fill="${fill}" fill-opacity="${alpha}" stroke="${stroke}" stroke-width="${l.strokeWidth ?? 1}"`;
  let content = "";
  if (l.vector) {
    const d = vectorPath(l),
      id = "vector-" + l.id,
      width = l.strokeWidth ?? 1;
    const position = l.vector.closed ? l.strokePosition || "Centre" : "Centre";
    const cap = l.strokeCap === "Carré" ? "square" : l.strokeCap === "Rond" ? "round" : "butt";
    const margin = Math.max(1, width * 4);
    content = `<defs><clipPath id="${id}-clip"><path d="${d}"/></clipPath><mask id="${id}-mask" maskUnits="userSpaceOnUse" x="${-margin}" y="${-margin}" width="${l.w + margin * 2}" height="${l.h + margin * 2}"><rect x="${-margin}" y="${-margin}" width="${l.w + margin * 2}" height="${l.h + margin * 2}" fill="white"/><path d="${d}" fill="black"/></mask></defs>`;
    if (l.vector.closed)
      content += paint.image
        ? `<g clip-path="url(#${id}-clip)">${paint.image}</g>`
        : `<path d="${d}" fill="${fill}" fill-opacity="${alpha}"/>`;
    if (stroke !== "none" && width > 0) {
      const constraint =
        position === "Intérieur"
          ? `clip-path="url(#${id}-clip)"`
          : position === "Extérieur"
            ? `mask="url(#${id}-mask)"`
            : "";
      content += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${position === "Centre" ? width : width * 2}" stroke-linecap="${cap}" ${constraint}/>`;
    }
  } else if (paint.image) {
    content = paint.image;
  } else if (l.type === "text" || l.type === "textPath") {
    const font = l.fontSize || (l.type === "textPath" ? 48 : l.h),
      lines = (l.text || "").split("\n");
    const anchor = l.textAlign === "center" ? "middle" : l.textAlign === "right" ? "end" : "start";
    const decoration = [l.underline ? "underline" : "", l.strike ? "line-through" : ""]
      .filter(Boolean)
      .join(" ");
    const attrs = `font-size="${font}" font-family="${esc(l.fontFamily || "Arial")}" font-weight="${l.fontWeight || 400}" font-style="${l.italic ? "italic" : "normal"}" text-decoration="${decoration}" direction="${l.direction || "ltr"}" fill="${fill}" fill-opacity="${alpha}" text-anchor="${anchor}"`;
    if (l.type === "textPath")
      content = `<defs><path id="p${l.id}" d="${curvePath(l)}"/></defs><text ${attrs}><textPath href="#p${l.id}" startOffset="${anchor === "middle" ? "50%" : anchor === "end" ? "100%" : "0%"}">${esc(l.text || "")}</textPath></text>`;
    else {
      const x = anchor === "middle" ? l.w / 2 : anchor === "end" ? l.w : 0,
        y =
          font * 0.8 +
          (l.verticalAlign === "bottom"
            ? l.h - lines.length * font * 1.15
            : l.verticalAlign === "middle"
              ? (l.h - lines.length * font * 1.15) / 2
              : 0);
      content = `<text ${attrs}>${lines.map((line, i) => `<tspan x="${x}" y="${y + i * font * 1.15}">${esc(line)}</tspan>`).join("")}</text>`;
    }
  } else if (l.type === "pen" || l.type === "pencil")
    content = `<polyline points="${l.points || "0,0"}" fill="none" stroke="${fill}" stroke-opacity="${alpha}" stroke-width="${l.strokeWidth || 4}" stroke-linecap="${l.strokeCap === "Carré" ? "square" : l.strokeCap === "Aucun" ? "butt" : "round"}"/>`;
  else if (l.type === "ellipse")
    content = `<ellipse cx="${l.w / 2}" cy="${l.h / 2}" rx="${l.w / 2}" ry="${l.h / 2}" ${attrs}/>`;
  else if (l.type === "star" || l.type === "polygon")
    content = `<svg width="${l.w}" height="${l.h}" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${l.type === "star" ? "50,0 61,35 98,35 68,57 79,94 50,72 21,94 32,57 2,35 39,35" : "50,0 100,100 0,100"}" ${attrs}/></svg>`;
  else content = `<rect width="${l.w}" height="${l.h}" rx="${l.radius}" ${attrs}/>`;
  if (l.fillExport !== false && l.fills?.length) {
    const back = await Promise.all(
      l.fills
        .slice()
        .reverse()
        .map((entry) =>
          exportLayer(
            {
              ...fillLayer(l, entry),
              x: 0,
              y: 0,
              rotation: 0,
              flipX: false,
              flipY: false,
              opacity: 100,
              stroke: "",
              effects: undefined,
              shadow: false,
              blendMode: "Normal",
            },
            0,
            0,
          ),
        ),
    );
    content = back.join("") + content;
  }
  if (l.flipX || l.flipY)
    content = `<g transform="translate(${l.flipX ? l.w : 0} ${l.flipY ? l.h : 0}) scale(${l.flipX ? -1 : 1} ${l.flipY ? -1 : 1})">${content}</g>`;
  return `<defs>${paint.defs}${primitives ? `<filter id="${filterId}" x="-50%" y="-50%" width="200%" height="200%">${primitives}</filter>` : ""}</defs><g opacity="${l.opacity / 100}" style="mix-blend-mode:${blendModes[l.blendMode || "Normal"] || "normal"}" transform="translate(${l.x - x} ${l.y - y}) rotate(${l.rotation} ${l.w / 2} ${l.h / 2})" ${primitives ? `filter="url(#${filterId})"` : ""}>${content}</g>`;
}
