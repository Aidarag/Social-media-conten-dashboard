interface Point {
  value: number | null;
}

interface Props {
  data: Point[];
  width?: number;
  height?: number;
  color?: string;
  fill?: boolean;
}

export function SparkLine({ data, width = 120, height = 36, color = "var(--lavender-500)", fill = false }: Props) {
  const values = data.map((d) => d.value ?? 0);
  const min = Math.min(...values);
  const max = Math.max(...values, min + 1);
  const range = max - min || 1;
  const n = values.length;

  if (n < 2) return <span style={{ color: "var(--text-muted)", fontSize: 11 }}>—</span>;

  const pad = 2;
  const pts = values.map((v, i) => {
    const x = pad + (i / (n - 1)) * (width - pad * 2);
    const y = pad + ((max - v) / range) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const pathD = `M ${pts.join(" L ")}`;
  const areaD = fill
    ? `${pathD} L ${(width - pad).toFixed(1)},${(height - pad).toFixed(1)} L ${pad},${(height - pad).toFixed(1)} Z`
    : "";

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      {fill && (
        <path d={areaD} fill={color} fillOpacity={0.12} />
      )}
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Last point dot */}
      {pts.length > 0 && (() => {
        const last = pts[pts.length - 1].split(",");
        return (
          <circle cx={last[0]} cy={last[1]} r={2.5} fill={color} />
        );
      })()}
    </svg>
  );
}
