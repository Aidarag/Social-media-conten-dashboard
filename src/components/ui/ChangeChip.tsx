import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import type { ChangeIndicator } from "@/lib/analytics";

interface Props {
  change: ChangeIndicator | null;
  className?: string;
}

export function ChangeChip({ change, className = "" }: Props) {
  if (!change || change.direction === "unavailable") {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium ${className}`}
        style={{ background: "rgba(255,255,255,0.72)", color: "var(--text-muted)" }}
      >
        —
      </span>
    );
  }

  const formatted =
    change.deltaPct !== null
      ? `${change.deltaPct > 0 ? "+" : ""}${change.deltaPct.toFixed(1)}%`
      : change.label;

  if (change.direction === "up") {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-semibold tabular-nums ${className}`}
        style={{ background: "rgba(255,255,255,0.88)", color: "var(--forest-800)" }}
      >
        <TrendingUp size={10} />
        {formatted}
      </span>
    );
  }

  if (change.direction === "down") {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-semibold tabular-nums ${className}`}
        style={{ background: "rgba(255,255,255,0.88)", color: "var(--blush-700)" }}
      >
        <TrendingDown size={10} />
        {formatted}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium tabular-nums ${className}`}
      style={{ background: "rgba(255,255,255,0.75)", color: "var(--text-muted)" }}
    >
      <Minus size={10} />
      0%
    </span>
  );
}
