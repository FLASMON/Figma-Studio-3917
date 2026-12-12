import { toolNames, type Layer, type Tool } from "./model";
export function createLayer(
  t: Tool,
  x: number,
  y: number,
  w: number,
  h: number,
  defaults: Partial<Layer>,
  src?: string,
  patch?: Partial<Layer>,
): Layer {
  return {
    id: crypto.randomUUID(),
    name: t === "text" ? "Texte" : toolNames[t],
    type: t,
    x: Math.round(x),
    y: Math.round(y),
    w,
    h,
    fill: t === "text" ? "#FFFFFF" : "#D9D9D9",
    stroke: "",
    opacity: 100,
    ...(t === "pen" || t === "pencil" ? { fill: "#FFFFFF", points: "0,0" } : {}),
    ...(t === "textPath"
      ? { text: "Votre texte sur le tracé", w: 700, h: 240, fontSize: 48, pathCurve: 160 }
      : {}),
    radius: 0,
    rotation: 0,
    visible: true,
    locked: false,
    ...(src ? { src } : {}),
    ...(t === "text" ? { text: "Votre texte", h: 48, w: 380 } : {}),
    ...structuredClone(defaults),
    ...(t === "comment" ? { fill: "#F5A623", text: "Nouveau commentaire", w: 420, h: 160 } : {}),
    ...patch,
  };
}
