import type { Layer } from "./model";
import { exportLayer } from "./export-layer";
export const svgFor = async (items: Layer[]) => {
  const pad = (l: Layer) =>
    l.vector &&
    l.stroke &&
    l.strokeVisible !== false &&
    !(l.vector.closed && l.strokePosition === "Intérieur")
      ? Math.ceil(
          (l.strokeWidth ?? 1) * (l.vector.closed && l.strokePosition === "Extérieur" ? 4 : 2),
        )
      : 0;
  const x = Math.min(...items.map((l) => l.x - pad(l))),
    y = Math.min(...items.map((l) => l.y - pad(l)));
  const w = Math.max(...items.map((l) => l.x + l.w + pad(l))) - x;
  const h = Math.max(...items.map((l) => l.y + l.h + pad(l))) - y;
  return {
    w,
    h,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${(await Promise.all(items.map((l) => exportLayer(l, x, y)))).join("")}</svg>`,
  };
};
export const raster = async (items: Layer[]) => {
  const { svg, w, h } = await svgFor(items);
  const image = new Image();
  image.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
  await image.decode();
  const c = document.createElement("canvas"),
    ratio = Math.min(1, 8000 / Math.max(w, h));
  c.width = Math.ceil(w * ratio);
  c.height = Math.ceil(h * ratio);
  c.getContext("2d")!.drawImage(image, 0, 0, c.width, c.height);
  return c;
};
export const exportFramesPDF = async (
  layers: Layer[],
  name: string,
  notify: (s: string) => void,
) => {
  try {
    const frames = layers.filter((l) => l.visible && ["image", "frame"].includes(l.type));
    if (!frames.length) {
      notify("Aucune frame à exporter");
      return;
    }
    const { jsPDF } = await import("jspdf");
    let pdf: InstanceType<typeof jsPDF> | undefined;
    for (const l of frames) {
      const c = await raster([l]);
      const orientation = c.width > c.height ? "landscape" : "portrait";
      if (!pdf)
        pdf = new jsPDF({
          orientation,
          unit: "px",
          format: [c.width, c.height],
          hotfixes: ["px_scaling"],
        });
      else pdf.addPage([c.width, c.height], orientation);
      pdf.addImage(c.toDataURL(), "PNG", 0, 0, c.width, c.height);
    }
    pdf!.save(name + ".pdf");
    notify(`${frames.length} frames exportées en PDF`);
  } catch {
    notify("L’export PDF a échoué");
  }
};
