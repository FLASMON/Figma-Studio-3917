import { Icon } from "./icons";
import type { Layer } from "./model";
export function TopMenus({
  menu,
  setMenu,
  profileName,
  spotlight,
  setSpotlight,
  setModal,
  notify,
  layer,
  project,
  switchProject,
  save,
  context,
  setContext,
  action,
}: {
  menu: string | null;
  setMenu: (v: string | null) => void;
  profileName: string;
  spotlight: boolean;
  setSpotlight: (v: boolean) => void;
  setModal: (v: string | null) => void;
  notify: (v: string) => void;
  layer: Layer | undefined;
  project: string;
  switchProject: (v: string) => void;
  save: () => Promise<void>;
  context: { x: number; y: number } | null;
  setContext: (v: { x: number; y: number } | null) => void;
  action: (v: string) => void;
}) {
  return (
    <>
      {menu === "profile" && (
        <div className="profile-menu floating-menu">
          <div className="profile-menu-name">
            <span className="profile-avatar">{profileName.charAt(0).toUpperCase()}</span>
            <strong>{profileName} (Vous)</strong>
          </div>
          <button
            className="spotlight-button"
            onClick={() => {
              setSpotlight(!spotlight);
              setMenu(null);
              notify(
                spotlight
                  ? "Mise en avant désactivée"
                  : "Votre sélection est mise en avant localement",
              );
            }}
          >
            {spotlight ? "Arrêter la mise en avant" : "Me mettre en avant"}
          </button>
          <button
            onClick={() => {
              setModal("profile");
              setMenu(null);
            }}
          >
            Modifier le profil local
          </button>
        </div>
      )}
      {spotlight && layer && (
        <div className="spotlight-indicator">
          <span className="small-avatar">{profileName.charAt(0)}</span>
          {profileName} · {layer.name}
          <button title="Arrêter la mise en avant" onClick={() => setSpotlight(false)}>
            <Icon name="X" size={12} />
          </button>
        </div>
      )}
      {menu === "project" && (
        <div className="project-menu floating-menu">
          <strong>Fichiers récents</strong>
          <button onClick={() => switchProject("gestcom")}>
            <Icon name="File" />
            Gestcom Moderne{project === "gestcom" && <Icon name="Check" />}
          </button>
          <button onClick={() => switchProject("shop")}>
            <Icon name="File" />
            AYE-AYE-SHOP{project === "shop" && <Icon name="Check" />}
          </button>
          {JSON.parse(localStorage.getItem("figma-local-files") || "[]").map(
            (f: { id: string; name: string }) => (
              <button key={f.id} onClick={() => switchProject(f.id)}>
                <Icon name="File" />
                {f.name}
                {project === f.id && <Icon name="Check" />}
              </button>
            ),
          )}
          <hr />
          <button
            onClick={() => {
              setMenu(null);
              setModal("rename");
            }}
          >
            Renommer le fichier
          </button>
          <button onClick={() => void save()}>
            <Icon name="Save" />
            Enregistrer
          </button>
        </div>
      )}
      {context && (
        <div
          className="context-menu floating-menu"
          style={{
            left: Math.min(context.x, window.innerWidth - 230),
            top: Math.min(context.y, window.innerHeight - 240),
          }}
        >
          {[
            ["Dupliquer", "Ctrl+D"],
            ["Supprimer", "Suppr"],
            ["Annuler", "Ctrl+Z"],
            ["Tout afficher", "Shift+1"],
            ["Exporter", ""],
          ].map(([s, k]) => (
            <button
              key={s}
              onClick={() => {
                action(s!);
                setContext(null);
              }}
            >
              {s}
              <kbd>{k}</kbd>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
