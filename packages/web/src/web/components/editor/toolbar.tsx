import { Icon } from "./icons";
import { toolNames, type Tool } from "./model";
export const groups: Tool[][] = [
  ["move", "hand", "scale"],
  ["frame", "section", "slice"],
  ["rectangle", "line", "arrow", "ellipse", "polygon", "star", "image"],
  ["pen", "pencil"],
  ["text", "textPath"],
  ["comment"],
];
export const shortcuts: Partial<Record<Tool, string>> = {
  move: "V",
  hand: "H",
  scale: "K",
  frame: "F",
  section: "Shift+S",
  slice: "S",
  rectangle: "R",
  line: "L",
  arrow: "Shift+L",
  ellipse: "O",
  text: "T",
  image: "Ctrl+Shift+K",
  pen: "P",
  pencil: "Shift+P",
};
export function Toolbar({
  tool,
  setTool,
  menu,
  setMenu,
  mode,
  setMode,
  onImage,
}: {
  tool: Tool;
  setTool: (t: Tool) => void;
  menu: string | null;
  setMenu: (m: string | null) => void;
  mode: string;
  setMode: (s: string) => void;
  onImage: () => void;
}) {
  return (
    <div className="toolbar" onPointerDown={(e) => e.stopPropagation()}>
      {groups.map((g, i) => {
        const active = g.includes(tool);
        const t = active ? tool : g[0]!;
        return (
          <div className="tool-group" key={i}>
            <button
              title={`${toolNames[t]} ${shortcuts[t] || ""}`}
              className={"tool-button " + (active ? "active" : "")}
              onClick={() => {
                setTool(t);
                setMenu(null);
              }}
            >
              <Icon name={t} size={25} />
            </button>
            {g.length > 1 || i === 3 || i === 4 ? (
              <button
                className={"tool-chevron " + (menu === "tool" + i ? "opened" : "")}
                title={"Options " + toolNames[g[0]!]}
                onClick={() => setMenu(menu === "tool" + i ? null : "tool" + i)}
              >
                <Icon name="ChevronDown" size={12} />
              </button>
            ) : null}
            {menu === "tool" + i && (
              <div className="tool-menu">
                {g.map((item) => (
                  <button
                    key={item}
                    className={tool === item ? "selected-menu" : ""}
                    onClick={() => {
                      if (item === "image") onImage();
                      else setTool(item);
                      setMenu(null);
                    }}
                  >
                    <span className="menu-check">{tool === item && <Icon name="Check" />}</span>
                    <Icon name={item} size={20} />
                    <span>{toolNames[item]}</span>
                    <kbd>{shortcuts[item]}</kbd>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <button
        title="Ressources"
        className={"tool-button " + (menu === "resources" ? "active" : "")}
        onClick={() => setMenu(menu === "resources" ? null : "resources")}
      >
        <Icon name="Shapes" size={25} />
      </button>
      <div className="toolbar-modes">
        {(["draw", "design", "prototype", "code"] as const).map((m, i) => (
          <button
            key={m}
            title={["Dessiner", "Design", "Prototype", "Inspecter le code"][i]}
            className={mode === m ? "mode-active" : ""}
            onClick={() => setMode(m)}
          >
            <Icon name={(["Pencil", "Ruler", "Diamond", "CodeXml"] as const)[i]} size={23} />
          </button>
        ))}
      </div>
      {menu === "resources" && (
        <div className="resource-menu">
          <strong>Ressources</strong>
          <p>Ajouter un composant au canevas</p>
          {(["rectangle", "ellipse", "star", "text"] as Tool[]).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTool(t);
                setMenu(null);
              }}
            >
              <Icon name={t} />
              {toolNames[t]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
