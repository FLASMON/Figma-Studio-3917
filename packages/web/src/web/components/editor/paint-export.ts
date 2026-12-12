import type { Layer } from "./model";
import { gradientStops, imageFilter, gradientRaster } from "./paint";
export async function exportPaint(l: Layer, embed: (s: string) => Promise<string>) {
  const p = l.paint,
    id = "paint-" + l.id;
  if (l.fillExport === false || l.fillVisible === false)
    return { defs: "", fill: "none", image: "" };
  const opacity = (l.fillOpacity ?? 100) / 100;
  if (p?.kind === "gradient") {
    const stops = gradientStops(p, l.fill)
      .map(
        (s) =>
          `<stop offset="${s.position}%" stop-color="${s.color}" stop-opacity="${(s.opacity / 100) * opacity}"/>`,
      )
      .join("");
    if (p.gradient === "Angulaire" || p.gradient === "Diamant") {
      return {
        defs: `<pattern id="${id}" width="1" height="1" patternContentUnits="objectBoundingBox"><image href="${gradientRaster(l)}" width="1" height="1" preserveAspectRatio="none" opacity="${opacity}"/></pattern>`,
        fill: `url(#${id})`,
        image: "",
      };
    }
    return {
      defs:
        p.gradient === "Radial"
          ? `<radialGradient id="${id}">${stops}</radialGradient>`
          : `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(${(p.angle ?? 90) - 90} .5 .5)">${stops}</linearGradient>`,
      fill: `url(#${id})`,
      image: "",
    };
  }
  if (p?.kind === "noise")
    return {
      defs: `<filter id="noise-${id}"><feTurbulence type="fractalNoise" baseFrequency="${1 / Math.max(1, p.noiseSize ?? 2)}" numOctaves="3" stitchTiles="stitch"/></filter><pattern id="${id}" width="1" height="1" patternContentUnits="objectBoundingBox"><rect width="1" height="1" fill="${l.fill}"/><rect width="1" height="1" filter="url(#noise-${id})" opacity="${(p.noiseAmount ?? 50) / 100}"/></pattern>`,
      fill: `url(#${id})`,
      image: "",
    };
  if (p?.kind === "video") return { defs: "", fill: "none", image: "" };
  const src = p?.src || l.src;
  if (src && (!p || p.kind === "image" || p.kind === "pattern")) {
    const href = await embed(src);
    if (p?.kind === "pattern" || p?.imageMode === "Répéter") {
      const tile =
          p.kind === "pattern" ? (100 * (p.scale ?? 100)) / 100 : (l.w * (p.scale ?? 100)) / 100,
        w = tile * (1 + (p.spacingX ?? 0) / 100),
        h = tile * (1 + (p.spacingY ?? 0) / 100),
        a = p.alignment ?? 0;
      const x = a % 3 === 1 ? l.w / 2 - w / 2 : a % 3 === 2 ? l.w - w : 0,
        y = Math.floor(a / 3) === 1 ? l.h / 2 - h / 2 : Math.floor(a / 3) === 2 ? l.h - h : 0;
      return {
        defs: `<pattern id="${id}" x="${x}" y="${y}" width="${w}" height="${p.stagger ? h * 2 : h}" patternUnits="userSpaceOnUse"><image href="${href}" width="${tile}" height="${tile}" opacity="${opacity}"/>${p.stagger ? `<image href="${href}" x="${w / 2}" y="${h}" width="${tile}" height="${tile}" opacity="${opacity}"/><image href="${href}" x="${-w / 2}" y="${h}" width="${tile}" height="${tile}" opacity="${opacity}"/>` : ""}</pattern>`,
        fill: `url(#${id})`,
        image: "",
      };
    }
    let image = `<image href="${href}" width="${l.w}" height="${l.h}" preserveAspectRatio="${p ? (p.imageMode === "Ajuster" ? "xMidYMid meet" : "xMidYMid slice") : "none"}" opacity="${opacity}" style="filter:${imageFilter(p)}" transform="rotate(${p?.angle || 0} ${l.w / 2} ${l.h / 2})"/>`;
    if (l.detailSrc && src === l.src)
      image = `<g opacity="${opacity}">${image.replace(` opacity="${opacity}"`, "")}<image href="${await embed(l.detailSrc)}" width="${l.w}" height="${(l.w * 1033) / 1363}" style="filter:${imageFilter(p)}"/></g>`;
    return { defs: "", fill: "none", image };
  }
  return { defs: "", fill: l.fill, image: "" };
}
