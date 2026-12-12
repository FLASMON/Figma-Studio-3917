import { ColorPicker } from "./color-picker";
import { fillLayer, editFill } from "./fill-stack";
import type { ColorLibrary, ColorVariable } from "./color-library";
import type { Layer } from "./model";

export function LayerColorPicker({
  target,
  layer,
  update,
  library,
  bind,
  close,
  manage,
}: {
  target: string;
  layer?: Layer;
  update: (patch: Partial<Layer>) => void;
  library: ColorLibrary;
  bind: (v: ColorVariable, target: "fill" | "stroke") => void;
  close: () => void;
  manage: () => void;
}) {
  const stroke = target === "stroke";
  const entry = layer?.fills?.find((e) => `fill:${e.id}` === target);
  const selected = layer && entry ? fillLayer(layer, entry) : layer;
  const edit = (patch: Partial<Layer>) =>
    layer && entry
      ? update({
          fills: layer.fills?.map((e) => (e.id === entry.id ? editFill(layer, e, patch) : e)),
        })
      : update(patch);
  if (target.startsWith("fill:") && !entry) return null;
  return (
    <ColorPicker
      key={target}
      initialTab={target === "fill-library" ? "Bibliothèque" : "Personnalisé"}
      layer={stroke ? undefined : selected}
      onUpdate={stroke ? undefined : edit}
      color={(stroke ? layer?.stroke : selected?.fill) || "#FFFFFF"}
      onChange={(color) => edit(stroke ? { stroke: color } : { fill: color })}
      onClose={close}
      library={library}
      onManageVariables={manage}
      boundVariable={stroke ? layer?.strokeVariable : selected?.fillVariable}
      onVariable={(v) =>
        entry
          ? edit({ fill: v.value, fillVariable: v.id, paint: { kind: "solid" } })
          : bind(v, stroke ? "stroke" : "fill")
      }
      onDetach={() => edit(stroke ? { strokeVariable: undefined } : { fillVariable: undefined })}
    />
  );
}
