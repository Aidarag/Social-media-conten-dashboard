import type { IdeaStatus } from "@/lib/types";

const STATUS_STYLES: Record<IdeaStatus, { bg: string; color: string; label: string }> = {
  idea: { bg: "var(--bg-subtle)", color: "var(--text-secondary)", label: "Idea" },
  in_preparation: { bg: "var(--blush-50)", color: "var(--blush-700)", label: "In preparation" },
  ready: { bg: "var(--forest-50)", color: "var(--forest-800)", label: "Ready" },
  scheduled: { bg: "#eef3fa", color: "#1d4ed8", label: "Scheduled" },
  published: { bg: "var(--forest-100)", color: "var(--forest-900)", label: "Published" },
  // Legacy status fallbacks
  research: { bg: "var(--blush-50)", color: "var(--blush-700)", label: "In preparation" },
  develop: { bg: "var(--blush-50)", color: "var(--blush-700)", label: "In preparation" },
  produce: { bg: "var(--blush-50)", color: "var(--blush-700)", label: "In preparation" },
};

interface Props {
  status: IdeaStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "sm" }: Props) {
  const { bg, color, label } = STATUS_STYLES[status] ?? STATUS_STYLES.idea;
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${pad}`}
      style={{ background: bg, color }}
    >
      {label}
    </span>
  );
}
