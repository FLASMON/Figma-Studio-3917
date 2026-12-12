import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/editor/icons";
import { PanelToggle } from "../components/editor/panel-toggle";
import { LayerListIcon } from "../components/editor/layer-list-icon";
import { Toolbar } from "../components/editor/toolbar";
import { useVectorEditor } from "../components/editor/use-vector-editor";
import { VectorOverlay } from "../components/editor/vector-overlay";
import { VectorToolbar } from "../components/editor/vector-toolbar";
import { scaleVector } from "../components/editor/vector-path";
import { Properties } from "../components/editor/properties";
import { svgFor, raster, exportFramesPDF } from "../components/editor/export-image";
import { exportLayer } from "../components/editor/export-layer";
import {
  reflowDoc,
  layoutCandidates,
  makeAutoLayoutDoc,
  moveLayoutLayers,
} from "../components/editor/auto-layout";
import { createLayer } from "../components/editor/create-layer";
import { CanvasObject } from "../components/editor/canvas-object";
import { ShareDialog } from "../components/editor/share-dialog";
import { DevDialog } from "../components/editor/dev-mode";
import { TopMenus } from "../components/editor/top-menus";
import { MainMenu } from "../components/editor/main-menu";
import {
  viewDefaults,
  styleProperties,
  matches,
  textPatch,
  organize,
} from "../components/editor/commands";
import { layerCSS } from "../components/editor/dev-mode";
import { CommandDialog } from "../components/editor/command-dialog";
import { CanvasRulers } from "../components/editor/canvas-rulers";
import { Preview } from "../components/editor/preview";
import { VariablesWindow } from "../components/editor/variables-window";
import {
  patchLayer,
  getLibrary,
  withLibrary,
  type ColorVariable,
} from "../components/editor/color-library";
import { fitToLayers } from "../components/editor/canvas-view";
import { LayerColorPicker } from "../components/editor/layer-color-picker";
import { loadDoc, toolNames, type Doc, type Layer, type Tool } from "../components/editor/model";
import { useSaveDocument } from "../queries/documents";
import { client } from "../lib/api";
const download = (data: string, name: string, type: string) => {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};
const sizedPatch = (l: Layer, p: Partial<Layer>) =>
  l.vector &&
  !p.vector &&
  ((p.w !== undefined && p.w !== l.w) || (p.h !== undefined && p.h !== l.h))
    ? { ...p, ...scaleVector(l, p.w ?? l.w, p.h ?? l.h) }
    : p;
export default function Editor() {
  const [project, setProject] = useState("gestcom");
  const [doc, setDoc] = useState<Doc>(() => loadDoc("gestcom"));
  const [pageId, setPageId] = useState("page");
  const [selected, setPrimary] = useState("main");
  const [extras, setExtras] = useState<string[]>([]);
  const setSelected = (id: string) => {
    setPrimary(id);
    setExtras([]);
  };
  const selectMany = (ids: string[]) => {
    setPrimary(ids[0] || "");
    setExtras(ids.slice(1));
  };
  const toggleSelection = (id: string) => {
    const ids = [selected, ...extras].filter(Boolean);
    selectMany(ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]);
  };
  const [view, setView] = useState<Record<string, boolean>>(() => {
    try {
      return { ...viewDefaults, ...JSON.parse(localStorage.getItem("figma-view") || "{}") };
    } catch {
      return viewDefaults;
    }
  });
  const [collapsedLeft, setCollapsedLeft] = useState(false);
  const [collapsedRight, setCollapsedRight] = useState(false);
  const [minimal, setMinimal] = useState(false);
  const copiedLayers = useRef<Layer[]>([]);
  const copiedProps = useRef<Partial<Layer> | null>(null);
  const defaults = useRef<Partial<Layer>>({});
  const [zoom, setZoom] = useState(0.0835);
  const [pan, setPan] = useState({ x: Math.max(150, (window.innerWidth - 552) * 0.28), y: 25 });
  const [tool, setTool] = useState<Tool>("move");
  const [mode, setMode] = useState("design");
  const [menu, setMenu] = useState<string | null>(null);
  const [colorTarget, setColorTarget] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [expanded, setExpanded] = useState<string[]>(["main"]);
  const [rail, setRail] = useState("Fichier");
  const [modal, setModal] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState(true);
  const [history, setHistory] = useState<Doc[]>([]);
  const [redo, setRedo] = useState<Doc[]>([]);
  const [present, setPresent] = useState(false);
  const [preview, setPreview] = useState(false);
  const [devDialog, setDevDialog] = useState(false);
  const [profileName, setProfileName] = useState(
    () => localStorage.getItem("figma-profile-name") || "Ezechiel",
  );
  const [spotlight, setSpotlight] = useState(false);
  const [versions, setVersions] = useState<{ name: string; date: number; doc: Doc }[]>(() =>
    JSON.parse(localStorage.getItem("figma-versions-gestcom") || "[]"),
  );
  const [space, setSpace] = useState(false);
  const [panels, setPanels] = useState(true);
  const [context, setContext] = useState<{ x: number; y: number } | null>(null);
  const [exportFormat, setExportFormat] = useState("PNG");
  const canvas = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const jsonInput = useRef<HTMLInputElement>(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const gesture = useRef<{
    kind: string;
    x: number;
    y: number;
    pan: { x: number; y: number };
    id?: string;
    layer?: Layer;
    before?: Doc;
    corner?: string;
    layers?: Layer[];
  } | null>(null);
  const saveMutation = useSaveDocument();
  useEffect(() => {
    let previousWidth = window.innerWidth;
    const resize = () => {
      const ratio = window.innerWidth / previousWidth;
      setPan((p) => ({ x: p.x * ratio, y: p.y }));
      previousWidth = window.innerWidth;
    };
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const page = doc.pages.find((p) => p.id === pageId) || doc.pages[0]!;
  const layer = page.layers.find((l) => l.id === selected);
  const selection = page.layers.filter((l) => l.id === selected || extras.includes(l.id));
  const notify = (s: string) => setToast(s);
  useEffect(() => {
    localStorage.setItem("figma-view", JSON.stringify(view));
  }, [view]);
  useEffect(() => {
    localStorage.setItem("figma-doc-" + project, JSON.stringify(doc));
  }, [doc, project]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const commit = (fn: (d: Doc) => Doc) => {
    setHistory((h) => [...h.slice(-59), docRef.current]);
    setRedo([]);
    setDoc((d) => reflowDoc(fn(d), d));
    setSaved(false);
  };
  const changeLayer = (id: string, patch: Partial<Layer>, record = true) => {
    const fn = (d: Doc) => ({
      ...d,
      pages: d.pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              layers: p.layers.map((l) => (l.id === id ? { ...l, ...sizedPatch(l, patch) } : l)),
            }
          : p,
      ),
    });
    if (record) commit(fn);
    else {
      setDoc((d) => reflowDoc(fn(d), d));
      setSaved(false);
    }
  };
  const mapSelection = (fn: (l: Layer) => Partial<Layer>) => {
    const ids = selection.filter((l) => !l.locked).map((l) => l.id);
    if (!ids.length) return;
    commit((d) => ({
      ...d,
      pages: d.pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              layers: p.layers.map((l) =>
                ids.includes(l.id) ? patchLayer(l, sizedPatch(l, fn(l))) : l,
              ),
            }
          : p,
      ),
    }));
  };
  const update = (p: Partial<Layer>) => {
    mapSelection(() => p);
  };
  const bindVariable = (v: ColorVariable, target: "fill" | "stroke") => {
    if (!selection.some((l) => !l.locked)) {
      notify("Sélectionnez un calque déverrouillé pour appliquer la variable");
      return;
    }
    update(
      target === "fill"
        ? { fill: v.value, fillVariable: v.id }
        : { stroke: v.value, strokeVariable: v.id },
    );
    notify("Variable " + v.name + " liée au " + (target === "fill" ? "remplissage" : "tracé"));
  };

  const switchProject = (p: string) => {
    setProject(p);
    setVersions(JSON.parse(localStorage.getItem("figma-versions-" + p) || "[]"));
    const next = loadDoc(p);
    setDoc(next);
    setSelected(
      next.pages[0]?.layers.find((l) => l.id === "main")?.id || next.pages[0]?.layers[0]?.id || "",
    );
    setPageId(next.pages[0]?.id || "page");
    setZoom(p === "shop" ? 0.1 : 0.0835);
    setPan(
      p === "shop"
        ? { x: 230, y: 190 }
        : { x: Math.max(150, (window.innerWidth - 552) * 0.28), y: 25 },
    );
    setHistory([]);
    setRedo([]);
    setMenu(null);
    setSaved(true);
    setColorTarget(null);
  };
  const undo = () => {
    if (history.length) {
      setRedo((r) => [...r, docRef.current]);
      setDoc(history[history.length - 1]!);
      setHistory((h) => h.slice(0, -1));
      setSaved(false);
    }
  };
  const redoAction = () => {
    if (redo.length) {
      setHistory((h) => [...h, docRef.current]);
      setDoc(redo[redo.length - 1]!);
      setRedo((r) => r.slice(0, -1));
      setSaved(false);
    }
  };
  const remove = () => {
    const ids = selection.filter((l) => !l.locked).map((l) => l.id);
    if (!ids.length) {
      if (selection.length) notify("Ce calque est verrouillé");
      return;
    }
    commit((d) => ({
      ...d,
      pages: d.pages.map((p) =>
        p.id === pageId ? { ...p, layers: p.layers.filter((l) => !ids.includes(l.id)) } : p,
      ),
    }));
    selectMany(selection.filter((l) => l.locked).map((l) => l.id));
    setContext(null);
  };
  const duplicate = () => {
    if (!selection.length) return;
    const copies = selection.map((l) => ({
      ...structuredClone(l),
      id: crypto.randomUUID(),
      name: l.name + " copie",
      x: l.x + 80,
      y: l.y + 80,
      locked: false,
    }));
    commit((d) => ({
      ...d,
      pages: d.pages.map((p) => (p.id === pageId ? { ...p, layers: [...p.layers, ...copies] } : p)),
    }));
    selectMany(copies.map((l) => l.id));
    setContext(null);
  };
  const save = async () => {
    try {
      await saveMutation.mutateAsync({ id: project, data: JSON.stringify(docRef.current) });
      setSaved(true);
      notify("Projet enregistré");
    } catch {
      notify("Sauvegarde serveur impossible — copie locale conservée");
    }
  };
  const addLayer = (
    t: Tool,
    x: number,
    y: number,
    w = 240,
    h = 180,
    src?: string,
    patch?: Partial<Layer>,
    split?: { id: string; patch: Partial<Layer> },
  ) => {
    const l = createLayer(t, x, y, w, h, defaults.current, src, patch);
    commit((d) => ({
      ...d,
      pages: d.pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              layers: [
                ...p.layers.map((old) => (old.id === split?.id ? { ...old, ...split.patch } : old)),
                l,
              ],
            }
          : p,
      ),
    }));
    setSelected(l.id);
    return l;
  };
  const vector = useVectorEditor({
    tool,
    setTool,
    layer,
    layers: page.layers,
    project,
    pageId,
    zoom,
    pan,
    canvas,
    addLayer,
    changeLayer,
    remove,
    notify,
  });
  const changeMode = (m: string) => {
    setMode(m);
    if (m === "code" && !localStorage.getItem("figma-dev-enabled")) setDevDialog(true);
    if (m === "draw") setTool("pencil");
  };
  const addVersion = () => {
    const v = [
      {
        name: "Version " + (versions.length + 1),
        date: Date.now(),
        doc: structuredClone(docRef.current),
      },
      ...versions,
    ].slice(0, 20);
    setVersions(v);
    localStorage.setItem("figma-versions-" + project, JSON.stringify(v));
    notify("Version enregistrée");
  };
  const zoomDetail = () => {
    const l = page.layers.find((l) => l.id === "main");
    if (!l) return;
    setSelected(l.id);
    setZoom(0.71);
    setPan({ x: 18 - l.x * 0.71, y: -l.y * 0.71 });
  };
  const focusLayer = (l: Layer) => {
    setSelected(l.id);
    if (canvas.current) {
      const r = canvas.current.getBoundingClientRect();
      setPan({ x: Math.max(45, (r.width - l.w * zoom) / 2) - l.x * zoom, y: 35 - l.y * zoom });
    }
  };
  const fit = () =>
    fitToLayers(
      page.layers.filter((l) => l.visible),
      canvas.current,
      setZoom,
      setPan,
    );
  const exportDoc = async (format: string) => {
    setMenu(null);
    if (format === "JSON") {
      download(JSON.stringify(doc, null, 2), doc.name + ".json", "application/json");
      notify("Projet JSON exporté");
      return;
    }
    const items = selection.length ? selection : page.layers.filter((l) => l.visible);
    if (!items.length) return;
    const x = Math.min(...items.map((l) => l.x)),
      y = Math.min(...items.map((l) => l.y)),
      w = Math.max(...items.map((l) => l.x + l.w)) - x,
      h = Math.max(...items.map((l) => l.y + l.h)) - y;
    try {
      const elements = await Promise.all(items.map((l) => exportLayer(l, x, y)));
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${elements.join("")}</svg>`;
      if (format === "SVG") download(svg, (layer?.name || doc.name) + ".svg", "image/svg+xml");
      else {
        const img = new window.Image();
        img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
        await img.decode();
        const c = document.createElement("canvas");
        const ratio = Math.min(1, 8000 / Math.max(w, h));
        c.width = Math.ceil(w * ratio);
        c.height = Math.ceil(h * ratio);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        if (format === "PDF") {
          const { jsPDF } = await import("jspdf");
          const pdf = new jsPDF({
            orientation: c.width > c.height ? "landscape" : "portrait",
            unit: "px",
            format: [c.width, c.height],
            hotfixes: ["px_scaling"],
          });
          pdf.addImage(c.toDataURL("image/png"), "PNG", 0, 0, c.width, c.height);
          pdf.save((layer?.name || doc.name) + ".pdf");
          notify("Export PDF terminé");
          return;
        }
        const a = document.createElement("a");
        a.download = (layer?.name || doc.name) + ".png";
        a.href = c.toDataURL();
        a.click();
      }
      notify("Export " + format + " terminé");
    } catch {
      notify("L’export a échoué");
    }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (e.altKey) addVersion();
        else void save();
        return;
      }
      if ((e.target as HTMLElement).matches("input,textarea,select")) return;
      if (
        !modal &&
        !colorTarget &&
        !present &&
        !preview &&
        !devDialog &&
        (!menu || e.key !== "Escape") &&
        vector.key(e)
      )
        return;
      const k = e.key.toLowerCase();
      const shortcuts: Record<string, string> = {
        b: "text:bold",
        i: "text:italic",
        u: "text:underline",
        a: e.shiftKey ? "select-invert" : "select-all",
        f: e.shiftKey ? "search-next" : "search",
        y: "Rétablir",
        "0": "zoom-100",
        "+": "zoom-in",
        "=": "zoom-in",
        "-": "zoom-out",
        k: "actions",
      };
      if (mod && e.altKey && ["c", "v", "a", "l", "t", "r", "j"].includes(k)) {
        e.preventDefault();
        command(
          (
            {
              c: "copy-properties",
              v: "paste-properties",
              a: "same:properties",
              l: "text-align:left",
              t: "text-align:center",
              r: "text-align:right",
              j: "text-align:justify",
            } as Record<string, string>
          )[k]!,
        );
        return;
      }
      if (mod && e.shiftKey && k === "d") {
        e.preventDefault();
        command("search-prev");
        return;
      }
      if (mod && k === "c") {
        e.preventDefault();
        if (e.shiftKey) command("copy:png");
        else copySelection();
        return;
      }
      if (mod && k === "v") {
        e.preventDefault();
        void pasteSelection();
        return;
      }
      if (mod && e.shiftKey && k === "r") {
        e.preventDefault();
        void pasteSelection(true);
        return;
      }
      if (mod && e.shiftKey && k === "o") {
        e.preventDefault();
        command("view:outlines");
        return;
      }
      if (mod && e.shiftKey && k === "p") {
        e.preventDefault();
        command("view:pixelPreview");
        return;
      }
      if (mod && e.shiftKey && k === "e") {
        e.preventDefault();
        command("Exporter");
        return;
      }
      if (mod && e.shiftKey && ["x", "7", "8"].includes(k)) {
        e.preventDefault();
        command(k === "x" ? "text:strike" : k === "7" ? "text:numbered" : "text:bullets");
        return;
      }
      if (mod && k === "'") {
        e.preventDefault();
        command("view:pixels");
        return;
      }
      if (mod && !e.altKey && shortcuts[k]) {
        e.preventDefault();
        command(shortcuts[k]!);
        return;
      }
      if (e.altKey && !mod && ["1", "2", "8", "9"].includes(k)) {
        e.preventDefault();
        command(
          (
            {
              "1": "panel-layers",
              "2": "panel-libraries",
              "8": "panel-design",
              "9": "panel-prototype",
            } as Record<string, string>
          )[k]!,
        );
        return;
      }
      if (e.altKey && !mod && ["a", "h", "d", "w", "v", "s"].includes(k)) {
        e.preventDefault();
        command(
          e.shiftKey && ["h", "v"].includes(k)
            ? "distribute:" + (k === "h" ? "x" : "y")
            : "align:" +
                (
                  {
                    a: "left",
                    h: "center",
                    d: "right",
                    w: "top",
                    v: "middle",
                    s: "bottom",
                  } as Record<string, string>
                )[k],
        );
        return;
      }
      if (!mod && !e.altKey && e.shiftKey && ["g", "r", "c", "y", "d"].includes(k)) {
        e.preventDefault();
        command(
          (
            {
              g: "view:guides",
              r: "view:rulers",
              c: "view:comments",
              y: "view:annotations",
              d: "dev",
            } as Record<string, string>
          )[k]!,
        );
        return;
      }
      if (e.key === "@") {
        e.preventDefault();
        command(e.ctrlKey && e.shiftKey ? "minimal" : "panels");
        return;
      }
      if (["PageUp", "PageDown", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        command(
          (
            {
              PageUp: "page-prev",
              PageDown: "page-next",
              Home: "frame-prev",
              End: "frame-next",
            } as Record<string, string>
          )[e.key]!,
        );
        return;
      }
      if (!mod && !e.altKey && k === "n") {
        command(e.shiftKey ? "frame-prev" : "frame-next");
        return;
      }
      if (!mod && !e.altKey && k === "i") {
        command("eyedropper");
        return;
      }
      if (mod && e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) redoAction();
        else undo();
        return;
      }
      if (mod && e.key === "d") {
        e.preventDefault();
        duplicate();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove();
        return;
      }
      if (e.key === "Escape") {
        if (!panels) setPanels(true);
        if (minimal) setMinimal(false);
        setMenu(null);
        setModal(null);
        setColorTarget(null);
        setPresent(false);
        setPreview(false);
        setDevDialog(false);
        setContext(null);
        return;
      }
      if (e.key === "Enter" && mod && e.altKey) {
        e.preventDefault();
        setPresent(true);
        return;
      }
      if (e.key === " " && e.shiftKey) {
        e.preventDefault();
        setPreview((v) => !v);
        return;
      }
      if (e.key === "2" && e.shiftKey) {
        e.preventDefault();
        zoomSelection();
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        setSpace(true);
      }
      if (e.key === "1" && e.shiftKey) {
        fit();
        return;
      }
      const keys: Record<string, Tool> = {
        v: "move",
        h: "hand",
        k: "scale",
        f: "frame",
        r: "rectangle",
        o: "ellipse",
        t: "text",
        l: e.shiftKey ? "arrow" : "line",
        p: e.shiftKey ? "pencil" : "pen",
        s: e.shiftKey ? "section" : "slice",
      };
      if (keys[e.key.toLowerCase()]) {
        setTool(keys[e.key.toLowerCase()]!);
        setMenu(null);
      }
      if (layer && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const n = e.shiftKey ? 10 : 1;
        mapSelection((l) => ({
          x: l.x + (e.key === "ArrowLeft" ? -n : e.key === "ArrowRight" ? n : 0),
          y: l.y + (e.key === "ArrowUp" ? -n : e.key === "ArrowDown" ? n : 0),
        }));
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " ") setSpace(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
    };
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const r = el.getBoundingClientRect();
        const px = e.clientX - r.left,
          py = e.clientY - r.top;
        setZoom((z) => {
          const nz = Math.max(0.02, Math.min(3, z * Math.exp(-e.deltaY * 0.006)));
          setPan((p) => ({ x: px - ((px - p.x) * nz) / z, y: py - ((py - p.y) * nz) / z }));
          return nz;
        });
      } else setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  const pointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    setMenu(null);
    setColorTarget(null);
    setContext(null);
    const r = canvas.current!.getBoundingClientRect();
    const x = (e.clientX - r.left - pan.x) / zoom,
      y = (e.clientY - r.top - pan.y) / zoom;
    if (tool === "hand" || space || e.button === 1) {
      gesture.current = { kind: "pan", x: e.clientX, y: e.clientY, pan };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (vector.pointerDown(e, { x, y })) return;
    if (tool === "move" || tool === "scale") {
      setSelected("");
      return;
    }
    const l = addLayer(
      tool,
      x,
      y,
      tool === "line" || tool === "arrow" ? 400 : 240,
      tool === "line" || tool === "arrow" ? 8 : 180,
    );
    gesture.current = { kind: "draw", x: e.clientX, y: e.clientY, pan, id: l.id, layer: l };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) {
      vector.pointerMove(e);
      return;
    }
    const dx = (e.clientX - g.x) / zoom,
      dy = (e.clientY - g.y) / zoom;
    if (g.kind === "pan") {
      setPan({ x: g.pan.x + e.clientX - g.x, y: g.pan.y + e.clientY - g.y });
      return;
    }
    if (!g.layer || !g.id) return;
    if (g.kind === "draw" && g.layer.type === "pencil") {
      const point = `${Math.round(dx)},${Math.round(dy)}`;
      g.layer.points = (g.layer.points || "0,0") + " " + point;
      changeLayer(
        g.id,
        { points: g.layer.points, w: Math.max(g.layer.w, dx), h: Math.max(g.layer.h, dy) },
        false,
      );
      return;
    }
    if (g.kind === "drag") {
      const originals = g.layers || [g.layer];
      setDoc((d) => moveLayoutLayers(d, pageId, originals, dx, dy));
      setSaved(false);
    } else if (g.kind === "resize" || g.kind === "draw") {
      changeLayer(
        g.id,
        {
          w: Math.max(
            10,
            Math.round(
              g.kind === "draw" ? Math.abs(dx) : g.layer.w + (g.corner?.includes("l") ? -dx : dx),
            ),
          ),
          h: Math.max(
            8,
            Math.round(
              g.kind === "draw" ? Math.abs(dy) : g.layer.h + (g.corner?.includes("t") ? -dy : dy),
            ),
          ),
          ...(g.kind === "resize"
            ? {
                x: g.layer.x + (g.corner?.includes("l") ? dx : 0),
                y: g.layer.y + (g.corner?.includes("t") ? dy : 0),
              }
            : {}),
          ...(g.kind === "draw"
            ? { x: g.layer.x + Math.min(0, dx), y: g.layer.y + Math.min(0, dy) }
            : {}),
        },
        false,
      );
    }
  };
  const onUp = () => {
    vector.pointerUp();
    const g = gesture.current;
    if (g?.before && g.before !== docRef.current) {
      setHistory((h) => [...h, g.before!]);
      setRedo([]);
    }
    gesture.current = null;
  };
  const startDrag = (e: React.PointerEvent, l: Layer) => {
    if (
      e.button !== 0 ||
      vector.editingId ||
      tool === "hand" ||
      space ||
      !["move", "scale"].includes(tool)
    )
      return;
    e.stopPropagation();
    if (e.shiftKey) {
      toggleSelection(l.id);
      return;
    }
    if (!selection.some((v) => v.id === l.id)) setSelected(l.id);
    setMenu(null);
    setContext(null);
    if (l.locked) return;
    gesture.current = {
      kind: tool === "scale" ? "resize" : "drag",
      x: e.clientX,
      y: e.clientY,
      pan,
      id: l.id,
      layer: { ...l },
      before: doc,
      layers: selection.some((v) => v.id === l.id)
        ? selection.filter((v) => !v.locked).map((v) => ({ ...v }))
        : [{ ...l }],
    };
    canvas.current?.setPointerCapture(e.pointerId);
  };
  const zoomSelection = () => {
    if (selection.length === 1 && layer?.id === "main") {
      zoomDetail();
      return;
    }
    const r = canvas.current?.getBoundingClientRect();
    if (!r || !selection.length) return;
    const x = Math.min(...selection.map((l) => l.x)),
      y = Math.min(...selection.map((l) => l.y));
    const w = Math.max(...selection.map((l) => l.x + l.w)) - x,
      h = Math.max(...selection.map((l) => l.y + l.h)) - y;
    const z = Math.max(0.02, Math.min(3, (r.width - 80) / w, (r.height - 100) / h));
    setZoom(z);
    setPan({ x: (r.width - w * z) / 2 - x * z, y: (r.height - h * z) / 2 - y * z });
  };
  const writeClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(label + " copié");
    } catch {
      notify("Le navigateur a refusé l’accès au presse-papiers");
    }
  };
  const copySelection = () => {
    copiedLayers.current = structuredClone(selection);
    void writeClipboard(
      JSON.stringify({ kind: "figma-local-layers", layers: selection }),
      "Calques",
    );
  };
  const pasteSelection = async (replace = false) => {
    let copies = copiedLayers.current;
    if (!copies.length) {
      try {
        const data = JSON.parse(await navigator.clipboard.readText());
        if (
          data.kind === "figma-local-layers" &&
          Array.isArray(data.layers) &&
          data.layers.every(
            (l: Layer) => typeof l.id === "string" && Number.isFinite(l.x) && Number.isFinite(l.w),
          )
        )
          copies = data.layers;
      } catch {
        /* Clipboard may be unavailable. */
      }
    }
    if (!copies.length) {
      notify("Copiez d’abord des calques avec Ctrl+C");
      return;
    }
    const minX = Math.min(...copies.map((l) => l.x)),
      minY = Math.min(...copies.map((l) => l.y));
    const pasted = copies.map((l) => ({
      ...structuredClone(l),
      id: crypto.randomUUID(),
      x: l.x - minX + (layer?.x ?? minX + 80),
      y: l.y - minY + (layer?.y ?? minY + 80),
      locked: false,
    }));
    const removed = replace ? selection.filter((l) => !l.locked).map((l) => l.id) : [];
    commit((d) => ({
      ...d,
      pages: d.pages.map((p) =>
        p.id === pageId
          ? { ...p, layers: [...p.layers.filter((l) => !removed.includes(l.id)), ...pasted] }
          : p,
      ),
    }));
    selectMany(pasted.map((l) => l.id));
    notify(replace ? "Sélection remplacée" : "Calques collés sur la sélection");
  };
  const createLocalFile = (branch = false) => {
    if (branch) addVersion();
    const id = "local-" + crypto.randomUUID(),
      next: Doc = branch
        ? { ...structuredClone(doc), name: doc.name + " — branche" }
        : { name: "Sans titre", pages: [{ id: "page", name: "Page", layers: [] }] };
    const recent = JSON.parse(localStorage.getItem("figma-local-files") || "[]");
    localStorage.setItem("figma-local-files", JSON.stringify([...recent, { id, name: next.name }]));
    localStorage.setItem("figma-doc-" + id, JSON.stringify(next));
    setProject(id);
    setDoc(next);
    setPageId(next.pages[0]!.id);
    setSelected(next.pages[0]!.layers[0]?.id || "");
    setVersions([]);
    setHistory([]);
    setRedo([]);
    setSaved(false);
    setPan({ x: 60, y: 50 });
    setZoom(branch ? zoom : 1);
    notify(
      branch
        ? "Branche locale créée, fichier original conservé"
        : "Nouveau fichier Design local créé",
    );
  };
  const command = (id: string) => {
    setMenu(null);
    if (id.startsWith("view:")) {
      const key = id.slice(5);
      setView((v) => ({ ...v, [key]: !v[key] }));
      return;
    }
    if (id.startsWith("text:") || id.startsWith("text-")) {
      const texts = selection.filter((l) => ["text", "textPath"].includes(l.type));
      if (!texts.length) {
        notify("Sélectionnez un calque de texte éditable");
        return;
      }
      mapSelection((l) => (texts.some((t) => t.id === l.id) ? textPatch(l, id) : {}));
      return;
    }
    if (id.startsWith("same:")) {
      if (layer)
        selectMany(
          page.layers.filter((l) => l.visible && matches(l, layer, id.slice(5))).map((l) => l.id),
        );
      return;
    }
    if (["round", "tidy"].includes(id) || /^(align|stack|distribute):/.test(id)) {
      const changes = organize(
        selection.filter((l) => !l.locked),
        id,
        page.layers.find((l) => l.id === "main"),
      );
      mapSelection((l) => changes.get(l.id) || {});
      return;
    }
    if (id.startsWith("copy:")) {
      if (!selection.length && id !== "copy:css-all") {
        notify("Sélectionnez un calque");
        return;
      }
      const kind = id.slice(5);
      if (kind === "text")
        void writeClipboard(selection.map((l) => l.text || l.name).join("\n"), "Texte");
      else if (kind === "css" || kind === "css-all")
        void writeClipboard(
          (kind === "css" ? selection : page.layers).map((l) => layerCSS(l)).join("\n\n"),
          "CSS",
        );
      else if (kind === "svg")
        void svgFor(selection)
          .then(({ svg }) => writeClipboard(svg, "SVG"))
          .catch(() => notify("Copie SVG impossible"));
      else
        void raster(selection)
          .then(async (c) => {
            const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve));
            if (!blob) return;
            try {
              await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
              notify("PNG copié");
            } catch {
              notify("Copie d’image refusée par le navigateur — utilisez l’export PNG");
            }
          })
          .catch(() => notify("Copie PNG impossible"));
      return;
    }
    if (id === "copy-properties") {
      if (layer) {
        copiedProps.current = styleProperties(layer);
        notify("Propriétés copiées");
      }
      return;
    }
    if (id === "paste-properties") {
      if (copiedProps.current) update(structuredClone(copiedProps.current));
      else notify("Copiez d’abord des propriétés");
      return;
    }
    if (id === "defaults") {
      if (layer) {
        defaults.current = styleProperties(layer);
        notify("Style utilisé pour les prochains objets de cette session");
      }
      return;
    }
    if (id === "paste" || id === "paste-replace") {
      void pasteSelection(id === "paste-replace");
      return;
    }
    if (id === "select-all") {
      selectMany(page.layers.filter((l) => l.visible).map((l) => l.id));
      return;
    }
    if (id === "select-none") {
      setSelected("");
      return;
    }
    if (id === "select-invert") {
      selectMany(
        page.layers
          .filter((l) => l.visible && !selection.some((v) => v.id === l.id))
          .map((l) => l.id),
      );
      return;
    }
    if (["search", "search-next", "search-prev"].includes(id)) {
      setSearchOpen(true);
      const found = page.layers.filter((l) =>
        (l.name + (l.text || "")).toLowerCase().includes(search.toLowerCase()),
      );
      if (id !== "search" && found.length) {
        const at = found.findIndex((l) => l.id === selected),
          next = found[(at + (id === "search-prev" ? -1 : 1) + found.length) % found.length]!;
        focusLayer(next);
      } else
        setTimeout(
          () => document.querySelector<HTMLInputElement>(".layer-search input")?.focus(),
          0,
        );
      return;
    }
    if (["actions", "replace", "memory", "preferences", "agents", "help"].includes(id)) {
      setModal(id);
      return;
    }
    if (id === "external") {
      notify("Service Figma externe non connecté dans cet éditeur local");
      return;
    }
    if (id === "collapse-left") {
      setCollapsedLeft((v) => !v);
      return;
    }
    if (id === "minimal") {
      setMinimal((v) => !v);
      return;
    }
    if (id === "panels") {
      setColorTarget(null);
      if (!collapsedLeft || (!collapsedRight && !matchMedia("(max-width:650px)").matches))
        setPanels((v) => !v);
      else { setCollapsedLeft(false); setCollapsedRight(false); setPanels(true); }
      return;
    }
    if (id === "panel-layers") {
      setPanels(true);
      setCollapsedLeft(false);
      return;
    }
    if (id === "panel-design" || id === "panel-prototype") {
      setPanels(true);
      setCollapsedRight(false);
      changeMode(id === "panel-design" ? "design" : "prototype");
      return;
    }
    if (id === "panel-libraries" || id === "panel-variables") {
      setModal(id === "panel-libraries" ? "resources" : "variables");
      return;
    }
    if (id === "dev" || id === "draw") {
      changeMode(id === "dev" ? "code" : "draw");
      return;
    }
    if (["pen", "pencil", "textPath", "add-text"].includes(id)) {
      setTool(id === "add-text" ? "text" : (id as Tool));
      return;
    }
    if (id === "zoom-in" || id === "zoom-out" || id === "zoom-100") {
      setZoom((z) =>
        id === "zoom-100" ? 1 : Math.max(0.02, Math.min(3, z * (id === "zoom-in" ? 1.25 : 0.8))),
      );
      return;
    }
    if (id === "zoom-selection") {
      zoomSelection();
      return;
    }
    if (id === "page-prev" || id === "page-next") {
      const at = doc.pages.findIndex((p) => p.id === pageId),
        next =
          doc.pages[
            Math.max(0, Math.min(doc.pages.length - 1, at + (id === "page-next" ? 1 : -1)))
          ]!;
      setPageId(next.id);
      setSelected(next.layers[0]?.id || "");
      return;
    }
    if (id === "frame-prev" || id === "frame-next") {
      const frames = page.layers.filter((l) => l.visible && ["frame", "image"].includes(l.type));
      if (frames.length) {
        const at = frames.findIndex((l) => l.id === selected);
        focusLayer(frames[(at + (id === "frame-next" ? 1 : -1) + frames.length) % frames.length]!);
      }
      return;
    }
    if (id === "eyedropper") {
      const EyeDropper = (
        window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }
      ).EyeDropper;
      if (EyeDropper)
        void new EyeDropper()
          .open()
          .then(({ sRGBHex }) => update({ fill: sRGBHex }))
          .catch(() => {});
      else setColorTarget("fill");
      return;
    }
    if (id === "lock" || id === "visibility") {
      const ids = selection.map((l) => l.id);
      commit((d) => ({
        ...d,
        pages: d.pages.map((p) =>
          p.id === pageId
            ? {
                ...p,
                layers: p.layers.map((l) =>
                  ids.includes(l.id)
                    ? { ...l, ...(id === "lock" ? { locked: !l.locked } : { visible: !l.visible }) }
                    : l,
                ),
              }
            : p,
        ),
      }));
      return;
    }
    if (id === "flip:x" || id === "flip:y") {
      mapSelection((l) => (id === "flip:x" ? { flipX: !l.flipX } : { flipY: !l.flipY }));
      return;
    }
    if (id === "front" || id === "back") {
      const ids = selection.map((l) => l.id);
      commit((d) => ({
        ...d,
        pages: d.pages.map((p) =>
          p.id === pageId
            ? {
                ...p,
                layers:
                  id === "front"
                    ? [
                        ...p.layers.filter((l) => !ids.includes(l.id)),
                        ...p.layers.filter((l) => ids.includes(l.id)),
                      ]
                    : [
                        ...p.layers.filter((l) => ids.includes(l.id)),
                        ...p.layers.filter((l) => !ids.includes(l.id)),
                      ],
              }
            : p,
        ),
      }));
      return;
    }
    if (id === "PDF frames") {
      void exportFramesPDF(page.layers, doc.name, notify);
      return;
    }
    if (id === "Nouveau Design" || id === "Branche") {
      createLocalFile(id === "Branche");
      return;
    }
    action(id);
  };
  const action = (name: string) => {
    setMenu(null);
    if (name === "Enregistrer") void save();
    else if (name === "Annuler") undo();
    else if (name === "Rétablir") redoAction();
    else if (name === "Dupliquer") duplicate();
    else if (name === "Supprimer") remove();
    else if (name === "Copie locale") void exportDoc("JSON");
    else if (name === "Version") addVersion();
    else if (name === "Versions") setModal("versions");
    else if (name === "PDF") void exportDoc("PDF");
    else if (name === "Nouveau") {
      const p = { id: crypto.randomUUID(), name: "Page " + (doc.pages.length + 1), layers: [] };
      commit((d) => ({ ...d, pages: [...d.pages, p] }));
      setPageId(p.id);
      setSelected("");
    } else if (name === "Branche") {
      addVersion();
      commit((d) => ({ ...d, name: d.name + " — branche" }));
      notify("Branche locale créée, version originale conservée");
    } else if (name === "Exporter") setModal("export");
    else if (name === "Importer un projet") jsonInput.current?.click();
    else if (name === "Tout afficher") fit();
    else if (name === "Image/vidéo…") imageInput.current?.click();
    else if (name === "Retour aux fichiers") setModal("files");
    else setModal("help");
  };
  const togglePanel = (side: "left" | "right") => {
    setMenu(null);
    setColorTarget(null);
    setCollapsedLeft((v) => panels ? (side === "left" ? !v : v) : side !== "left");
    setCollapsedRight((v) => panels ? (side === "right" ? !v : v) : side !== "right");
    setPanels(true);
  };
  return (
    <div
      className={
        "editor-shell" +
        (panels ? "" : " panels-hidden") +
        (collapsedLeft ? " left-collapsed" : "") +
        (collapsedRight ? " right-collapsed" : "") +
        (minimal ? " minimal-ui" : "")
      }
    >
      <header className="browser-strip">
        <div>
          <button title="Fichiers" onClick={() => setModal("files")}><Icon name="Figma" size={15} /></button>
          <PanelToggle side="both" open={panels && (!collapsedLeft || !collapsedRight)} onClick={() => command("panels")} />
          <PanelToggle side="left" open={panels && !collapsedLeft} onClick={togglePanel} />
          <button title="Annuler" onClick={undo}>
            <Icon name="ArrowLeft" size={14} />
          </button>
          <button title="Rétablir" onClick={redoAction}>
            <Icon name="ArrowRight" size={14} />
          </button>
          <button title="Enregistrer" disabled={saveMutation.isPending} onClick={() => void save()}>
            <Icon name={saved ? "Check" : "Save"} size={14} />
          </button>
        </div>
        <span>figma.com</span>
        <div>
          <PanelToggle side="right" open={panels && !collapsedRight} onClick={togglePanel} />
          <button title="Aide" onClick={() => setModal("help")}>
            <Icon name="SlidersHorizontal" size={13} />
          </button>
        </div>
      </header>
      <nav className="rail">
        <button
          className="figma-menu-button"
          title="Menu principal"
          onClick={() => setMenu(menu === "main" ? null : "main")}
        >
          <Icon name="Figma" size={18} />
        </button>
        {(["Fichier", "Agents", "Ressources", "Outils", "Variables"] as const).map((s, i) => (
          <button
            key={s}
            className={rail === s ? "rail-active" : ""}
            onClick={() => {
              setRail(s);
              if (s !== "Fichier")
                setModal(
                  s === "Agents"
                    ? "agents"
                    : s === "Variables"
                      ? "variables"
                      : s === "Ressources"
                        ? "resources"
                        : "help",
                );
            }}
          >
            <Icon
              name={(["File", "Sparkles", "Circle", "Boxes", "Circle"] as const)[i]}
              size={17}
            />
            <span>{s}</span>
          </button>
        ))}
        <button className="rail-bottom" title="Raccourcis" onClick={() => setModal("help")}>
          <Icon name="SlidersHorizontal" size={15} />
        </button>
      </nav>
      <div className="side-panel side-panel-left" id="panel-left" inert={!panels || collapsedLeft}>
        <aside className="layers-panel">
          <div className="project-title">
            <button onClick={() => setMenu(menu === "project" ? null : "project")}>
              {doc.name}
              <Icon name="ChevronDown" size={10} />
            </button>
            <button title="Fichiers récents" onClick={() => setModal("files")}>
              <Icon name="PanelLeft" size={13} />
            </button>
          </div>
          <div className="project-subtitle">
            Brouillons <span>Gratuit</span>
            <span
              className="save-status"
              title={saved ? "Enregistré" : "Modifications enregistrées localement"}
            >
              {saveMutation.isPending ? "…" : saved ? "" : "•"}
            </span>
          </div>
          <div className="pages-header">
            <strong>Pages</strong>
            <button title="Rechercher les calques" onClick={() => setSearchOpen(!searchOpen)}>
              <Icon name="Search" size={13} />
            </button>
            <button
              title="Ajouter une page"
              onClick={() => {
                const p = {
                  id: crypto.randomUUID(),
                  name: "Page " + (doc.pages.length + 1),
                  layers: [],
                };
                commit((d) => ({ ...d, pages: [...d.pages, p] }));
                setPageId(p.id);
                setSelected("");
              }}
            >
              <Icon name="Plus" size={13} />
            </button>
          </div>
          {[...doc.pages].reverse().map((p) => (
            <button
              className={"page-item " + (pageId === p.id ? "page-active" : "")}
              key={p.id}
              onClick={() => {
                setPageId(p.id);
                setSelected(p.layers[0]?.id || "");
              }}
              onDoubleClick={() => {
                setModal("renamePage");
              }}
            >
              {p.name}
            </button>
          ))}
          <div className="layers-header">
            <strong>Calques</strong>
            <button
              title="Développer les calques"
              onClick={() => setExpanded(expanded.length ? [] : page.layers.map((l) => l.id))}
            >
              <Icon name="SlidersHorizontal" size={12} />
            </button>
          </div>
          {searchOpen && (
            <div className="layer-search">
              <Icon name="Search" size={13} />
              <input
                aria-label="Rechercher les calques"
                placeholder="Rechercher"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}
          <div className="layer-list">
            {[...page.layers]
              .reverse()
              .filter((l) => l.name.toLowerCase().includes(search.toLowerCase()))
              .map((l) => (
                <div key={l.id}>
                  <div
                    className={
                      "layer-row " +
                      (selection.some((v) => v.id === l.id) ? "layer-selected" : "") +
                      (l.visible ? "" : " layer-hidden")
                    }
                  >
                    {!l.vector && l.src ? (
                      <button
                        className="expand-layer"
                        title={expanded.includes(l.id) ? "Réduire" : "Développer"}
                        aria-expanded={expanded.includes(l.id)}
                        onClick={() =>
                          setExpanded((a) =>
                            a.includes(l.id) ? a.filter((v) => v !== l.id) : [...a, l.id],
                          )
                        }
                      >
                        <Icon name={expanded.includes(l.id) ? "ChevronDown" : "ChevronRight"} size={10} />
                      </button>
                    ) : <span className="layer-indent" aria-hidden="true" />}
                    <button
                      className="layer-name"
                      onClick={(e) => (e.shiftKey ? toggleSelection(l.id) : setSelected(l.id))}
                      onDoubleClick={() => focusLayer(l)}
                    >
                      <LayerListIcon layer={l} />
                      <span title={l.name}>{l.name}</span>
                    </button>
                    <button
                      className={"layer-visibility " + (!l.visible ? "always" : "")}
                      title={l.visible ? "Masquer" : "Afficher"}
                      onClick={() => changeLayer(l.id, { visible: !l.visible })}
                    >
                      <Icon name={l.visible ? "Eye" : "EyeOff"} size={11} />
                    </button>
                    <button
                      className={"layer-visibility " + (l.locked ? "always" : "")}
                      title={l.locked ? "Déverrouiller" : "Verrouiller"}
                      onClick={() => changeLayer(l.id, { locked: !l.locked })}
                    >
                      <Icon name={l.locked ? "LockKeyhole" : "UnlockKeyhole"} size={10} />
                    </button>
                  </div>
                  {!l.vector && expanded.includes(l.id) && l.src && (
                    <button
                      className={"child-layer " + (selected === l.id ? "selected-child" : "")}
                      onClick={(e) => (e.shiftKey ? toggleSelection(l.id) : setSelected(l.id))}
                    >
                      <Icon name="image" size={12} />{" "}
                      {l.id === "main" ? "Body" : "Image de référence"}
                    </button>
                  )}
                </div>
              ))}
          </div>
        </aside>
      </div>
      <main
        ref={canvas}
        className={
          "canvas tool-" +
          tool +
          (space ? " panning" : "") +
          (view.outlines ? " show-outlines" : "") +
          (view.pixelPreview ? " pixel-preview" : "") +
          (view.guides ? "" : " guides-hidden") +
          (view.labels ? "" : " labels-hidden") +
          (view.annotations ? "" : " annotations-hidden")
        }
        style={
          view.pixels && zoom >= 2
            ? {
                backgroundImage:
                  "linear-gradient(#ffffff10 1px, transparent 1px),linear-gradient(90deg,#ffffff10 1px,transparent 1px)",
                backgroundSize: `${zoom}px ${zoom}px`,
                backgroundPosition: `${pan.x}px ${pan.y}px`,
              }
            : undefined
        }
        onPointerDown={pointerDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={() => {
          if (tool === "move" && layer?.vector && !vector.editingId) vector.edit(layer);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setContext({ x: e.clientX, y: e.clientY });
        }}
      >
        <div
          className="canvas-world"
          style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})` }}
        >
          {page.layers
            .filter(
              (l) =>
                (l.visible || (view.outlines && view.hidden)) &&
                (l.type !== "comment" || view.comments) &&
                (l.type !== "slice" || view.slices),
            )
            .map((l) => (
              <CanvasObject
                key={l.id}
                layer={l}
                zoom={zoom}
                view={view}
                selected={selection.some((v) => v.id === l.id)}
                editing={vector.editingId === l.id}
                onPointerDown={(e) => startDrag(e, l)}
                onDoubleClick={() => {
                  if (vector.editingId || tool === "pen") return;
                  if (l.vector) {
                    setSelected(l.id);
                    vector.edit(l);
                  } else if (l.type === "text" || l.type === "textPath") {
                    setSelected(l.id);
                    setModal("editText");
                  } else focusLayer(l);
                }}
                onResize={(e, corner) => {
                  gesture.current = {
                    kind: "resize",
                    x: e.clientX,
                    y: e.clientY,
                    pan,
                    id: l.id,
                    layer: { ...l },
                    before: doc,
                    corner,
                  };
                  canvas.current?.setPointerCapture(e.pointerId);
                }}
              />
            ))}
        </div>
        {vector.editingId && layer && (
          <VectorOverlay layer={layer} editor={vector} zoom={zoom} pan={pan} />
        )}
        {view.rulers && <CanvasRulers pan={pan} zoom={zoom} />}
        {selection.length > 1 && (
          <div className="multi-selection-count">
            {selection.length} calques sélectionnés · Shift+clic
          </div>
        )}
        <div className="canvas-scrollbar" />
        {vector.editingId && (
          <VectorToolbar
            editor={vector}
            canClose={!!layer?.vector && !layer.vector.closed && layer.vector.nodes.length >= 3}
          />
        )}
        <Toolbar
          tool={tool}
          setTool={setTool}
          menu={menu}
          setMenu={setMenu}
          mode={mode}
          setMode={changeMode}
          onImage={() => imageInput.current?.click()}
        />
      </main>
      <div className="side-panel side-panel-right" id="panel-right" inert={!panels || collapsedRight}>
        <Properties
          vector={vector}
          focusSelection={zoomSelection}
          createLayout={
            layoutCandidates(page.layers, selection).length > 1
              ? () => {
                  const id = crypto.randomUUID();
                  commit((d) => makeAutoLayoutDoc(d, pageId, selection, id));
                  setSelected(id);
                }
              : undefined
          }
          layer={layer}
          update={update}
          onColor={setColorTarget}
          mode={mode}
          setMode={changeMode}
          menu={menu}
          setMenu={setMenu}
          profileName={profileName}
          profile={() => setMenu(menu === "profile" ? null : "profile")}
          preview={() => setPreview(true)}
          notify={notify}
          onHelp={() => setModal("help")}
          onExport={(f) => void exportDoc(f)}
          zoom={zoom}
          setZoom={(z) => {
            setZoom(z);
            if (z >= 0.35 && layer?.id === "main") setPan({ x: 18 - layer.x * z, y: -layer.y * z });
          }}
          share={() => setModal("share")}
          present={() => setPresent(true)}
          align={(s) => command("align:" + s)}
        />
      </div>
      {colorTarget && (
        <LayerColorPicker
          target={colorTarget}
          layer={layer}
          update={update}
          library={getLibrary(doc)}
          bind={bindVariable}
          close={() => setColorTarget(null)}
          manage={() => {
            setColorTarget(null);
            setModal("variables");
          }}
        />
      )}
      <TopMenus
        menu={menu}
        setMenu={setMenu}
        profileName={profileName}
        spotlight={spotlight}
        setSpotlight={setSpotlight}
        setModal={setModal}
        notify={notify}
        layer={layer}
        project={project}
        switchProject={switchProject}
        save={save}
        context={context}
        setContext={setContext}
        action={action}
      />
      <MainMenu menu={menu} setMenu={setMenu} command={command} checks={view} />
      {(["actions", "replace", "memory", "preferences"] as (string | null)[]).includes(modal) && (
        <CommandDialog
          kind={modal!}
          layers={page.layers}
          onClose={() => setModal(null)}
          onSelect={(id) => {
            const l = page.layers.find((v) => v.id === id);
            if (l) focusLayer(l);
            setModal(null);
          }}
          onReplace={(find, replacement) => {
            commit((d) => ({
              ...d,
              pages: d.pages.map((p) =>
                p.id === pageId
                  ? {
                      ...p,
                      layers: p.layers.map((l) =>
                        l.locked
                          ? l
                          : {
                              ...l,
                              name: l.name.split(find).join(replacement),
                              ...(l.text ? { text: l.text.split(find).join(replacement) } : {}),
                            },
                      ),
                    }
                  : p,
              ),
            }));
            notify("Remplacement effectué");
          }}
          command={command}
          checks={view}
        />
      )}
      <input
        aria-label="Importer un fichier"
        type="file"
        accept="image/*"
        ref={imageInput}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const f = new FileReader();
          f.onload = () => {
            const img = new window.Image();
            img.onload = () => {
              const r = canvas.current!.getBoundingClientRect();
              addLayer(
                "image",
                (r.width / 2 - pan.x) / zoom,
                (r.height / 2 - pan.y) / zoom,
                img.width,
                img.height,
                String(f.result),
              );
              setTool("move");
              notify("Image importée");
            };
            img.src = String(f.result);
          };
          f.readAsDataURL(file);
          e.target.value = "";
        }}
      />
      <input
        aria-label="Importer un fichier"
        type="file"
        accept="application/json,.json"
        ref={jsonInput}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file)
            void file.text().then((s) => {
              try {
                const d = JSON.parse(s);
                if (
                  !d.pages?.length ||
                  !d.pages.every((p: { layers: unknown[] }) => Array.isArray(p.layers))
                )
                  throw Error();
                commit(() => d);
                setPageId(d.pages[0].id);
                setSelected("");
                notify("Projet importé");
              } catch {
                notify("Fichier de projet invalide");
              }
            });
          e.target.value = "";
        }}
      />
      {toast && (
        <div className="toast">
          <Icon name="Check" size={14} />
          {toast}
        </div>
      )}
      {modal === "variables" && (
        <VariablesWindow
          library={getLibrary(doc)}
          onChange={(library) => commit((d) => withLibrary(d, library))}
          onClose={() => setModal(null)}
          onApply={bindVariable}
          notify={notify}
        />
      )}
      {modal === "share" && (
        <ShareDialog
          doc={doc}
          selection={layer?.id === "main" ? "Body" : layer?.name || "Page"}
          project={project}
          name={profileName}
          onClose={() => setModal(null)}
          onExport={(f) => void exportDoc(f)}
          notify={notify}
        />
      )}
      {modal &&
        !["share", "variables", "actions", "replace", "memory", "preferences"].includes(modal) && (
          <div className="modal-backdrop" onPointerDown={() => setModal(null)}>
            <div className="modal" onPointerDown={(e) => e.stopPropagation()}>
              <div className="modal-title">
                <strong>
                  {(
                    {
                      files: "Vos brouillons",
                      share: "Partager le fichier",
                      help: "Aide et raccourcis",
                      rename: "Renommer le fichier",
                      renamePage: "Renommer la page",
                      editText: "Modifier le texte",
                      export: "Exporter",
                      variables: "Bibliothèques de couleurs",
                      agents: "Agents",
                      resources: "Ressources",
                    } as Record<string, string>
                  )[modal] || modal}
                </strong>
                <button title="Fermer" onClick={() => setModal(null)}>
                  <Icon name="X" />
                </button>
              </div>
              {modal === "profile" ? (
                <>
                  <label className="profile-label">
                    Nom affiché
                    <input
                      className="modal-input"
                      aria-label="Nom du profil"
                      value={profileName}
                      onChange={(e) => {
                        setProfileName(e.target.value);
                        localStorage.setItem("figma-profile-name", e.target.value);
                      }}
                    />
                  </label>
                  <p>Profil local, sans connexion au compte Figma.</p>
                  <button className="wide-button primary" onClick={() => setModal(null)}>
                    Terminé
                  </button>
                </>
              ) : modal === "versions" ? (
                <>
                  <button className="wide-button primary" onClick={addVersion}>
                    Enregistrer une version
                  </button>
                  {versions.length ? (
                    versions.map((v, i) => (
                      <div className="version-row" key={v.date}>
                        <div>
                          <strong>{v.name}</strong>
                          <span>{new Date(v.date).toLocaleString("fr-FR")}</span>
                        </div>
                        <button
                          onClick={() => {
                            commit(() => structuredClone(v.doc));
                            setPageId(v.doc.pages[0]!.id);
                            setSelected(v.doc.pages[0]?.layers[0]?.id || "");
                            setModal(null);
                            notify("Version restaurée");
                          }}
                        >
                          Restaurer {i + 1}
                        </button>
                      </div>
                    ))
                  ) : (
                    <p>Aucune version enregistrée.</p>
                  )}
                </>
              ) : modal === "files" ? (
                <div className="file-cards">
                  {["gestcom", "shop"].map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        switchProject(p);
                        setModal(null);
                      }}
                    >
                      <div>
                        <img
                          alt={p === "shop" ? "AYE-AYE-SHOP" : "GestCom"}
                          src={"/reference/" + (p === "shop" ? "shop-1" : "gestcom") + ".png"}
                        />
                      </div>
                      <strong>{p === "shop" ? "AYE-AYE-SHOP" : "Gestcom Moderne"}</strong>
                      <span>Brouillons · Enregistré sur cet appareil</span>
                    </button>
                  ))}
                </div>
              ) : modal === "rename" || modal === "renamePage" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setModal(null);
                  }}
                >
                  <input
                    className="modal-input"
                    aria-label="Nom"
                    value={modal === "rename" ? doc.name : page.name}
                    onChange={(e) => {
                      if (modal === "rename") commit((d) => ({ ...d, name: e.target.value }));
                      else
                        commit((d) => ({
                          ...d,
                          pages: d.pages.map((p) =>
                            p.id === pageId ? { ...p, name: e.target.value } : p,
                          ),
                        }));
                    }}
                  />
                  <button className="wide-button primary">Enregistrer</button>
                </form>
              ) : modal === "editText" ? (
                <>
                  <textarea
                    spellCheck={view.spellcheck}
                    aria-label="Texte du calque"
                    value={layer?.text || ""}
                    onChange={(e) => update({ text: e.target.value })}
                  />
                  <button className="wide-button primary" onClick={() => setModal(null)}>
                    Terminé
                  </button>
                </>
              ) : modal === "export" ? (
                <>
                  <p>Exporter {layer?.name || "la page entière"}</p>
                  <select
                    aria-label="Format de fichier"
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value)}
                  >
                    {["PNG", "SVG", "PDF", "JSON"].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                  <button
                    className="wide-button primary"
                    onClick={() => void exportDoc(exportFormat)}
                  >
                    Exporter
                  </button>
                </>
              ) : modal === "agents" ? (
                <>
                  <p>
                    Les outils de dessin fonctionnent sans IA. Aucun service d’agent externe n’est
                    connecté.
                  </p>
                  <button
                    className="wide-button"
                    onClick={() => {
                      setTool("rectangle");
                      setModal(null);
                    }}
                  >
                    Créer une forme
                  </button>
                </>
              ) : modal === "resources" ? (
                <>
                  <p>Composants de base réutilisables</p>
                  {(["rectangle", "ellipse", "star", "text"] as Tool[]).map((t) => (
                    <button
                      className="wide-button"
                      key={t}
                      onClick={() => {
                        addLayer(t, 200, 200);
                        setModal(null);
                      }}
                    >
                      <Icon name={t} />
                      {toolNames[t]}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <p>Déplacez et modifiez vos calques dans le canevas.</p>
                  <div className="shortcut-list">
                    {[
                      ["Déplacer", "V"],
                      ["Outil main", "H / Espace"],
                      ["Échelle", "K"],
                      ["Frame", "F"],
                      ["Rectangle", "R"],
                      ["Ellipse", "O"],
                      ["Texte", "T"],
                      ["Zoom", "Ctrl + molette"],
                      ["Déplacer le canevas", "Molette / Espace + glisser"],
                      ["Annuler / Rétablir", "Ctrl+Z / Ctrl+Shift+Z"],
                      ["Dupliquer", "Ctrl+D"],
                      ["Enregistrer", "Ctrl+S"],
                      ["Tout afficher", "Shift+1"],
                    ].map(([s, k]) => (
                      <div key={s}>
                        <span>{s}</span>
                        <kbd>{k}</kbd>
                      </div>
                    ))}
                  </div>
                  <button
                    className="wide-button"
                    onClick={async () => {
                      try {
                        const r = await client.documents.get({ id: project });
                        if (r) {
                          commit(() => JSON.parse(r.data));
                          notify("Copie serveur restaurée");
                          setModal(null);
                        } else notify("Aucune copie serveur enregistrée");
                      } catch {
                        notify("Restauration indisponible");
                      }
                    }}
                  >
                    Restaurer la dernière copie serveur
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      {present && (
        <Preview
          layers={page.layers.filter((l) => l.visible)}
          selected={selected}
          name={doc.name}
          inline={false}
          onClose={() => setPresent(false)}
        />
      )}
      {preview && (
        <Preview
          layers={page.layers.filter((l) => l.visible)}
          selected={selected}
          name={doc.name}
          inline
          onClose={() => setPreview(false)}
        />
      )}
      {devDialog && (
        <DevDialog
          onClose={() => {
            setDevDialog(false);
            setMode("design");
          }}
          onEnable={() => {
            localStorage.setItem("figma-dev-enabled", "true");
            setDevDialog(false);
            setMode("code");
            notify("Inspection locale activée — aucun achat");
          }}
          notify={notify}
        />
      )}
    </div>
  );
}
