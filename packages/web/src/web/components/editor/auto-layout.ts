import type { Doc, Layer } from "./model";
import { scaleVector } from "./vector-path";

export function reflowDoc(doc: Doc, previous: Doc): Doc {
  const past = new Map(previous.pages.map((p) => [p.id, p]));
  return {
    ...doc,
    pages: doc.pages.map((p) => ({ ...p, layers: reflow(p.layers, past.get(p.id)?.layers || []) })),
  };
}
function reflow(layers: Layer[], previous: Layer[]): Layer[] {
  if (!layers.some((l) => l.layoutOwner)) return layers;
  const next = new Map(layers.map((l) => [l.id, l]));
  const past = new Map(previous.map((l) => [l.id, l]));
  for (const l of layers)
    if (l.layoutOwner && !next.has(l.layoutOwner)) next.set(l.id, { ...l, layoutOwner: undefined });
  const visit = (frame: Layer) => {
    const kids = layers.filter((l) => l.layoutOwner === frame.id).map((l) => next.get(l.id)!);
    if (!kids.length) return;
    if (!frame.flow || frame.flow === "free") {
      const old = past.get(frame.id);
      if (old && (old.x !== frame.x || old.y !== frame.y)) {
        for (const l of kids) {
          const was = past.get(l.id);
          if (was && was.x === l.x && was.y === l.y)
            next.set(l.id, { ...l, x: l.x + frame.x - old.x, y: l.y + frame.y - old.y });
        }
      }
      return;
    }
    const px = frame.paddingX ?? 0,
      py = frame.paddingY ?? 0,
      gap = frame.gap ?? 60;
    const col = frame.flow === "vertical",
      grid = frame.flow === "grid";
    const rowAlign = Math.floor((frame.layoutAlign ?? 4) / 3) / 2;
    const colAlign = ((frame.layoutAlign ?? 4) % 3) / 2;
    const measured = kids.map((l) => ({
      ...l,
      w:
        l.layoutWidth === "fill" && col && frame.layoutWidth !== "hug"
          ? Math.max(1, frame.w - px * 2)
          : l.w,
      h:
        l.layoutHeight === "fill" && !col && !grid && frame.layoutHeight !== "hug"
          ? Math.max(1, frame.h - py * 2)
          : l.h,
    }));
    const count = measured.length;
    const cols = grid ? Math.ceil(Math.sqrt(count)) : col ? 1 : count;
    const rows = Math.ceil(count / cols);
    const widths = Array.from({ length: cols }, (_, i) =>
      Math.max(0, ...measured.filter((_, k) => k % cols === i).map((l) => l.w)),
    );
    const heights = Array.from({ length: rows }, (_, i) =>
      Math.max(0, ...measured.slice(i * cols, (i + 1) * cols).map((l) => l.h)),
    );
    const sum = (a: number[]) => a.reduce((v, x) => v + x, 0);
    const fitW = sum(widths) + (cols - 1) * gap,
      fitH = sum(heights) + (rows - 1) * gap;
    const w = frame.layoutWidth === "hug" ? Math.max(1, fitW + px * 2) : frame.w;
    const h = frame.layoutHeight === "hug" ? Math.max(1, fitH + py * 2) : frame.h;
    const gx =
      frame.layoutGapMode === "auto" && cols > 1 && frame.layoutWidth !== "hug"
        ? (w - px * 2 - sum(widths)) / (cols - 1)
        : gap;
    const gy =
      frame.layoutGapMode === "auto" && rows > 1 && frame.layoutHeight !== "hug"
        ? (h - py * 2 - sum(heights)) / (rows - 1)
        : gap;
    const offsetX = (w - px * 2 - sum(widths) - (cols - 1) * gx) * colAlign;
    const offsetY = (h - py * 2 - sum(heights) - (rows - 1) * gy) * rowAlign;
    next.set(frame.id, { ...frame, w, h });
    measured.forEach((l, i) => {
      const ci = i % cols,
        ri = Math.floor(i / cols);
      next.set(l.id, {
        ...l,
        ...(l.w !== kids[i]?.w || l.h !== kids[i]?.h ? scaleVector(kids[i]!, l.w, l.h) : {}),
        x: Math.round(
          frame.x +
            px +
            offsetX +
            sum(widths.slice(0, ci)) +
            ci * gx +
            (widths[ci]! - l.w) * colAlign,
        ),
        y: Math.round(
          frame.y +
            py +
            offsetY +
            sum(heights.slice(0, ri)) +
            ri * gy +
            (heights[ri]! - l.h) * rowAlign,
        ),
      });
    });
  };
  for (const l of layers) if (!l.layoutOwner) visit(l);
  return layers.map((l) => next.get(l.id)!);
}

export function layoutCandidates(layers: Layer[], selected: Layer[]) {
  const parents = new Set(layers.map((l) => l.layoutOwner));
  return selected.filter((l) => !l.locked && !l.layoutOwner && !parents.has(l.id));
}

export function makeAutoLayoutDoc(doc: Doc, pageId: string, selected: Layer[], id: string): Doc {
  return {
    ...doc,
    pages: doc.pages.map((p) =>
      p.id === pageId ? { ...p, layers: makeAutoLayout(p.layers, selected, id) } : p,
    ),
  };
}

function makeAutoLayout(layers: Layer[], selected: Layer[], id: string): Layer[] {
  const eligible = layoutCandidates(layers, selected);
  if (eligible.length < 2) return layers;
  const ids = new Set(eligible.map((l) => l.id));
  eligible.sort((a, b) => a.y - b.y || a.x - b.x);
  const frame: Layer = {
    id,
    name: "Mise en page automatique",
    type: "frame",
    x: Math.min(...eligible.map((l) => l.x)),
    y: Math.min(...eligible.map((l) => l.y)),
    w: 1,
    h: 1,
    visible: true,
    locked: false,
    rotation: 0,
    radius: 0,
    stroke: "",
    fill: "transparent",
    opacity: 100,
    flow: "vertical",
    gap: 60,
    layoutAlign: 4,
    layoutWidth: "hug",
    layoutHeight: "hug",
  };
  return [
    ...layers.filter((l) => !ids.has(l.id)),
    frame,
    ...eligible.map((l) => ({ ...l, layoutOwner: id })),
  ];
}

export function moveLayoutLayers(d: Doc, pageId: string, layers: Layer[], dx: number, dy: number) {
  const originals = new Map(layers.map((l) => [l.id, l]));
  return reflowDoc(
    {
      ...d,
      pages: d.pages.map((p) =>
        p.id !== pageId
          ? p
          : {
              ...p,
              layers: p.layers.map((l) => {
                const start = originals.get(l.id);
                return start
                  ? { ...l, x: Math.round(start.x + dx), y: Math.round(start.y + dy) }
                  : l;
              }),
            },
      ),
    },
    d,
  );
}
