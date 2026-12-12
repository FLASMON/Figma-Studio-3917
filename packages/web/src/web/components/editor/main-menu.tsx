import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icons";

type Entry = {
  label: string;
  id?: string;
  key?: string;
  children?: Entry[];
  disabled?: boolean;
  check?: string;
};
const item = (label: string, id = label, key = ""): Entry => ({ label, id, key });
const sep: Entry = { label: "—" };
const unavailable = (label: string): Entry => ({ label, disabled: true });
const branch = (label: string, children: Entry[]): Entry => ({ label, children });
const toggle = (label: string, id: string, key = ""): Entry => ({
  label,
  id: "view:" + id,
  check: id,
  key,
});
export const menuEntries: Record<string, Entry[]> = {
  Fichier: [
    item("Nouveau fichier Design", "Nouveau Design"),
    branch("Nouveau", [
      unavailable("FigJam"),
      unavailable("Slides"),
      unavailable("Make"),
      unavailable("Buzz"),
      unavailable("Site"),
      sep,
      unavailable("Importer depuis Sketch"),
    ]),
    sep,
    item("Placer une image…", "Image/vidéo…", "Ctrl+Shift+K"),
    sep,
    item("Dupliquer"),
    item("Enregistrer une copie locale", "Copie locale"),
    item("Enregistrer dans l’historique des versions…", "Version", "Ctrl+Alt+S"),
    item("Afficher l’historique des versions", "Versions"),
    sep,
    item("Exporter…", "Exporter", "Ctrl+Shift+E"),
    item("Exporter les frames au format PDF…", "PDF frames"),
    sep,
    item("Créer une branche…", "Branche"),
  ],
  Modifier: [
    item("Annuler", "Annuler", "Ctrl+Z"),
    item("Répéter", "Rétablir", "Ctrl+Y"),
    sep,
    branch("Copier en tant que", [
      item("Copier en tant que texte", "copy:text"),
      item("CSS", "copy:css"),
      item("CSS (tous les calques)", "copy:css-all"),
      item("Copier en tant que SVG", "copy:svg"),
      unavailable("Copier en tant que SVG animé"),
      item("Copier en tant que PNG", "copy:png", "Ctrl+Shift+C"),
    ]),
    item("Coller sur la sélection", "paste", "Ctrl+Shift+V"),
    item("Coller pour remplacer", "paste-replace", "Ctrl+Shift+R"),
    item("Dupliquer", "Dupliquer", "Ctrl+D"),
    item("Supprimer", "Supprimer", "⌫"),
    sep,
    item("Rechercher", "search", "Ctrl+F"),
    item("Rechercher suivant", "search-next", "Ctrl+Shift+F"),
    item("Rechercher précédent", "search-prev", "Ctrl+Shift+D"),
    item("Rechercher et remplacer…", "replace"),
    sep,
    item("Définir les propriétés par défaut", "defaults"),
    item("Copier les propriétés", "copy-properties", "Ctrl+Alt+C"),
    item("Coller les propriétés", "paste-properties", "Ctrl+Alt+V"),
    sep,
    item("Choisir une couleur", "eyedropper", "I"),
    sep,
    item("Sélectionner tout", "select-all", "Ctrl+A"),
    item("Sélectionner les calques correspondants", "same:properties", "Ctrl+Alt+A"),
    item("Aucune sélection", "select-none", "↶"),
    item("Inverser la sélection", "select-invert", "Ctrl+Shift+A"),
    branch("Sélectionner tout avec", [
      item("Sélectionnez tous les éléments avec les mêmes propriétés", "same:properties"),
      item("Sélectionner tout avec le même remplissage", "same:fill"),
      item("Sélectionner tout avec le même tracé", "same:stroke"),
      item("Sélectionnez tout avec le même effet", "same:effects"),
      item("Sélectionnez tout avec les mêmes propriétés de texte", "same:text"),
      item("Sélectionnez tout avec la même police", "same:font"),
      unavailable("Sélectionner tout avec la même instance"),
      unavailable("Sélectionnez tout avec la même variante"),
    ]),
  ],
  Voir: [
    toggle("Grille de pixels", "pixels", "Ctrl+'"),
    toggle("Guides de mise en page", "guides", "Shift+G"),
    toggle("Règles", "rulers", "Shift+R"),
    toggle("Afficher les tranches", "slices"),
    toggle("Commentaires", "comments", "Shift+C"),
    toggle("Annotations", "annotations", "Shift+Y"),
    branch("Contours", [
      toggle("Afficher les contours", "outlines", "Ctrl+Shift+O"),
      toggle("Inclure les calques cachés", "hidden"),
      toggle("Inclure les limites de l’objet", "bounds"),
    ]),
    toggle("Aperçu des pixels", "pixelPreview", "Ctrl+Shift+P"),
    toggle("Contours du masque", "masks"),
    toggle("Contours des frames", "frames"),
    item("Utilisation de la mémoire", "memory"),
    sep,
    toggle("Étiquettes supplémentaires", "labels"),
    item("Réduire la barre de navigation gauche", "collapse-left"),
    item("Minimiser l’UI", "minimal", "Ctrl+Shift+@"),
    item("Afficher/Masquer l’UI", "panels", "@"),
    unavailable("Curseurs multijoueurs"),
    item("Basculer vers Figma Draw", "draw"),
    item("Passer à Dev Mode", "dev", "Shift+D"),
    branch("Panneaux", [
      item("Ouvrir le panneau des calques", "panel-layers", "Alt+1"),
      item("Bibliothèques", "panel-libraries", "Alt+2"),
      item("Ouvrir le panneau de design", "panel-design", "Alt+8"),
      item("Ouvrir le panneau de prototypage", "panel-prototype", "Alt+9"),
      item("Activer/désactiver les variables", "panel-variables"),
    ]),
    sep,
    item("Zoom avant", "zoom-in", "Ctrl++"),
    item("Zoom arrière", "zoom-out", "Ctrl+−"),
    item("Zoom à 100 %", "zoom-100", "Ctrl+0"),
    item("Zoom ajusté", "Tout afficher", "Shift+1"),
    item("Zoom pour sélectionner", "zoom-selection", "Shift+2"),
    sep,
    item("Page précédente", "page-prev", "Page Up"),
    item("Page suivante", "page-next", "Page Down"),
    item("Zoom sur la frame précédente", "frame-prev", "Shift+N"),
    item("Zoom sur la frame suivante", "frame-next", "N"),
    item("Rechercher la frame précédente", "frame-prev", "Home"),
    item("Rechercher la frame suivante", "frame-next", "End"),
  ],
  Texte: [
    item("Gras", "text:bold", "Ctrl+B"),
    item("Italique", "text:italic", "Ctrl+I"),
    item("Soulignement", "text:underline", "Ctrl+U"),
    item("Barré", "text:strike", "Ctrl+Shift+X"),
    unavailable("Créer un lien"),
    sep,
    item("Liste à puces", "text:bullets", "Ctrl+Shift+8"),
    item("Liste numérotée", "text:numbered", "Ctrl+Shift+7"),
    sep,
    branch("Alignement", [
      item("Aligner le texte à gauche", "text-align:left", "Ctrl+Alt+L"),
      item("Aligner le texte au centre", "text-align:center", "Ctrl+Alt+T"),
      item("Aligner le texte à droite", "text-align:right", "Ctrl+Alt+R"),
      item("Alignement du texte justifié", "text-align:justify", "Ctrl+Alt+J"),
      sep,
      item("Aligner le texte en haut", "text-valign:top"),
      item("Aligner le texte au centre", "text-valign:middle"),
      item("Aligner le texte en bas", "text-valign:bottom"),
    ]),
    branch("Ajuster", [
      item("Largeur automatique", "text-fit:width"),
      item("Hauteur automatique", "text-fit:height"),
      item("Taille fixe", "text-fit:fixed"),
    ]),
    branch("Casse", [
      item("MAJUSCULES", "text-case:upper"),
      item("minuscules", "text-case:lower"),
      item("Première lettre en majuscule", "text-case:title"),
    ]),
    branch("Sens du texte", [
      item("De gauche à droite", "text-dir:ltr"),
      item("De droite à gauche", "text-dir:rtl"),
    ]),
    sep,
    branch("Correcteur orthographique", [
      toggle("Activer le correcteur du navigateur", "spellcheck"),
    ]),
    sep,
    item("Ajouter un texte", "add-text"),
  ],
  Organiser: [
    item("Arrondir au pixel près", "round"),
    sep,
    item("Aligner à gauche", "align:left", "Alt+A"),
    item("Aligner centre horizontal", "align:center", "Alt+H"),
    item("Aligner à droite", "align:right", "Alt+D"),
    item("Aligner en haut", "align:top", "Alt+W"),
    item("Aligner centre vertical", "align:middle", "Alt+V"),
    item("Aligner en bas", "align:bottom", "Alt+S"),
    sep,
    item("Mise en ordre", "tidy", "Ctrl+Alt+Shift+T"),
    sep,
    item("Regroupement horizontal", "stack:x"),
    item("Regroupement vertical", "stack:y"),
    sep,
    item("Ajuster l’espacement horizontal", "distribute:x", "Alt+Shift+H"),
    item("Ajuster l’espacement vertical", "distribute:y", "Alt+Shift+V"),
    sep,
    item("Aligner à gauche", "align:left"),
    item("Ajuster les centres horizontaux", "distribute:cx"),
    item("Ajuster à droite", "align:right"),
    item("Ajuster en haut", "align:top"),
    item("Ajuster les centres verticaux", "distribute:cy"),
    item("Ajuster en bas", "align:bottom"),
  ],
  Objet: [
    item("Placer au premier plan", "front"),
    item("Placer à l’arrière-plan", "back"),
    sep,
    item("Verrouiller / Déverrouiller", "lock"),
    item("Afficher / Masquer", "visibility"),
    sep,
    item("Retourner horizontalement", "flip:x"),
    item("Retourner verticalement", "flip:y"),
    sep,
    item("Dupliquer"),
    item("Supprimer"),
  ],
  Vecteur: [
    item("Stylo", "pen"),
    item("Crayon", "pencil"),
    item("Texte sur le tracé", "textPath"),
    sep,
    item("Placer une image…", "Image/vidéo…"),
  ],
};

function Flyout({
  entries,
  anchor,
  width,
  path,
  depth,
  open,
  onOpen,
  command,
  checks,
}: {
  entries: Entry[];
  anchor: DOMRect;
  width: number;
  path: string[];
  depth: number;
  open: string[];
  onOpen: (p: string[]) => void;
  command: (id: string) => void;
  checks: Record<string, boolean>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({
    left: Math.min(anchor.right + 3, window.innerWidth - width - 8),
    top: anchor.top,
  });
  const [nextAnchor, setNextAnchor] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight || 300;
    setPos({
      left:
        anchor.right + width + 8 <= window.innerWidth
          ? anchor.right + 3
          : Math.max(8, anchor.left - width - 3),
      top: Math.max(8, Math.min(anchor.top, window.innerHeight - h - 8)),
    });
  }, [anchor, width]);
  const active = entries.find((e) => e.label === open[depth]);
  return (
    <>
      <div
        ref={ref}
        role="menu"
        aria-label={path.at(-1)}
        className="cascade-menu floating-menu"
        style={{ ...pos, width }}
      >
        {entries.map((e, i) =>
          e === sep ? (
            <hr key={i} />
          ) : (
            <button
              key={i}
              role="menuitem"
              aria-label={e.label}
              disabled={e.disabled}
              title={e.disabled ? "Fonction propriétaire Figma non connectée" : undefined}
              className={e.children && open[depth] === e.label ? "cascade-active" : ""}
              onMouseEnter={(ev) => {
                onOpen(e.children ? [...path, e.label] : path);
                if (e.children) setNextAnchor(ev.currentTarget.getBoundingClientRect());
              }}
              onClick={(ev) => {
                if (e.children) {
                  setNextAnchor(ev.currentTarget.getBoundingClientRect());
                  onOpen([...path, e.label]);
                } else if (e.id) command(e.id);
              }}
            >
              {e.check && <span className="cascade-check">{checks[e.check] ? "✓" : ""}</span>}
              <span>{e.label}</span>
              {e.children ? (
                <Icon name="ChevronRight" size={11} />
              ) : e.key ? (
                <kbd>{e.key}</kbd>
              ) : null}
            </button>
          ),
        )}
      </div>
      {active?.children && nextAnchor && (
        <Flyout
          key={active.label}
          entries={active.children}
          anchor={nextAnchor}
          width={active.label === "Sélectionner tout avec" ? 340 : 260}
          path={[...path, active.label]}
          depth={depth + 1}
          open={open}
          onOpen={onOpen}
          command={command}
          checks={checks}
        />
      )}
    </>
  );
}
export function MainMenu({
  menu,
  setMenu,
  command,
  checks,
}: {
  menu: string | null;
  setMenu: (s: string | null) => void;
  command: (s: string) => void;
  checks: Record<string, boolean>;
}) {
  const [open, setOpen] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  if (menu !== "main" && !menu?.startsWith("sub-")) return null;
  const category = menu?.startsWith("sub-") ? menu.slice(4) : "";
  const run = (id: string) => {
    setMenu(null);
    command(id);
  };
  return (
    <>
      <div className="menu-dismiss" onPointerDown={() => setMenu(null)} />
      <div
        className="main-menu floating-menu reference-main"
        role="menu"
        aria-label="Menu principal"
      >
        <button onMouseEnter={() => setMenu("main")} onClick={() => run("Retour aux fichiers")}>
          Retour aux fichiers
        </button>
        <hr />
        <button onMouseEnter={() => setMenu("main")} onClick={() => run("actions")}>
          <Icon name="Search" size={13} />
          Actions…<kbd>Ctrl+:</kbd>
        </button>
        <hr />
        {["Fichier", "Modifier", "Voir", "Objet", "Texte", "Organiser", "Vecteur"].map((s) => (
          <button
            key={s}
            className={category === s ? "cascade-category" : ""}
            onMouseEnter={(e) => {
              setAnchor(e.currentTarget.getBoundingClientRect());
              setMenu("sub-" + s);
              setOpen([s]);
            }}
            onClick={(e) => {
              setAnchor(e.currentTarget.getBoundingClientRect());
              setMenu("sub-" + s);
              setOpen([s]);
            }}
          >
            {s}
            <Icon name="ChevronRight" size={11} />
          </button>
        ))}
        <hr />
        {["Plugins", "Widgets", "Préférences", "Bibliothèques"].map((s) => (
          <button
            key={s}
            onMouseEnter={() => setMenu("main")}
            onClick={() =>
              run(
                s === "Bibliothèques"
                  ? "panel-libraries"
                  : s === "Préférences"
                    ? "preferences"
                    : "external",
              )
            }
          >
            {s}
            <Icon name="ChevronRight" size={11} />
          </button>
        ))}
        <hr />
        <button onClick={() => run("external")}>Ouvrir dans l’application de bureau</button>
        <button onClick={() => run("agents")}>
          Solde d’IA
          <Icon name="ChevronRight" size={11} />
        </button>
        <button onClick={() => run("help")}>
          Aide et compte
          <Icon name="ChevronRight" size={11} />
        </button>
      </div>
      {category && anchor && menuEntries[category] && (
        <Flyout
          key={category}
          entries={menuEntries[category]!}
          anchor={anchor}
          width={
            category === "Modifier"
              ? 295
              : category === "Texte"
                ? 220
                : category === "Fichier"
                  ? 310
                  : category === "Organiser"
                    ? 270
                    : 250
          }
          path={[category]}
          depth={1}
          open={open}
          onOpen={setOpen}
          command={run}
          checks={checks}
        />
      )}
    </>
  );
}
