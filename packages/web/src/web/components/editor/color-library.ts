import type { Doc, Layer } from "./model";

export interface ColorVariable {
  id: string;
  name: string;
  value: string;
  group?: string;
}
export interface ColorCollection {
  id: string;
  name: string;
  groups: string[];
  variables: ColorVariable[];
}
export interface ColorLibrary {
  collections: ColorCollection[];
}
const color = (id: string, name: string, value: string): ColorVariable => ({
  id,
  name,
  value: "#" + value,
});
export const defaultLibrary: ColorLibrary = {
  collections: [
    {
      id: "collection-1",
      name: "Collection 1",
      groups: [],
      variables: [
        color("base-green", "Green", "68A617"),
        color("base-yellow", "Yellow", "FFCC00"),
        color("base-lime", "Lime", "67AC25"),
        color("base-success", "Success", "098B25"),
        color("base-accent", "Accent", "D4E131"),
        color("base-white", "White", "FFFFFF"),
        color("base-black", "Black", "000000"),
        color("base-gray", "Gray", "333333"),
        color("base-light", "Gray-light", "E4E4E4"),
        color("base-purple", "Purple", "9747FF"),
        color("base-orange", "Orange", "F5A800"),
        color("base-bright", "Yellow-bright", "FFE500"),
        color("base-cyan", "Cyan", "19C4D0"),
        color("base-red", "Red", "FF0000"),
        color("base-red-dark", "Red-dark", "B90000"),
      ],
    },
    {
      id: "miami",
      name: "Miami",
      groups: [],
      variables: [
        color("miami-primary", "Primary", "F7AA04"),
        color("miami-primary-dark", "Primary-dark", "C98707"),
        color("miami-primary-light", "Primary-light", "FEC75D"),
        color("miami-secondary", "Secondary", "00757E"),
        color("miami-secondary-dark", "Secondary-dark", "0B565C"),
        color("miami-secondary-light", "Secondary-light", "06929D"),
        color("miami-background", "Background", "FFFFFF"),
        color("miami-surface", "Surface", "F5F5F5"),
        color("miami-text", "Text", "202020"),
        color("miami-text-muted", "Text-muted", "757575"),
        color("miami-border", "Border", "E0E0E0"),
      ],
    },
  ],
};
export const getLibrary = (d: Doc) => d.colorLibrary || defaultLibrary;
export const allVariables = (library: ColorLibrary) =>
  library.collections.flatMap((c) => c.variables);
export function withLibrary(d: Doc, colorLibrary: ColorLibrary): Doc {
  const values = new Map(allVariables(colorLibrary).map((v) => [v.id, v.value]));
  return {
    ...d,
    colorLibrary,
    pages: d.pages.map((p) => ({
      ...p,
      layers: p.layers.map((l) => ({
        ...l,
        ...(l.fillVariable
          ? values.has(l.fillVariable)
            ? { fill: values.get(l.fillVariable)!, paint: { kind: "solid" as const } }
            : { fillVariable: undefined }
          : {}),
        fills: l.fills?.map((entry) =>
          entry.fillVariable
            ? values.has(entry.fillVariable)
              ? { ...entry, fill: values.get(entry.fillVariable)!, paint: { kind: "solid" } }
              : { ...entry, fillVariable: undefined }
            : entry,
        ),
        ...(l.strokeVariable
          ? values.has(l.strokeVariable)
            ? { stroke: values.get(l.strokeVariable)! }
            : { strokeVariable: undefined }
          : {}),
      })),
    })),
  };
}

export function patchLayer(l: Layer, patch: Partial<Layer>): Layer {
  return {
    ...l,
    ...("fill" in patch && !("paint" in patch)
      ? { paint: { kind: "solid" as const }, fillVisible: true }
      : {}),
    ...("fill" in patch && !("fillVariable" in patch) ? { fillVariable: undefined } : {}),
    ...("paint" in patch && patch.paint?.kind !== "solid" ? { fillVariable: undefined } : {}),
    ...("stroke" in patch && !("strokeVariable" in patch) ? { strokeVariable: undefined } : {}),
    ...patch,
  };
}
