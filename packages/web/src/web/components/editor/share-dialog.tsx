import { useState } from "react";
import { Icon } from "./icons";
import type { Doc } from "./model";
import { useCreateShare, useRevokeShare } from "../../queries/shares";
export function ShareDialog({
  doc,
  selection,
  project,
  name,
  onClose,
  onExport,
  notify,
}: {
  doc: Doc;
  selection: string;
  project: string;
  name: string;
  onClose: () => void;
  onExport: (f: string) => void;
  notify: (s: string) => void;
}) {
  const [hint, setHint] = useState(true);
  const [emails, setEmails] = useState("");
  const [more, setMore] = useState(false);
  const [permission, setPermission] = useState("canView");
  const [share, setShare] = useState<{ id: string; revokeToken: string } | null>(() => {
    try {
      return JSON.parse(localStorage.getItem("figma-share-" + project) || "null");
    } catch {
      return null;
    }
  });
  const create = useCreateShare();
  const revoke = useRevokeShare();
  const url = share ? `${window.location.origin}/share/${share.id}` : "";
  const publish = async () => {
    try {
      const s = await create.mutateAsync({ data: JSON.stringify(doc) });
      setShare(s);
      localStorage.setItem("figma-share-" + project, JSON.stringify(s));
      notify("Instantané en lecture seule créé");
    } catch {
      notify("Création du lien impossible");
    }
  };
  const copy = () => {
    if (!share) {
      notify("Créez d’abord un lien de partage");
      return;
    }
    navigator.clipboard
      .writeText(url)
      .then(() => notify("Lien de partage copié"))
      .catch(() => notify("Copie indisponible : le lien est affiché"));
  };
  return (
    <div className="modal-backdrop share-backdrop" onPointerDown={onClose}>
      <div className="share-dialog" onPointerDown={(e) => e.stopPropagation()}>
        <div className="share-heading">
          <strong>Partager avec la sélection « {selection || "Page"} »</strong>
          <button className="blue-link" onClick={copy}>
            <Icon name="Link" size={12} />
            Copier le lien
          </button>
          <button title="Fermer le partage" onClick={onClose}>
            <Icon name="X" size={13} />
          </button>
        </div>
        <div className="share-info">
          <Icon name="HelpCircle" size={13} />
          <span>
            Pour inviter des personnes à modifier, déplacez ce brouillon vers vos dossiers.
            <button
              onClick={() => {
                setMore(true);
                notify(
                  "Les dossiers et invitations Figma nécessitent un compte connecté. Le partage en lecture seule est disponible ici.",
                );
              }}
            >
              Déplacer le fichier
            </button>
          </span>
        </div>
        <form
          className="invite-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!emails.trim()) {
              notify("Saisissez au moins une adresse e-mail");
              return;
            }
            notify(
              "Aucune invitation envoyée : aucun service e-mail connecté. Copiez le lien de partage.",
            );
          }}
        >
          <input
            aria-label="Adresses des collaborateurs"
            placeholder="Ajoutez des e-mails séparés par une virgule à inviter"
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
          />
          <button type="submit">
            Inviter des
            <br />
            collaborateurs
          </button>
        </form>
        <div className="access-title">Qui y a accès ?</div>
        <div className="access-row">
          <Icon name="LayoutGrid" size={14} />
          <span>Tout le monde</span>
          <select
            aria-label="Accès au partage"
            value={permission}
            onChange={async (e) => {
              const p = e.target.value;
              setPermission(p);
              if (p === "restricted" && share) {
                try {
                  await revoke.mutateAsync(share);
                  setShare(null);
                  localStorage.removeItem("figma-share-" + project);
                  notify("Accès restreint : lien révoqué");
                } catch {
                  setPermission("canView");
                  notify("Impossible de révoquer le lien");
                }
              }
            }}
          >
            <option value="canView">peut voir</option>
            <option value="restricted">accès restreint</option>
          </select>
        </div>
        <div className="access-row">
          <span className="small-avatar">{name.charAt(0).toUpperCase()}</span>
          <span>{name} (vous)</span>
          <span>propriétaire</span>
        </div>
        {share ? (
          <>
            <input className="shared-link" aria-label="Lien de partage" value={url} readOnly />
            <div className="share-real-actions">
              <button onClick={copy}>Copier le lien</button>
              <button
                disabled={revoke.isPending}
                onClick={async () => {
                  try {
                    await revoke.mutateAsync(share);
                    setShare(null);
                    localStorage.removeItem("figma-share-" + project);
                    notify("Lien révoqué");
                  } catch {
                    notify("Révocation impossible");
                  }
                }}
              >
                {revoke.isPending ? "Révocation…" : "Révoquer le lien"}
              </button>
            </div>
          </>
        ) : (
          <button
            className="wide-button primary"
            disabled={create.isPending || permission === "restricted"}
            onClick={() => void publish()}
          >
            {create.isPending ? "Création…" : "Créer un lien de partage en lecture seule"}
          </button>
        )}
        <div className="share-bottom">
          {[
            "Partagez les frames sélectionnées avec la communauté",
            "Publier dans la Communauté",
            "Copier le lien vers le Dev Mode",
            "Plus d’options",
          ].map((s, i) => (
            <button
              key={s}
              onClick={() => {
                if (i === 2) copy();
                else if (i === 3) setMore(!more);
                else {
                  setMore(true);
                  notify(
                    "Publication externe non connectée. Exportez le fichier ou créez un lien en lecture seule.",
                  );
                }
              }}
            >
              <Icon name={i === 2 ? "Link" : i === 3 ? "Ellipsis" : "Shapes"} size={13} />
              {s}
              {i < 2 && <Icon name="ChevronRight" size={12} />}
            </button>
          ))}
        </div>
        {more && (
          <div className="share-more">
            <p>
              Le lien transmet un instantané du fichier. Il n’accorde aucun droit d’édition et ne se
              met pas à jour automatiquement.
            </p>
            <button className="wide-button" onClick={() => onExport("JSON")}>
              Télécharger le projet JSON
            </button>
            <button className="wide-button" onClick={() => onExport("PNG")}>
              Exporter la sélection en PNG
            </button>
          </div>
        )}
        {hint && (
          <div className="share-tooltip">
            <div>
              Partager un riff
              <button title="Fermer l’aide de partage" onClick={() => setHint(false)}>
                <Icon name="X" size={12} />
              </button>
            </div>
            <p>
              Choisissez jusqu’à 5 frames et sélectionnez partager pour présenter votre riff et
              susciter des idées dans la communauté.
            </p>
            <button onClick={() => setHint(false)}>J’ai compris</button>
          </div>
        )}
      </div>
    </div>
  );
}
