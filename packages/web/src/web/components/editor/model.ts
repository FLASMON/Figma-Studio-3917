import type { ColorLibrary } from "./color-library";
export interface Paint {
  kind: "solid" | "gradient" | "pattern" | "image" | "video" | "noise";
  gradient?: "Linéaire" | "Radial" | "Angulaire" | "Diamant";
  stops?: { id: string; position: number; color: string; opacity: number }[];
  angle?: number;
  src?: string;
  imageSrc?: string;
  videoSrc?: string;
  imageMode?: "Remplir" | "Ajuster" | "Recadrer" | "Répéter";
  adjustments?: Record<string, number>;
  scale?: number;
  spacingX?: number;
  spacingY?: number;
  alignment?: number;
  stagger?: boolean;
  noiseSize?: number;
  noiseAmount?: number;
}
export interface LayoutGuide {
  visible: boolean;
  size: number;
  color: string;
  type?: "Grille" | "Colonnes" | "Lignes";
  opacity?: number;
  count?: number;
  sizing?: "Étirement" | "Gauche" | "Centre" | "Droite";
  width?: number;
  margin?: number;
  gutter?: number;
}
export type Tool =
  | "move"
  | "hand"
  | "scale"
  | "frame"
  | "section"
  | "slice"
  | "rectangle"
  | "line"
  | "arrow"
  | "ellipse"
  | "polygon"
  | "star"
  | "text"
  | "pen"
  | "pencil"
  | "textPath"
  | "comment"
  | "image";
export type EffectKind =
  | "Ombre interne"
  | "Ombre portée"
  | "Calque de floutage"
  | "Flou de fond"
  | "Bruit"
  | "Texture"
  | "Verre"
  | "Shader";
export interface LayerEffect {
  id: string;
  type: EffectKind;
  visible: boolean;
  amount: number;
  x: number;
  y: number;
  color: string;
}
export interface FillEntry {
  id: string;
  fill: string;
  paint?: Paint;
  fillOpacity?: number;
  fillVisible?: boolean;
  fillVariable?: string;
}
export interface Layer {
  id: string;
  name: string;
  type: Tool | "image";
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  paint?: Paint;
  fillOpacity?: number;
  fillVisible?: boolean;
  blendMode?: string;
  fillVariable?: string;
  fills?: FillEntry[];
  strokeVariable?: string;
  stroke: string;
  opacity: number;
  radius: number;
  rotation: number;
  visible: boolean;
  locked: boolean;
  src?: string;
  text?: string;
  points?: string;
  vector?: { nodes: VectorNode[]; closed: boolean; cornerRadius?: number };
  paddingX?: number;
  paddingY?: number;
  gap?: number;
  clip?: boolean;
  flow?: string;
  layoutOwner?: string;
  layoutAlign?: number;
  layoutGapMode?: "fixed" | "auto";
  layoutWidth?: "fixed" | "hug" | "fill";
  layoutHeight?: "fixed" | "hug" | "fill";
  shadow?: boolean;
  effects?: LayerEffect[];
  strokeWidth?: number;
  strokePosition?: string;
  strokeCap?: string;
  strokeVisible?: boolean;
  fillExport?: boolean;
  grid?: LayoutGuide;
  guides?: LayoutGuide[];
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  textAlign?: "left" | "center" | "right" | "justify";
  verticalAlign?: "top" | "middle" | "bottom";
  direction?: "ltr" | "rtl";
  pathCurve?: number;
  flipX?: boolean;
  flipY?: boolean;
  detailSrc?: string;
}
export interface VectorNode {
  id: string;
  x: number;
  y: number;
  incoming?: { x: number; y: number };
  outgoing?: { x: number; y: number };
  /** Synchronisation des poignées : aucune, angle, ou angle et longueur (défaut). */
  mirror?: "none" | "angle" | "both";
  radius?: number;
}
export interface Page {
  id: string;
  name: string;
  layers: Layer[];
}
export interface Doc {
  colorLibrary?: ColorLibrary;
  name: string;
  pages: Page[];
}
const image = (
  id: string,
  name: string,
  src: string,
  x: number,
  y: number,
  w: number,
  h: number,
): Layer => ({
  id,
  name,
  type: "image",
  src: "/reference/" + src + ".png",
  x,
  y,
  w,
  h,
  fill: "#FFFFFF",
  stroke: "",
  opacity: 100,
  radius: 0,
  rotation: 0,
  visible: true,
  locked: false,
});
export function initialDoc(project: string): Doc {
  const shop = project === "shop";
  const layers = shop
    ? [
        image("logo", "Logo Aye-Aye", "logo", -2400, 0, 1250, 1360),
        image("logo-light", "Logo clair", "logo-light", -3900, 0, 1250, 2150),
        image("logo-dark", "Logo sombre", "logo-dark", -3900, 2350, 1250, 2060),
        image("main", "Slider-1", "shop-1", 0, 0, 1920, 7331),
        image("slider2", "Slider-2", "shop-2", 2100, 0, 1920, 7331),
        image("slider3", "Slider-3", "shop-3", 4200, 0, 1920, 7331),
        image("categories", "Categories", "categories", 6300, 0, 1920, 4940),
        image("product", "10_Products_Details_Description", "product", 8400, 0, 1920, 5860),
        image(
          "product2",
          "12_Product_Detail_Customer_Feedback",
          "product-alt",
          10500,
          0,
          1550,
          1500,
        ),
      ]
    : [
        {
          ...image("main", "GestCom", "gestcom", 0, 0, 1920, 8515),
          detailSrc: "/reference/gestcom-detail.png",
        },
        image("pricing", "Tarifs & Footer", "pricing", 0, 8700, 1920, 2470),
        image("laptop", "Frame 1261155340", "laptop", 3180, 180, 1580, 1120),
        image("about", "A Propos", "about", 3180, 1680, 1920, 948),
        image("about2", "A Propos — Variante", "about-alt", 5260, 1680, 1920, 966),
        image("news", "Actualités et conseils commerciaux", "news", 3180, 2760, 1920, 1104),
        image("card", "Card", "card", 5300, 2760, 528, 828),
        image("small", "Small", "news-small", 3370, 4080, 1248, 552),
        image("testimonial", "Testimonial Card", "testimonial", 4130, 4750, 792, 276),
        image("contact", "Contact", "contact", 5040, 4740, 816, 672),
      ];
  return {
    name: shop ? "AYE-AYE-SHOP" : "Gestcom Moderne",
    pages: [
      { id: "page", name: "Page", layers },
      ...(shop ? [{ id: "components", name: "componente", layers: [] }] : []),
    ],
  };
}
export function loadDoc(project: string): Doc {
  try {
    const saved = localStorage.getItem("figma-doc-" + project);
    const d: Doc = saved ? JSON.parse(saved) : initialDoc(project);
    if (project === "gestcom")
      d.pages.forEach((p) =>
        p.layers.forEach((l) => {
          if (l.id === "main" && l.src === "/reference/gestcom.png")
            l.detailSrc = "/reference/gestcom-detail.png";
        }),
      );
    return d;
  } catch {
    return initialDoc(project);
  }
}
export const toolNames: Record<Tool, string> = {
  move: "Déplacer",
  hand: "Outil main",
  scale: "Échelle",
  frame: "Frame",
  section: "Section",
  slice: "Tranche",
  rectangle: "Rectangle",
  line: "Ligne",
  arrow: "Flèche",
  ellipse: "Ellipse",
  polygon: "Polygone",
  star: "Étoile",
  text: "Texte",
  pen: "Stylo",
  pencil: "Crayon",
  textPath: "Texte sur le tracé",
  comment: "Commentaire",
  image: "Image/vidéo…",
};
