import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import type { ColorLibrary, ColorCollection, ColorVariable } from "./color-library";

function VariableName({
  variable,
  onChange,
}: {
  variable: ColorVariable;
  onChange: (p: Partial<ColorVariable>) => void;
}) {
  const [name, setName] = useState(variable.name);
  useEffect(() => setName(variable.name), [variable.name]);
  const commit = () => {
    const value = name.trim();
    if (value && value !== variable.name) onChange({ name: value });
    else setName(variable.name);
  };
  return (
    <input
      aria-label={"Nom de " + variable.name}
      value={name}
      onChange={(e) => setName(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setName(variable.name);
          e.currentTarget.blur();
        }
      }}
    />
  );
}
function VariableValue({
  variable,
  onChange,
  onEdit,
}: {
  variable: ColorVariable;
  onChange: (p: Partial<ColorVariable>) => void;
  onEdit: (r: DOMRect) => void;
}) {
  const [hex, setHex] = useState(variable.value.slice(1));
  useEffect(() => setHex(variable.value.slice(1)), [variable.value]);
  const commit = () => {
    if (/^[a-f\d]{6}$/i.test(hex)) {
      const value = "#" + hex.toUpperCase();
      if (value !== variable.value) onChange({ value });
    } else setHex(variable.value.slice(1));
  };
  return (
    <>
      <button
        className="variable-color-chip"
        aria-label={"Modifier la couleur " + variable.name}
        title={"Modifier la couleur " + variable.name}
        style={{ background: variable.value }}
        onClick={(e) => onEdit(e.currentTarget.getBoundingClientRect())}
      />
      <input
        aria-label={"Valeur de " + variable.name}
        value={hex.toUpperCase()}
        maxLength={7}
        onChange={(e) => setHex(e.target.value.replace(/^#/, ""))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setHex(variable.value.slice(1));
            e.currentTarget.blur();
          }
        }}
      />
    </>
  );
}
export function VariablesWindow({
  library,
  onChange,
  onClose,
  onApply,
  notify,
}: {
  library: ColorLibrary;
  onChange: (v: ColorLibrary) => void;
  onClose: () => void;
  onApply: (v: ColorVariable, target: "fill" | "stroke") => void;
  notify: (s: string) => void;
}) {
  const [collectionId, setCollectionId] = useState(
    library.collections.find((c) => c.id === "miami")?.id || library.collections[0]?.id || "",
  );
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const [sidebar, setSidebar] = useState(true);
  const [maximized, setMaximized] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [settings, setSettings] = useState(false);
  const [filter, setFilter] = useState(false);
  const [groupForm, setGroupForm] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [editor, setEditor] = useState<{ id: string; x: number; y: number } | null>(null);
  const [context, setContext] = useState<{ id: string; x: number; y: number } | null>(null);
  const windowRef = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const collection =
    library.collections.find((c) => c.id === collectionId) || library.collections[0];
  const variable = collection?.variables.find((v) => v.id === (editor?.id || context?.id));
  const updateCollection = (fn: (c: ColorCollection) => ColorCollection) => {
    if (collection)
      onChange({
        collections: library.collections.map((c) => (c.id === collection.id ? fn(c) : c)),
      });
  };
  const updateVariable = (id: string, patch: Partial<ColorVariable>) =>
    updateCollection((c) => ({
      ...c,
      variables: c.variables.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  const addCollection = () => {
    const id = crypto.randomUUID();
    onChange({
      collections: [
        ...library.collections,
        { id, name: "Collection " + (library.collections.length + 1), groups: [], variables: [] },
      ],
    });
    setCollectionId(id);
    setGroup("");
    setSettings(true);
  };
  const createVariable = () => {
    if (!collection) {
      addCollection();
      return;
    }
    const id = crypto.randomUUID();
    updateCollection((c) => ({
      ...c,
      variables: [
        {
          id,
          name: "Couleur " + (c.variables.length + 1),
          value: "#FFFFFF",
          ...(group ? { group } : {}),
        },
        ...c.variables,
      ],
    }));
    setQuery("");
    setEditor(null);
    windowRef.current?.querySelector(".variables-table-scroll")?.scrollTo(0, 0);
    notify("Variable créée — cliquez sur son nom ou sa valeur pour la modifier");
  };
  const removeVariable = (id: string) => {
    updateCollection((c) => ({ ...c, variables: c.variables.filter((v) => v.id !== id) }));
    setContext(null);
    setEditor(null);
    notify("Variable supprimée ; les calques conservent leur dernière couleur");
  };
  const rows = (collection?.variables || []).filter(
    (v) =>
      (!group || v.group === group) &&
      (v.name + v.value + (v.group || "")).toLowerCase().includes(query.toLowerCase()),
  );
  const groups = [
    ...new Set([
      ...(collection?.groups || []),
      ...(collection?.variables.map((v) => v.group).filter((g): g is string => !!g) || []),
    ]),
  ];
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (editor || context || settings || filter) {
          setEditor(null);
          setContext(null);
          setSettings(false);
          setFilter(false);
        } else onClose();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [editor, context, settings, filter, onClose]);
  return (
    <div className="variables-backdrop">
      <dialog
        open
        ref={windowRef}
        aria-modal="true"
        aria-label="Variables"
        className={
          "variables-window" +
          (maximized ? " variables-maximized" : "") +
          (sidebar ? "" : " variables-no-sidebar")
        }
        style={!maximized && pos ? { left: pos.x, top: pos.y, transform: "none" } : undefined}
      >
        <header
          className="variables-header"
          onPointerDown={(e) => {
            if (maximized || (e.target as HTMLElement).closest("button,input")) return;
            const r = windowRef.current!.getBoundingClientRect();
            drag.current = { x: e.clientX, y: e.clientY, left: r.left, top: r.top };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const r = windowRef.current!.getBoundingClientRect();
            setPos({
              x: Math.max(0, Math.min(window.innerWidth - r.width, d.left + e.clientX - d.x)),
              y: Math.max(32, Math.min(window.innerHeight - r.height, d.top + e.clientY - d.y)),
            });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          <div className="variables-title">
            <strong>Variables</strong>
            <button title="Afficher/masquer les collections" onClick={() => setSidebar(!sidebar)}>
              <Icon name="PanelLeft" size={20} />
            </button>
          </div>
          <div className="variables-header-right">
            <div className="variables-search">
              <Icon name="Search" size={19} />
              <input
                aria-label="Recherche de variables"
                placeholder="Recherche"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                title="Filtrer les variables"
                className={filter ? "chosen" : ""}
                onClick={() => setFilter(!filter)}
              >
                <Icon name="SlidersHorizontal" size={16} />
              </button>
            </div>
            <button
              title={maximized ? "Réduire la fenêtre Variables" : "Agrandir la fenêtre Variables"}
              onClick={() => setMaximized(!maximized)}
            >
              <Icon name="Maximize" size={19} />
            </button>
            <button title="Fermer les variables" onClick={onClose}>
              <Icon name="X" size={22} />
            </button>
          </div>
        </header>
        {sidebar && (
          <aside className="variables-sidebar">
            <div className="variables-collections-heading">
              <strong>Collections</strong>
              <button title="Paramètres de la collection" onClick={() => setSettings(!settings)}>
                <Icon name="Settings2" size={19} />
              </button>
              <button title="Créer une collection" onClick={addCollection}>
                <Icon name="Plus" size={21} />
              </button>
            </div>
            <div className="variables-collection-list">
              {library.collections.map((c) => (
                <button
                  key={c.id}
                  className={collection?.id === c.id ? "collection-active" : ""}
                  onClick={() => {
                    setCollectionId(c.id);
                    setGroup("");
                    setSettings(false);
                    setEditor(null);
                    setContext(null);
                  }}
                >
                  <span>{c.name}</span>
                  <span>{c.variables.length}</span>
                </button>
              ))}
            </div>
            <div className="variables-groups-heading">
              <strong>Groupes</strong>
              <button title="Créer un groupe" onClick={() => setGroupForm(!groupForm)}>
                <Icon name="Plus" size={18} />
              </button>
            </div>
            {groupForm && (
              <form
                className="variable-group-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const name = groupName.trim();
                  if (!name || !collection) return;
                  updateCollection((c) => ({ ...c, groups: [...new Set([...c.groups, name])] }));
                  setGroup(name);
                  setGroupForm(false);
                  setGroupName("");
                }}
              >
                <input
                  aria-label="Nom du groupe"
                  placeholder="Nom du groupe"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                />
                <button title="Enregistrer le groupe">
                  <Icon name="Check" size={15} />
                </button>
              </form>
            )}
            <div className="variables-group-list">
              <button className={!group ? "group-active" : ""} onClick={() => setGroup("")}>
                <span>Tout</span>
                <span>{collection?.variables.length || 0}</span>
              </button>
              {groups.map((g) => (
                <button
                  key={g}
                  className={group === g ? "group-active" : ""}
                  onClick={() => setGroup(g)}
                >
                  <span>{g}</span>
                  <span>{collection?.variables.filter((v) => v.group === g).length}</span>
                </button>
              ))}
            </div>
          </aside>
        )}
        <section className="variables-main">
          <div className="variables-table-head">
            <strong>Nom</strong>
            <strong>Valeur</strong>
            <button title="Ajouter une variable couleur" onClick={createVariable}>
              <Icon name="Plus" size={22} />
            </button>
          </div>
          <div className="variables-table-scroll">
            <table aria-label="Variables de couleur">
              <tbody>
                {rows.map((v) => (
                  <tr
                    className="variable-table-row"
                    key={v.id}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setEditor(null);
                      setContext({
                        id: v.id,
                        x: Math.min(e.clientX, window.innerWidth - 235),
                        y: Math.min(e.clientY, window.innerHeight - 180),
                      });
                    }}
                  >
                    <td className="variable-name-cell">
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 22 22"
                        aria-hidden="true"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <circle cx="11" cy="11" r="8.6" />
                        <circle cx="8" cy="8" r="1" />
                        <circle cx="14" cy="8" r="1" />
                        <circle cx="8" cy="14" r="1" />
                        <circle cx="14" cy="14" r="1" />
                      </svg>
                      <VariableName variable={v} onChange={(p) => updateVariable(v.id, p)} />
                    </td>
                    <td className="variable-value-cell">
                      <VariableValue
                        variable={v}
                        onChange={(p) => updateVariable(v.id, p)}
                        onEdit={(r) => {
                          setContext(null);
                          setEditor({
                            id: v.id,
                            x: Math.max(8, Math.min(r.left, window.innerWidth - 270)),
                            y: Math.max(40, Math.min(r.bottom + 8, window.innerHeight - 285)),
                          });
                        }}
                      />
                    </td>
                    <td className="variable-row-end" aria-label={"Actions pour " + v.name} />
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <div className="variables-empty">
                {query ? "Aucune variable correspondante" : "Aucune variable dans ce groupe"}
              </div>
            )}
          </div>
          <footer className="variables-footer">
            <button onClick={createVariable}>
              <Icon name="Plus" size={23} />
              Créer une variable
            </button>
          </footer>
        </section>
        {settings && collection && (
          <div className="variable-collection-settings">
            <div>
              <strong>Paramètres de la collection</strong>
              <button title="Fermer les paramètres" onClick={() => setSettings(false)}>
                <Icon name="X" size={16} />
              </button>
            </div>
            <label>
              Nom de la collection
              <input
                aria-label="Nom de la collection"
                value={collection.name}
                onChange={(e) => updateCollection((c) => ({ ...c, name: e.target.value }))}
              />
            </label>
            <button
              className="variable-delete-button"
              onClick={() => {
                onChange({
                  collections: library.collections.filter((c) => c.id !== collection.id),
                });
                setCollectionId(library.collections.find((c) => c.id !== collection.id)?.id || "");
                setSettings(false);
                setGroup("");
              }}
            >
              Supprimer la collection
            </button>
          </div>
        )}
        {filter && (
          <div className="variable-filter-popover">
            <strong>Afficher</strong>
            <button
              onClick={() => {
                setFilter(false);
              }}
            >
              <Icon name="Check" size={13} />
              Toutes les couleurs
            </button>
            <p>Recherchez par nom, groupe ou code hexadécimal.</p>
          </div>
        )}
      </dialog>
      {editor && variable && (
        <div className="variable-popover" style={{ left: editor.x, top: editor.y }}>
          <div className="variable-popover-title">
            <strong>{variable.name}</strong>
            <button title="Fermer la couleur de variable" onClick={() => setEditor(null)}>
              <Icon name="X" size={17} />
            </button>
          </div>
          <label className="variable-native-picker">
            <input
              type="color"
              aria-label={"Couleur de " + variable.name}
              value={variable.value}
              onChange={(e) => updateVariable(variable.id, { value: e.target.value.toUpperCase() })}
            />
            <span>{variable.value.toUpperCase()}</span>
          </label>
          <label className="variable-group-label">
            Groupe
            <select
              aria-label={"Groupe de " + variable.name}
              value={variable.group || ""}
              onChange={(e) => updateVariable(variable.id, { group: e.target.value || undefined })}
            >
              <option value="">Sans groupe</option>
              {groups.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <button onClick={() => onApply(variable, "fill")}>
            <Icon name="Palette" size={16} />
            Appliquer au remplissage
          </button>
          <button onClick={() => onApply(variable, "stroke")}>
            <Icon name="pen" size={16} />
            Appliquer au tracé
          </button>
          <small>La couleur reste liée à cette variable.</small>
        </div>
      )}
      {context && variable && (
        <div
          className="variable-context-menu floating-menu"
          style={{ left: context.x, top: context.y }}
        >
          <button
            onClick={() => {
              onApply(variable, "fill");
              setContext(null);
            }}
          >
            Appliquer au remplissage
          </button>
          <button
            onClick={() => {
              onApply(variable, "stroke");
              setContext(null);
            }}
          >
            Appliquer au tracé
          </button>
          <hr />
          <button
            onClick={() => {
              updateCollection((c) => ({
                ...c,
                variables: [
                  ...c.variables,
                  { ...variable, id: crypto.randomUUID(), name: variable.name + " copie" },
                ],
              }));
              setContext(null);
            }}
          >
            Dupliquer la variable
          </button>
          <button onClick={() => removeVariable(variable.id)}>Supprimer la variable</button>
        </div>
      )}
    </div>
  );
}
