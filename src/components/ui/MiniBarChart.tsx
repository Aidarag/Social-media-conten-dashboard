interface Bar {
  label: string;
  value: number | null;
}

interface Props {
  data: Bar[];
  height?: number;
  color?: string;
  unit?: string;
}

export function MiniBarChart({ data, height = 80, color = "var(--lavender-500)", unit = "" }: Props) {
  const values = data.map((d) => d.value ?? 0);
  const max = Math.max(...values, 1);

  return (
    <div className="flex items-end gap-1 w-full" style={{ height }}>
      {data.map((bar, i) => {
        const h = max > 0 ? ((bar.value ?? 0) / max) * (height - 20) : 0;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
            <div className="relative flex flex-col justify-end" style={{ height: height - 20 }}>
              <div
                className="w-full rounded-t transition-all duration-300"
                style={{
                  height: Math.max(h, 2),
                  background: color,
                  opacity: 0.8,
                  minWidth: 6,
                }}
                title={bar.value !== null ? `${bar.label}: ${bar.value.toLocaleString()}${unit}` : `${bar.label}: —`}
              />
            </div>
            <span
              className="text-center font-medium truncate w-full"
              style={{ fontSize: 9, color: "var(--text-muted)" }}
            >
              {bar.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
