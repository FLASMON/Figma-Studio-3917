import { useEffect, useRef, useState } from "react";
import type { PointerEvent, RefObject } from "react";
import type { Layer, Tool, VectorNode } from "./model";
import { normalizeVector, curvedNode, moveNode, pointInVector, mirrorHandle } from "./vector-path";
export type VectorMode = "Déplacer" | "Lasso" | "Peinture" | "Courber" | "Couper" | "Effacer";
type Point = { x: number; y: number };
type Part = "node" | "incoming" | "outgoing" | "curve";
export type Marquee = { kind: "rect" | "free"; points: Point[] };
function inside(poly: Point[], p: Point) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!,
      b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
      hit = !hit;
  }
  return hit;
}
const snap45 = (dx: number, dy: number) => {
  const a = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI) / 4,
    r = Math.hypot(dx, dy);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
};
function nextVectorName(layers: Layer[]) {
  const names = new Set(layers.map((l) => l.name.toLowerCase()));
  if (!names.has("vector")) return "Vector";
  let index = 2;
  while (names.has(`vector ${index}`)) index++;
  return `Vector ${index}`;
}
export const hasFill = (l?: Layer) =>
  !!l &&
  ((!!l.paint?.kind && l.paint.kind !== "solid") ||
    (!l.paint && !!l.src) ||
    (!!l.fill && l.fill !== "transparent"));
export function useVectorEditor({
  tool,
  setTool,
  layer,
  layers,
  project,
  pageId,
  zoom,
  pan,
  canvas,
  addLayer,
  changeLayer,
  remove,
  notify,
}: {
  tool: Tool;
  setTool: (t: Tool) => void;
  layer?: Layer;
  layers: Layer[];
  project: string;
  pageId: string;
  zoom: number;
  pan: Point;
  canvas: RefObject<HTMLDivElement | null>;
  addLayer: (
    t: Tool,
    x: number,
    y: number,
    w?: number,
    h?: number,
    src?: string,
    patch?: Partial<Layer>,
    split?: { id: string; patch: Partial<Layer> },
  ) => Layer;
  changeLayer: (id: string, p: Partial<Layer>, record?: boolean) => void;
  remove: () => void;
  notify: (s: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [nodesSelected, setNodesSelected] = useState<number[]>([]);
  const [mode, setMode] = useState<VectorMode>("Déplacer");
  const [cursor, setCursor] = useState<Point | null>(null);
  const [marquee, setMarquee] = useState<Marquee | null>(null);
  const latest = useRef(layers);
  latest.current = layers;
  const drag = useRef<{
    base: Layer;
    index: number;
    indices: number[];
    part: Part | "marquee";
    start: Point;
    recorded: boolean;
    additive?: number[];
  } | null>(null);
  const reset = () => {
    setEditingId(null);
    setDraftId(null);
    setNodesSelected([]);
    setCursor(null);
    setMarquee(null);
    drag.current = null;
  };
  useEffect(reset, [project, pageId]);
  useEffect(() => {
    if (
      editingId &&
      (layer?.id !== editingId ||
        !layer.vector ||
        !layer.visible ||
        layer.locked ||
        (layer.rotation || 0) % 360 ||
        layer.flipX ||
        layer.flipY)
    )
      reset();
  }, [layer, editingId]);
  useEffect(() => {
    if (tool !== "pen" && tool !== "move") reset();
  }, [tool]);
  useEffect(() => {
    if (draftId && !layers.some((l) => l.id === draftId)) {
      setDraftId(null);
      setCursor(null);
    }
  }, [layers, draftId]);
  const current = layer?.id === editingId && layer.vector ? layer : undefined;
  const world = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left - pan.x) / zoom, y: (e.clientY - r.top - pan.y) / zoom };
  };
  const write = (
    l: Layer,
    nodes: VectorNode[],
    closed = l.vector?.closed || false,
    record = true,
  ) => changeLayer(l.id, normalizeVector(l, nodes, closed), record);
  const finish = (close = false) => {
    const l = latest.current.find((v) => v.id === draftId);
    if (l?.vector && l.vector.nodes.length < 2 && !close) {
      remove();
      reset();
      return;
    }
    if (close && l?.vector && l.vector.nodes.length >= 3) {
      write(l, l.vector.nodes, true);
      setNodesSelected(l.vector.nodes.map((_, i) => i));
    }
    setDraftId(null);
    setCursor(null);
    drag.current = null;
  };
  const end = () => {
    if (draftId) finish();
    reset();
    setMode("Déplacer");
    setTool("move");
  };
  const editable = (l: Layer) => {
    if (!l.vector || l.locked || !l.visible) return false;
    if ((l.rotation || 0) % 360 || l.flipX || l.flipY) {
      notify("Réinitialisez la rotation et le retournement pour modifier les points");
      return false;
    }
    return true;
  };
  const edit = (l: Layer) => {
    if (!editable(l)) return;
    setEditingId(l.id);
    setDraftId(null);
    setNodesSelected([]);
    setMode("Déplacer");
    setTool("move");
  };
  const paint = (l: Layer) => {
    if (!l.vector?.closed) {
      notify("Fermez le tracé avant de le remplir");
      return;
    }
    changeLayer(
      l.id,
      hasFill(l)
        ? { fill: "transparent", paint: { kind: "solid" }, fillVariable: undefined }
        : {
            fill: "#D9D9D9",
            paint: { kind: "solid" },
            fillVisible: true,
            fillOpacity: 100,
            fillVariable: undefined,
          },
    );
  };
  const pointerDown = (e: PointerEvent, pt: Point) => {
    if (e.button !== 0) return false;
    if (tool === "pen" && (!current || draftId)) {
      const existing = draftId ? latest.current.find((l) => l.id === draftId) : undefined;
      if (existing?.vector) {
        const nodes = existing.vector.nodes,
          first = nodes[0]!,
          last = nodes.at(-1)!;
        let local = { x: pt.x - existing.x, y: pt.y - existing.y };
        if (Math.hypot(local.x - first.x, local.y - first.y) * zoom < 8 && nodes.length >= 3) {
          finish(true);
          return true;
        }
        if (Math.hypot(local.x - last.x, local.y - last.y) * zoom < 3) return true;
        if (e.shiftKey) {
          const s = snap45(local.x - last.x, local.y - last.y);
          local = { x: last.x + s.x, y: last.y + s.y };
        }
        const next = [...nodes, { id: crypto.randomUUID(), ...local }];
        const patch = normalizeVector(existing, next, false);
        changeLayer(existing.id, patch);
        setNodesSelected([next.length - 1]);
        drag.current = {
          base: { ...existing, ...patch } as Layer,
          index: next.length - 1,
          indices: [next.length - 1],
          part: "curve",
          start: pt,
          recorded: true,
        };
      } else {
        const l = addLayer("pen", pt.x, pt.y, 1, 1, undefined, {
          name: nextVectorName(latest.current),
          x: pt.x,
          y: pt.y,
          fill: "transparent",
          paint: { kind: "solid" },
          stroke: "#000000",
          strokeWidth: 1,
          strokePosition: "Centre",
          strokeVisible: true,
          vector: { nodes: [{ id: crypto.randomUUID(), x: 0, y: 0 }], closed: false },
          points: "0,0",
        });
        setEditingId(l.id);
        setDraftId(l.id);
        setNodesSelected([0]);
        setMode("Déplacer");
        drag.current = {
          base: l,
          index: 0,
          indices: [0],
          part: "curve",
          start: pt,
          recorded: true,
        };
      }
      canvas.current?.setPointerCapture(e.pointerId);
      return true;
    }
    if (!current) return false;
    const local = { x: pt.x - current.x, y: pt.y - current.y };
    if (mode === "Peinture") {
      if (pointInVector(current, local)) paint(current);
      else notify("Cliquez à l’intérieur d’une forme fermée");
      return true;
    }
    drag.current = {
      base: current,
      index: -1,
      indices: [],
      part: "marquee",
      start: local,
      recorded: true,
      additive: e.shiftKey ? nodesSelected : [],
    };
    if (!e.shiftKey) setNodesSelected([]);
    setMarquee({ kind: mode === "Lasso" ? "free" : "rect", points: [local] });
    canvas.current?.setPointerCapture(e.pointerId);
    return true;
  };
  const bend = (index: number) => {
    if (!current?.vector) return;
    const n = current.vector.nodes[index]!;
    write(
      current,
      current.vector.nodes.map((v, i) =>
        i !== index
          ? v
          : n.incoming || n.outgoing
            ? { ...v, incoming: undefined, outgoing: undefined }
            : curvedNode(current.vector!.nodes, i),
      ),
    );
  };
  const erase = (indices = nodesSelected) => {
    if (!current?.vector || current.locked || !indices.length) return;
    const nodes = current.vector.nodes.filter((_, i) => !indices.includes(i));
    if (nodes.length < 2) {
      remove();
      end();
      return;
    }
    write(current, nodes, nodes.length >= 3 && current.vector.closed);
    setNodesSelected([]);
  };
  const cut = (index: number) => {
    if (!current?.vector || current.locked) return;
    const nodes = current.vector.nodes;
    if (current.vector.closed) {
      const copy = { ...nodes[index]!, id: crypto.randomUUID() };
      write(current, [...nodes.slice(index), ...nodes.slice(0, index), copy], false);
      notify("Tracé ouvert au point " + (index + 1));
    } else if (index > 0 && index < nodes.length - 1) {
      const second = nodes.slice(index).map((n, i) => (i ? n : { ...n, id: crypto.randomUUID() }));
      const base = structuredClone(current);
      addLayer(
        "pen",
        current.x,
        current.y,
        current.w,
        current.h,
        undefined,
        {
          ...base,
          ...normalizeVector(base, second, false),
          id: crypto.randomUUID(),
          name: current.name + " — segment",
        },
        { id: current.id, patch: normalizeVector(current, nodes.slice(0, index + 1), false) },
      );
      notify("Tracé coupé en deux vecteurs");
      reset();
    } else notify("Choisissez un point intérieur pour couper un tracé ouvert");
    setNodesSelected([]);
  };
  const nodeDown = (e: PointerEvent, index: number, part: Exclude<Part, "curve"> = "node") => {
    e.stopPropagation();
    e.preventDefault();
    if (e.button !== 0 || !current?.vector || current.locked) return;
    const nodes = current.vector.nodes;
    if (part === "node" && draftId === current.id) {
      if (index === 0 && nodes.length >= 3) finish(true);
      return;
    }
    if (mode === "Peinture") return paint(current);
    if (mode === "Effacer") return erase([index]);
    if (mode === "Couper") return cut(index);
    let base = current,
      grab: Part = part;
    if (mode === "Courber" && part === "node") {
      const n = nodes[index]!;
      if (n.incoming || n.outgoing) return bend(index);
      base = {
        ...current,
        vector: {
          ...current.vector,
          nodes: nodes.map((v, i) => (i === index ? curvedNode(nodes, i) : v)),
        },
      };
      changeLayer(current.id, { vector: base.vector });
      grab = "outgoing";
    }
    const indices = e.shiftKey
      ? nodesSelected.includes(index)
        ? nodesSelected.filter((i) => i !== index)
        : [...nodesSelected, index]
      : nodesSelected.includes(index) && part === "node"
        ? nodesSelected
        : [index];
    setNodesSelected(indices);
    drag.current = {
      base,
      index,
      indices,
      part: grab,
      start: world(e),
      recorded: base !== current,
      additive: e.shiftKey ? nodesSelected : undefined,
    };
    canvas.current?.setPointerCapture(e.pointerId);
  };
  const pointerMove = (e: PointerEvent) => {
    const g = drag.current,
      pt = world(e);
    if (draftId) {
      const l = latest.current.find((v) => v.id === draftId);
      if (l) setCursor({ x: pt.x - l.x, y: pt.y - l.y });
    }
    if (!g?.base.vector) return false;
    if (g.part === "marquee") {
      const local = { x: pt.x - g.base.x, y: pt.y - g.base.y };
      setMarquee(
        (m) => m && { ...m, points: m.kind === "rect" ? [g.start, local] : [...m.points, local] },
      );
      return true;
    }
    const dx = pt.x - g.start.x,
      dy = pt.y - g.start.y;
    if (Math.hypot(dx, dy) * zoom < 3) return true;
    const d = e.shiftKey ? snap45(dx, dy) : { x: dx, y: dy };
    const nodes = g.base.vector.nodes.map((n, i) => {
      if (g.part === "node") return g.indices.includes(i) ? moveNode(n, d.x, d.y) : n;
      if (i !== g.index) return n;
      if (g.part === "curve")
        return {
          ...n,
          outgoing: { x: n.x + d.x, y: n.y + d.y },
          incoming: { x: n.x - d.x, y: n.y - d.y },
        };
      const handle = g.part,
        other = handle === "incoming" ? "outgoing" : "incoming",
        p = { x: (n[handle] || n).x + d.x, y: (n[handle] || n).y + d.y };
      return {
        ...n,
        [handle]: p,
        [other]: mirrorHandle(n, p, e.altKey ? "none" : n.mirror, n[other]),
      };
    });
    write(g.base, nodes, g.base.vector.closed, !g.recorded);
    g.recorded = true;
    return true;
  };
  const pointerUp = () => {
    const g = drag.current;
    if (
      g?.part === "node" &&
      !g.recorded &&
      g.indices.includes(g.index) &&
      g.indices.length > 1 &&
      !g.additive
    )
      setNodesSelected([g.index]);
    if (g?.part === "marquee" && marquee && current?.vector) {
      const [a, b] = marquee.points;
      const hit = (n: Point) =>
        marquee.kind === "rect"
          ? !!b &&
            n.x >= Math.min(a!.x, b.x) &&
            n.x <= Math.max(a!.x, b.x) &&
            n.y >= Math.min(a!.y, b.y) &&
            n.y <= Math.max(a!.y, b.y)
          : marquee.points.length > 2 && inside(marquee.points, n);
      const found = current.vector.nodes.flatMap((n, i) => (hit(n) ? [i] : []));
      setNodesSelected([...new Set([...(g.additive || []), ...found])]);
    }
    drag.current = null;
    setMarquee(null);
  };
  const selectAll = () => setNodesSelected(current?.vector?.nodes.map((_, i) => i) || []);
  const key = (e: KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!current && !draftId) {
      if (e.key === "Enter" && !mod && !e.altKey && layer?.vector) {
        e.preventDefault();
        edit(layer);
        return true;
      }
      return false;
    }
    if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "a") {
      e.preventDefault();
      selectAll();
      return true;
    }
    if (mod || e.altKey) return false;
    if (e.key === "Escape") {
      if (draftId) finish();
      else end();
      e.preventDefault();
      return true;
    }
    if (e.key === "Enter") {
      end();
      e.preventDefault();
      return true;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      erase();
      e.preventDefault();
      return true;
    }
    if (e.key.toLowerCase() === "v") {
      if (draftId) finish();
      setMode("Déplacer");
      setTool("move");
      return true;
    }
    if (current?.vector && nodesSelected.length && e.key.startsWith("Arrow")) {
      const n = e.shiftKey ? 10 : 1,
        dx = e.key === "ArrowLeft" ? -n : e.key === "ArrowRight" ? n : 0,
        dy = e.key === "ArrowUp" ? -n : e.key === "ArrowDown" ? n : 0;
      write(
        current,
        current.vector.nodes.map((p, i) => (nodesSelected.includes(i) ? moveNode(p, dx, dy) : p)),
      );
      e.preventDefault();
      return true;
    }
    return e.key.startsWith("Arrow");
  };
  const picked = current?.vector?.nodes.filter((_, i) => nodesSelected.includes(i)) || [];
  const position = picked.length
    ? {
        x: Math.round((current!.x + Math.min(...picked.map((n) => n.x))) * 100) / 100,
        y: Math.round((current!.y + Math.min(...picked.map((n) => n.y))) * 100) / 100,
      }
    : null;
  const coordinate = (axis: "x" | "y", value: number) => {
    if (!current?.vector || !position || !Number.isFinite(value)) return;
    const delta = value - position[axis];
    write(
      current,
      current.vector.nodes.map((n, i) =>
        nodesSelected.includes(i)
          ? moveNode(n, axis === "x" ? delta : 0, axis === "y" ? delta : 0)
          : n,
      ),
    );
  };
  const targets = (i: number) => (nodesSelected.length ? nodesSelected.includes(i) : true);
  const sync = (value: "none" | "angle" | "both") => {
    if (!current?.vector) return;
    write(
      current,
      current.vector.nodes.map((n, i) => {
        if (!targets(i)) return n;
        const next = { ...n, mirror: value };
        if (value !== "none" && n.outgoing)
          next.incoming = mirrorHandle(
            n,
            n.outgoing,
            value,
            n.incoming || { x: 2 * n.x - n.outgoing.x, y: 2 * n.y - n.outgoing.y },
          );
        return next;
      }),
    );
  };
  const radius = (value: number) => {
    if (!current?.vector) return;
    const r = Math.max(0, value || 0);
    write(
      current,
      current.vector.nodes.map((n, i) => (targets(i) ? { ...n, radius: r } : n)),
    );
  };
  const alignNodes = (side: "left" | "center" | "right" | "top" | "middle" | "bottom") => {
    if (!current?.vector || picked.length < 2) {
      notify("Sélectionnez au moins deux points à aligner");
      return;
    }
    const axis = ["left", "center", "right"].includes(side) ? "x" : "y",
      values = picked.map((n) => n[axis]),
      min = Math.min(...values),
      max = Math.max(...values),
      target =
        side === "left" || side === "top"
          ? min
          : side === "right" || side === "bottom"
            ? max
            : (min + max) / 2;
    write(
      current,
      current.vector.nodes.map((n, i) =>
        nodesSelected.includes(i)
          ? moveNode(n, axis === "x" ? target - n.x : 0, axis === "y" ? target - n.y : 0)
          : n,
      ),
    );
  };
  const close = () => {
    if (current?.vector && current.vector.nodes.length >= 3) {
      if (draftId) finish(true);
      else write(current, current.vector.nodes, true);
    }
  };
  return {
    editingId: current ? editingId : null,
    draftId,
    mode,
    setMode: (m: VectorMode) => {
      if (draftId) finish();
      setMode(m);
      setTool("move");
    },
    nodesSelected,
    cursor,
    marquee,
    position,
    picked,
    edit,
    end,
    finish,
    close,
    pointerDown,
    pointerMove,
    pointerUp,
    nodeDown,
    key,
    erase,
    cut,
    bend,
    coordinate,
    sync,
    radius,
    alignNodes,
    selectAll,
  };
}
export type VectorEditor = ReturnType<typeof useVectorEditor>;
