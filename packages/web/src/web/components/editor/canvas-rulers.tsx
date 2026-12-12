export function CanvasRulers({ pan, zoom }: { pan: { x: number; y: number }; zoom: number }) {
  const step = zoom < 0.15 ? 1000 : zoom < 0.5 ? 200 : zoom < 1.5 ? 100 : 20;
  const ticks = (axis: "x" | "y") => {
    const start = Math.floor(-pan[axis] / zoom / step) * step;
    return Array.from({ length: 50 }, (_, i) => {
      const value = start + i * step;
      const px = value * zoom + pan[axis] - 20;
      return (
        <span key={value} style={axis === "x" ? { left: px } : { top: px }}>
          {value}
        </span>
      );
    });
  };
  return (
    <div className="canvas-rulers" aria-label="Règles du canevas">
      <div className="ruler-x">{ticks("x")}</div>
      <div className="ruler-y">{ticks("y")}</div>
      <div className="ruler-corner" />
    </div>
  );
}
