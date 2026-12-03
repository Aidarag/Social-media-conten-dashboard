interface Props {
  value: number | null;
  baseline?: number;
  target: number;
  className?: string;
}

export function GoalProgressBar({ value, baseline = 0, target, className = "" }: Props) {
  const current = value ?? baseline;
  const range = target - baseline;
  const progress = range <= 0 ? 0 : Math.min(100, Math.max(0, ((current - baseline) / range) * 100));

  return (
    <div className={`space-y-1 ${className}`}>
      <div
        className="relative h-2 w-full rounded-full overflow-hidden"
        style={{ background: "var(--border-subtle)" }}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
          style={{
            width: `${progress}%`,
            background:
              progress >= 100
                ? "var(--sage-500)"
                : progress >= 60
                ? "var(--lavender-500)"
                : "var(--pink-500)",
          }}
        />
      </div>
      <div className="flex justify-between text-xs" style={{ color: "var(--text-muted)" }}>
        <span className="font-mono-num">{current.toLocaleString()}</span>
        <span className="font-mono-num">{target.toLocaleString()}</span>
      </div>
    </div>
  );
}
