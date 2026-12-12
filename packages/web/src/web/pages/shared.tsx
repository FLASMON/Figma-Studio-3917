import { useParams } from "wouter";
import { useSharedDocument } from "../queries/shares";
import { LayerVisual } from "../components/editor/layer-visual";
import type { Doc } from "../components/editor/model";
export default function Shared() {
  const { id } = useParams<{ id: string }>();
  const query = useSharedDocument(id);
  if (query.isLoading) return <div className="shared-state">Chargement du fichier partagé…</div>;
  if (query.isError)
    return (
      <div className="shared-state">
        <h2>Lien indisponible</h2>
        <p>Ce lien a été révoqué ou n’existe pas.</p>
      </div>
    );
  let doc: Doc;
  try {
    doc = JSON.parse(query.data!.data);
  } catch {
    return <div className="shared-state">Fichier invalide</div>;
  }
  const main = doc.pages[0]?.layers[0];
  return (
    <div className="shared-view">
      <header>
        <strong>{doc.name}</strong>
        <span>Instantané · Lecture seule</span>
      </header>
      <div className="shared-frames">
        {doc.pages
          .flatMap((p) => p.layers.filter((l) => l.visible))
          .map((l) => (
            <section key={l.id}>
              <h3>{l.name}</h3>
              <div
                style={{
                  width: Math.min(780, l.w),
                  height: (l.h * Math.min(780, l.w)) / l.w,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: l.w,
                    height: l.h,
                    transform: `scale(${Math.min(780, l.w) / l.w})`,
                    transformOrigin: "0 0",
                  }}
                >
                  <LayerVisual layer={l} zoom={1} />
                </div>
              </div>
            </section>
          ))}
      </div>
      <footer>{main ? "Le propriétaire peut révoquer ce lien à tout moment." : ""}</footer>
    </div>
  );
}
