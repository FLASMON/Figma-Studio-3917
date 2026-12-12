import { useState } from "react";
import { Icon } from "./icons";
import type { Layer } from "./model";
import { menuEntries } from "./main-menu";
export function CommandDialog({
  kind,
  layers,
  onClose,
  onSelect,
  onReplace,
  command,
  checks,
}: {
  kind: string;
  layers: Layer[];
  onClose: () => void;
  onSelect: (s: string) => void;
  onReplace: (a: string, b: string) => void;
  command: (s: string) => void;
  checks: Record<string, boolean>;
}) {
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const title =
    kind === "replace"
      ? "Rechercher et remplacer"
      : kind === "memory"
        ? "Utilisation de la mémoire"
        : kind === "preferences"
          ? "Préférences d’affichage"
          : "Actions";
  const results = layers.filter((l) =>
    (l.name + " " + (l.text || "")).toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  );
  const actions = Object.values(menuEntries)
    .flat()
    .filter(
      (e) => e.id && !e.check && e.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
    );
  return (
    <div className="modal-backdrop" onPointerDown={onClose}>
      <div className="modal command-dialog" onPointerDown={(e) => e.stopPropagation()}>
        <div className="modal-title">
          <strong>{title}</strong>
          <button title="Fermer" onClick={onClose}>
            <Icon name="X" />
          </button>
        </div>
        {kind === "memory" ? (
          <>
            <p>
              {layers.length} calques sur cette page · {layers.filter((l) => l.src).length} images
              de référence.
            </p>
            <p>
              Données de la page : {(new Blob([JSON.stringify(layers)]).size / 1024).toFixed(1)} Ko,
              hors images externes.
            </p>
            <p>
              La mémoire réelle du navigateur et celle des services Figma ne sont pas mesurées ici.
            </p>
          </>
        ) : kind === "preferences" ? (
          <>
            {[
              ["pixels", "Grille de pixels"],
              ["guides", "Guides de mise en page"],
              ["rulers", "Règles"],
              ["labels", "Étiquettes supplémentaires"],
              ["spellcheck", "Correcteur du navigateur"],
            ].map(([id, label]) => (
              <label className="preference-check" key={id}>
                <input
                  type="checkbox"
                  aria-label={label}
                  checked={!!checks[id!]}
                  onChange={() => command("view:" + id)}
                />
                {label}
              </label>
            ))}
            <p>Ces réglages sont enregistrés sur ce navigateur.</p>
          </>
        ) : (
          <>
            <input
              className="modal-input"
              aria-label="Rechercher du texte ou une action"
              placeholder={
                kind === "replace" ? "Texte à rechercher…" : "Rechercher une action ou un calque…"
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {kind === "replace" && (
              <>
                <input
                  className="modal-input replacement-input"
                  aria-label="Texte de remplacement"
                  placeholder="Remplacer par…"
                  value={replacement}
                  onChange={(e) => setReplacement(e.target.value)}
                />
                <p>
                  Remplace les occurrences dans les noms et textes des calques déverrouillés de
                  cette page. Les textes à l’intérieur des images ne sont pas éditables.
                </p>
                <button
                  className="wide-button primary"
                  disabled={!query}
                  onClick={() => onReplace(query, replacement)}
                >
                  Remplacer tout
                </button>
              </>
            )}
            <div className="command-results">
              {kind === "actions" && (
                <>
                  <h4>Commandes</h4>
                  {actions.slice(0, 18).map((e, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        onClose();
                        command(e.id!);
                      }}
                    >
                      {e.label}
                      <kbd>{e.key}</kbd>
                    </button>
                  ))}
                </>
              )}
              <h4>Calques · {results.length}</h4>
              {results.map((l) => (
                <button key={l.id} onClick={() => onSelect(l.id)}>
                  <Icon name={l.type} size={13} />
                  <span>{l.name}</span>
                </button>
              ))}
              {!results.length && <p>Aucun calque correspondant.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
