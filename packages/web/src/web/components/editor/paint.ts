import type { CSSProperties } from "react";
import type { Layer, Paint } from "./model";
export const gradientStops = (p?: Paint, color = "#FB01A9") =>
  p?.stops || [
    { id: "start", position: 0, color, opacity: 100 },
    { id: "end", position: 100, color: "#950164", opacity: 100 },
  ];
export const rgba = (color: string, opacity = 100) => {
  if (!/^#[a-f\d]{6}$/i.test(color)) return color;
  return `${color}${Math.round(Math.max(0, Math.min(100, opacity)) * 2.55)
    .toString(16)
    .padStart(2, "0")}`;
};
export function paintBackground(l: Layer) {
  const p = l.paint;
  if (p?.kind === "gradient") {
    const stops = [...gradientStops(p, l.fill)]
      .sort((a, b) => a.position - b.position)
      .map((s) => `${rgba(s.color, s.opacity)} ${s.position}%`)
      .join(",");
    if (p.gradient === "Radial") return `radial-gradient(ellipse at center,${stops})`;
    if (p.gradient === "Angulaire") return `conic-gradient(from ${p.angle ?? 90}deg,${stops})`;
    if (p.gradient === "Diamant") return `url("${gradientRaster(l)}")`;
    return `linear-gradient(${p.angle ?? 90}deg,${stops})`;
  }
  return l.fill;
}
const gradientCache = new Map<string, string>();
export function gradientRaster(l: Layer) {
  const key = JSON.stringify([l.paint, l.fill, l.w / l.h]);
  const cached = gradientCache.get(key);
  if (cached) return cached;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!,
    p = l.paint!,
    stops = [...gradientStops(p, l.fill)].sort((a, b) => a.position - b.position);
  if (p.gradient === "Angulaire") {
    const g = ctx.createConicGradient((((p.angle ?? 90) - 90) * Math.PI) / 180, 256, 256);
    stops.forEach((s) => g.addColorStop(s.position / 100, rgba(s.color, s.opacity)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  } else {
    const data = ctx.createImageData(512, 512),
      angle = (((p.angle ?? 90) - 90) * Math.PI) / 180;
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const dx = (x - 256) / 256,
          dy = (y - 256) / 256,
          t = Math.min(
            100,
            (Math.abs(dx * Math.cos(angle) - dy * Math.sin(angle)) +
              Math.abs(dx * Math.sin(angle) + dy * Math.cos(angle))) *
              100,
          );
        const b = stops.find((s) => s.position >= t) || stops[stops.length - 1]!,
          a = [...stops].reverse().find((s) => s.position <= t) || stops[0]!,
          f = b.position === a.position ? 0 : (t - a.position) / (b.position - a.position),
          i = (y * 512 + x) * 4;
        for (let n = 0; n < 3; n++)
          data.data[i + n] = Math.round(
            parseInt(a.color.slice(1 + n * 2, 3 + n * 2), 16) * (1 - f) +
              parseInt(b.color.slice(1 + n * 2, 3 + n * 2), 16) * f,
          );
        data.data[i + 3] = Math.round((a.opacity * (1 - f) + b.opacity * f) * 2.55);
      }
    ctx.putImageData(data, 0, 0);
  }
  const url = c.toDataURL();
  if (gradientCache.size > 40) gradientCache.clear();
  gradientCache.set(key, url);
  return url;
}
export const imageFilter = (p?: Paint) => {
  const a = p?.adjustments || {};
  return `brightness(${Math.max(0.1, 1 + (a.Exposition || 0) / 100 + (a.Ombres || 0) / 400)}) contrast(${Math.max(0.1, 1 + (a.Contraste || 0) / 100 + (a.Surlignements || 0) / 400)}) saturate(${Math.max(0, 1 + (a.Saturation || 0) / 100)}) sepia(${Math.max(0, a.Température || 0) / 200}) hue-rotate(${(a.Teinte || 0) + Math.min(0, a.Température || 0) / 3}deg)`;
};
export const blendModes: Record<string, CSSProperties["mixBlendMode"]> = {
  Normal: "normal",
  Assombrir: "darken",
  Multiplier: "multiply",
  "Plus foncé": "darken",
  "Surexposition de couleur": "color-burn",
  Éclaircir: "lighten",
  Écran: "screen",
  "Plus clair": "lighten",
  "Densité de couleur": "color-dodge",
  Superposition: "overlay",
  "Lumière douce": "soft-light",
  "Lumière intense": "hard-light",
  Différence: "difference",
  Exclusion: "exclusion",
  Teinte: "hue",
  Saturation: "saturation",
  Couleur: "color",
  Luminosité: "luminosity",
};
export function rgbToHsv(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r!, g!, b!),
    min = Math.min(r!, g!, b!),
    d = max - min;
  const h =
    d === 0
      ? 0
      : max === r
        ? ((g! - b!) / d) % 6
        : max === g
          ? (b! - r!) / d + 2
          : (r! - g!) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : d / max, v: max };
}
export function hsvToHex(h: number, s: number, v: number) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))))
      .toString(16)
      .padStart(2, "0");
  };
  return "#" + f(5) + f(3) + f(1);
}
