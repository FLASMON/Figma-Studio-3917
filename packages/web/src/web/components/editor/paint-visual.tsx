import type { Layer } from "./model";
import { imageFilter, paintBackground, gradientStops, gradientRaster } from "./paint";
export function GradientDefinition({ layer: l }: { layer: Layer }) {
  const p = l.paint;
  if (p?.kind !== "gradient") return null;
  const opacity = l.fillVisible === false ? 0 : (l.fillOpacity ?? 100) / 100;
  if (p.gradient === "Angulaire" || p.gradient === "Diamant")
    return (
      <defs>
        <pattern id={"paint-" + l.id} width="1" height="1" patternContentUnits="objectBoundingBox">
          <image
            href={gradientRaster(l)}
            width="1"
            height="1"
            preserveAspectRatio="none"
            opacity={opacity}
          />
        </pattern>
      </defs>
    );
  const stops = gradientStops(p, l.fill).map((s) => (
    <stop
      key={s.id}
      offset={`${s.position}%`}
      stopColor={s.color}
      stopOpacity={(s.opacity / 100) * opacity}
    />
  ));
  return (
    <defs>
      {p.gradient === "Radial" ? (
        <radialGradient id={"paint-" + l.id}>{stops}</radialGradient>
      ) : (
        <linearGradient
          id={"paint-" + l.id}
          x1="0"
          y1="0"
          x2="1"
          y2="0"
          gradientTransform={`rotate(${(p.angle ?? 90) - 90} .5 .5)`}
        >
          {stops}
        </linearGradient>
      )}
    </defs>
  );
}
export function PaintVisual({
  layer: l,
  zoom = 1,
  detail = true,
}: {
  layer: Layer;
  zoom?: number;
  detail?: boolean;
}) {
  const p = l.paint,
    kind = p?.kind || (l.src ? "image" : "solid"),
    src = p?.src || (kind === "image" || kind === "pattern" ? l.src : undefined);
  const opacity = l.fillVisible === false ? 0 : (l.fillOpacity ?? 100) / 100;
  const text = ["text", "textPath", "pen", "pencil", "star", "polygon"].includes(l.type);
  if (kind === "solid" || kind === "gradient")
    return text ? null : (
      <div
        className="paint-visual"
        style={{
          backgroundImage: kind === "gradient" ? paintBackground(l) : "none",
          backgroundColor: kind === "solid" ? l.fill : "transparent",
          backgroundSize: "100% 100%",
          opacity,
        }}
      />
    );
  if (kind === "pattern") {
    const tile = Math.max(1, (100 * (p?.scale ?? 100)) / 100),
      w = tile * (1 + (p?.spacingX ?? 0) / 100),
      h = tile * (1 + (p?.spacingY ?? 0) / 100),
      align = p?.alignment ?? 0;
    return (
      <svg className="paint-visual" style={{ opacity }} width="100%" height="100%">
        <defs>
          <pattern
            id={"tile-" + l.id}
            patternUnits="userSpaceOnUse"
            width={w}
            height={p?.stagger ? h * 2 : h}
            x={align % 3 === 1 ? l.w / 2 - w / 2 : align % 3 === 2 ? l.w - w : 0}
            y={
              Math.floor(align / 3) === 1
                ? l.h / 2 - h / 2
                : Math.floor(align / 3) === 2
                  ? l.h - h
                  : 0
            }
          >
            {src && (
              <>
                <image href={src} width={tile} height={tile} preserveAspectRatio="xMidYMid meet" />
                {p?.stagger && (
                  <>
                    <image href={src} x={w / 2} y={h} width={tile} height={tile} />
                    <image href={src} x={-w / 2} y={h} width={tile} height={tile} />
                  </>
                )}
              </>
            )}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#tile-${l.id})`} />
      </svg>
    );
  }
  if (kind === "noise")
    return (
      <svg className="paint-visual" style={{ opacity }}>
        <defs>
          <filter id={"noise-" + l.id}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency={1 / Math.max(1, p?.noiseSize ?? 2)}
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
        </defs>
        <rect width="100%" height="100%" fill={l.fill} />
        <rect
          width="100%"
          height="100%"
          opacity={(p?.noiseAmount ?? 50) / 100}
          filter={`url(#noise-${l.id})`}
        />
      </svg>
    );
  if (!src) return null;
  if (kind === "video")
    return (
      <video
        aria-label={l.name}
        className="paint-visual"
        style={{ opacity, objectFit: p?.imageMode === "Ajuster" ? "contain" : "cover" }}
        src={src}
        autoPlay
        loop
        muted
        playsInline
      />
    );
  if (p?.imageMode === "Répéter")
    return (
      <div
        className="paint-visual"
        style={{
          opacity,
          backgroundImage: `url("${src}")`,
          backgroundSize: `${p.scale ?? 100}% auto`,
          filter: imageFilter(p),
        }}
      />
    );
  return (
    <div className="paint-visual" style={{ opacity }}>
      <img
        src={src}
        draggable={false}
        alt={l.name}
        style={{
          objectFit: p ? (p.imageMode === "Ajuster" ? "contain" : "cover") : "fill",
          filter: imageFilter(p),
          transform: `rotate(${p?.angle || 0}deg)`,
        }}
      />
      {l.detailSrc && src === l.src && detail && zoom >= 0.35 && (
        <img
          className="detail-overlay"
          src={l.detailSrc}
          draggable={false}
          alt="Détail GestCom"
          style={{ height: (l.w * 1033) / 1363, filter: imageFilter(p) }}
        />
      )}
    </div>
  );
}
