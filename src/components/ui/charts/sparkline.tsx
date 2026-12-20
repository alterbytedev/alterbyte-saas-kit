/** Small unlabelled trend next to a figure. The figure itself carries the value. */
export function Sparkline({ values }: { values: number[] }) {
  const [width, height, pad] = [72, 24, 3];
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values.map((value, index) => [
    pad + (index / Math.max(values.length - 1, 1)) * (width - pad * 2),
    height - pad - ((value - min) / range) * (height - pad * 2),
  ]);
  const [endX, endY] = points[points.length - 1];

  return (
    <svg width={width} height={height} aria-hidden="true">
      <polyline
        points={points.map((point) => point.join(",")).join(" ")}
        fill="none"
        className="stroke-muted-foreground/60"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={endX} cy={endY} r="2.5" className="fill-primary" />
    </svg>
  );
}
