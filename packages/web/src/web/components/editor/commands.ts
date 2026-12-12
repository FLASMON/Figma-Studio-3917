import type { Layer } from "./model";
export const viewDefaults: Record<string, boolean> = {
  pixels: true,
  guides: true,
  rulers: false,
  slices: true,
  comments: true,
  annotations: true,
  outlines: false,
  hidden: true,
  bounds: false,
  pixelPreview: false,
  masks: false,
  frames: false,
  labels: true,
  spellcheck: true,
};
export function styleProperties(l: Layer): Partial<Layer> {
  const {
    fill,
    stroke,
    strokeWidth,
    strokePosition,
    strokeCap,
    strokeVisible,
    opacity,
    radius,
    effects,
    fontSize,
    fontFamily,
    fontWeight,
    italic,
    underline,
    strike,
    textAlign,
    verticalAlign,
    direction,
  } = l;
  return structuredClone({
    fill,
    stroke,
    strokeWidth,
    strokePosition,
    strokeCap,
    strokeVisible,
    opacity,
    radius,
    effects,
    fontSize,
    fontFamily,
    fontWeight,
    italic,
    underline,
    strike,
    textAlign,
    verticalAlign,
    direction,
  });
}
export function matches(l: Layer, base: Layer, kind: string) {
  if (kind === "fill") return l.fill === base.fill;
  if (kind === "stroke")
    return l.stroke === base.stroke && (l.strokeWidth || 1) === (base.strokeWidth || 1);
  if (kind === "effects")
    return (
      JSON.stringify(
        l.effects?.map(({ type, amount, color, visible }) => ({ type, amount, color, visible })) ||
          [],
      ) ===
      JSON.stringify(
        base.effects?.map(({ type, amount, color, visible }) => ({
          type,
          amount,
          color,
          visible,
        })) || [],
      )
    );
  if (kind === "font")
    return (
      ["text", "textPath"].includes(l.type) &&
      (l.fontFamily || "Arial") === (base.fontFamily || "Arial")
    );
  if (kind === "text")
    return (
      ["text", "textPath"].includes(l.type) &&
      (l.fontSize || 48) === (base.fontSize || 48) &&
      (l.fontWeight || 400) === (base.fontWeight || 400) &&
      l.italic === base.italic
    );
  return (
    l.type === base.type &&
    JSON.stringify(styleProperties(l)) === JSON.stringify(styleProperties(base))
  );
}
export function textPatch(l: Layer, id: string): Partial<Layer> {
  const [group, value] = id.split(":");
  if (group === "text-align") return { textAlign: value as Layer["textAlign"] };
  if (group === "text-valign") return { verticalAlign: value as Layer["verticalAlign"] };
  if (group === "text-dir") return { direction: value === "rtl" ? "rtl" : "ltr" };
  if (group === "text-case")
    return {
      text:
        value === "upper"
          ? l.text?.toLocaleUpperCase("fr")
          : value === "lower"
            ? l.text?.toLocaleLowerCase("fr")
            : l.text
                ?.toLocaleLowerCase("fr")
                .replace(/(^|\s)(\S)/g, (_, a: string, b: string) => a + b.toLocaleUpperCase("fr")),
    };
  if (group === "text-fit") {
    const font = l.fontSize || l.h;
    const lines = (l.text || "").split("\n");
    if (value === "width")
      return {
        w: Math.max(20, Math.max(...lines.map((s) => s.length)) * font * 0.6),
        h: lines.length * font * 1.15,
      };
    if (value === "height")
      return {
        h:
          Math.max(
            1,
            lines.reduce((n, s) => n + Math.max(1, Math.ceil((s.length * font * 0.6) / l.w)), 0),
          ) *
          font *
          1.15,
      };
    return {};
  }
  if (value === "bold") return { fontWeight: l.fontWeight === 700 ? 400 : 700 };
  if (value === "italic") return { italic: !l.italic };
  if (value === "underline") return { underline: !l.underline };
  if (value === "strike") return { strike: !l.strike };
  if (value === "bullets" || value === "numbered") {
    const lines = (l.text || "").split("\n"),
      remove = lines.every((s) => (value === "bullets" ? s.startsWith("• ") : /^\d+\. /.test(s)));
    return {
      text: lines
        .map((s, i) => {
          const clean = s.replace(/^(• |\d+\. )/, "");
          return remove ? clean : (value === "bullets" ? "• " : `${i + 1}. `) + clean;
        })
        .join("\n"),
    };
  }
  return {};
}
export function organize(layers: Layer[], id: string, base?: Layer): Map<string, Partial<Layer>> {
  const out = new Map<string, Partial<Layer>>();
  if (!layers.length) return out;
  if (id === "round") {
    layers.forEach((l) =>
      out.set(l.id, {
        x: Math.round(l.x),
        y: Math.round(l.y),
        w: Math.round(l.w),
        h: Math.round(l.h),
      }),
    );
    return out;
  }
  const [group, dir] = id.split(":");
  const box =
    layers.length === 1 && base && base.id !== layers[0]?.id
      ? { x: base.x, y: base.y, right: base.x + base.w, bottom: base.y + base.h }
      : {
          x: Math.min(...layers.map((l) => l.x)),
          y: Math.min(...layers.map((l) => l.y)),
          right: Math.max(...layers.map((l) => l.x + l.w)),
          bottom: Math.max(...layers.map((l) => l.y + l.h)),
        };
  if (group === "align")
    layers.forEach((l) =>
      out.set(
        l.id,
        dir === "left"
          ? { x: box.x }
          : dir === "right"
            ? { x: box.right - l.w }
            : dir === "center"
              ? { x: (box.x + box.right - l.w) / 2 }
              : dir === "top"
                ? { y: box.y }
                : dir === "bottom"
                  ? { y: box.bottom - l.h }
                  : { y: (box.y + box.bottom - l.h) / 2 },
      ),
    );
  else if (layers.length > 1) {
    const horizontal = dir === "x" || dir === "cx" || id === "tidy",
      axis = horizontal ? "x" : "y",
      size = horizontal ? "w" : "h";
    const sorted = [...layers].sort((a, b) => a[axis] - b[axis]);
    let cursor = sorted[0]![axis];
    const last = sorted.at(-1)!;
    const gap =
      group === "stack" || id === "tidy"
        ? 24
        : (last[axis] + last[size] - cursor - sorted.reduce((n, l) => n + l[size], 0)) /
          (sorted.length - 1);
    const firstCenter = sorted[0]![axis] + sorted[0]![size] / 2,
      centerStep = (last[axis] + last[size] / 2 - firstCenter) / (sorted.length - 1);
    sorted.forEach((l, i) => {
      out.set(l.id, {
        [axis]: dir === "cx" || dir === "cy" ? firstCenter + i * centerStep - l[size] / 2 : cursor,
        ...(group === "stack" || id === "tidy"
          ? { [horizontal ? "y" : "x"]: sorted[0]![horizontal ? "y" : "x"] }
          : {}),
      });
      cursor += l[size] + gap;
    });
  }
  return out;
}
