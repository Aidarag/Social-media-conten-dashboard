interface Props {
  pct: number | null;
  completed: number;
  planned: number;
  label: string;
}

export function ConsistencyGauge({ pct, completed, planned, label }: Props) {
  const totalTicks = 28;
  const ratio = pct !== null ? Math.min(100, Math.max(0, pct)) / 100 : 0;
  const activeTicks = Math.round(ratio * totalTicks);

  const cx = 100;
  const cy = 96;
  const rInner = 56;
  const rOuter = 74;

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 112" className="w-full max-w-[210px]">
        {Array.from({ length: totalTicks }).map((_, i) => {
          const angleDeg = 180 - (i / (totalTicks - 1)) * 180;
          const rad = (angleDeg * Math.PI) / 180;
          const x1 = cx + rInner * Math.cos(rad);
          const y1 = cy - rInner * Math.sin(rad);
          const x2 = cx + rOuter * Math.cos(rad);
          const y2 = cy - rOuter * Math.sin(rad);
          const isFilled = pct !== null && i < activeTicks;

          return (
            <line
              key={i}
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={isFilled ? "#4c6847" : "#e5e0d6"}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
          );
        })}

        <text
          x={cx}
          y={cy - 16}
          textAnchor="middle"
          fontSize={24}
          fontWeight={700}
          fill="#1f241d"
          className="font-mono-num"
        >
          {pct !== null ? `${Math.round(pct)}%` : "—"}
        </text>
        <text
          x={cx}
          y={cy + 2}
          textAnchor="middle"
          fontSize={10}
          fill="#7b8177"
        >
          {planned > 0 ? `${completed} of ${planned} planned` : label}
        </text>
      </svg>
    </div>
  );
}
