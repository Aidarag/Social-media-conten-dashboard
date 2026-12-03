"use client";

import { useState, useMemo } from "react";
import { Plus } from "lucide-react";
import type { Account, Idea } from "@/lib/types";

interface Props {
  accounts: Account[];
  ideas: Idea[];
  onQuickAdd: () => void;
}

const ACCOUNT_COLORS = [
  { id: "ig-main", stroke: "#22c55e", dot: "#22c55e" },
  { id: "tiktok-aventures", stroke: "#a855f7", dot: "#a855f7" },
  { id: "tiktok-dance", stroke: "#fb923c", dot: "#fb923c" },
  { id: "linkedin", stroke: "#3b82f6", dot: "#3b82f6" },
];

function getColor(accountId: string, idx: number) {
  const match = ACCOUNT_COLORS.find((c) => c.id === accountId);
  if (match) return match.stroke;
  const fallback = ["#22c55e", "#a855f7", "#fb923c", "#3b82f6", "#ec4899"];
  return fallback[idx % fallback.length];
}

export function IdeasDonutCard({ accounts, ideas, onQuickAdd }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const segments = useMemo(() => {
    const raw = accounts.map((acc, idx) => {
      const count = ideas.filter((i) => i.accountIds.includes(acc.id)).length;
      return {
        account: acc,
        count,
        color: getColor(acc.id, idx),
      };
    });
    const total = raw.reduce((a, b) => a + b.count, 0);
    let cumulative = 0;
    return raw.map((seg) => {
      const share = total > 0 ? seg.count / total : 1 / Math.max(raw.length, 1);
      const start = cumulative;
      cumulative += share;
      return {
        ...seg,
        sharePct: total > 0 ? Math.round(share * 100) : 0,
        start,
        share,
      };
    });
  }, [accounts, ideas]);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const hoveredSeg = segments.find((s) => s.account.id === hoveredId) ?? segments[0];

  return (
    <div className="glass-card rounded-[26px] p-5 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h2 className="text-sm font-semibold" style={{ color: "#111317" }}>
          My Ideas
        </h2>
        <div className="text-right leading-tight">
          <p className="font-mono-num text-lg font-bold" style={{ color: "#111317" }}>
            {ideas.length}
          </p>
          <p className="text-[10.5px]" style={{ color: "#7c8492" }}>
            Total ideas
          </p>
        </div>
      </div>

      {/* Glossy Donut Chart with Central '+' Quick Add Button */}
      <div className="relative flex items-center justify-center my-2">
        <svg viewBox="0 0 180 180" className="w-[184px] h-[184px] -rotate-90">
          {segments.map((seg) => {
            const dash = Math.max(0, seg.share * circumference - 5);
            const offset = -seg.start * circumference;
            const isHovered = hoveredId === seg.account.id;
            return (
              <circle
                key={seg.account.id}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHovered ? 30 : 26}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className="transition-all duration-300 cursor-pointer"
                onMouseEnter={() => setHoveredId(seg.account.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            );
          })}
        </svg>

        {/* Center '+' Button opening Quick Add Idea */}
        <button
          type="button"
          onClick={onQuickAdd}
          aria-label="Quick Add Idea"
          title="Quick Add Idea"
          className="btn-press absolute w-14 h-14 rounded-full flex items-center justify-center shadow-md"
          style={{
            background: "#ffffff",
            border: "1px solid #eceef2",
            color: "#111317",
          }}
        >
          <Plus size={22} strokeWidth={2.2} />
        </button>

        {/* Floating Dark Tooltip Pill (matching Tessera's black callout pill) */}
        {hoveredSeg && (
          <div
            className="pointer-events-none absolute -bottom-1 right-0 rounded-xl px-2.5 py-1.5 text-[10.5px] text-white shadow-lg"
            style={{ background: "#111317" }}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: hoveredSeg.color }} />
              <span className="truncate max-w-[130px]">{hoveredSeg.account.handle}</span>
              <span className="font-mono-num">{hoveredSeg.sharePct}%</span>
            </div>
            <p className="text-[9.5px] text-white/70">
              {hoveredSeg.count} idea{hoveredSeg.count !== 1 ? "s" : ""} assigned
            </p>
          </div>
        )}
      </div>

      {/* Bottom 4 Account Legend Pills (matching Tessera's bottom legend row) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-3 pt-2">
        {segments.map((seg) => (
          <div
            key={seg.account.id}
            onMouseEnter={() => setHoveredId(seg.account.id)}
            onMouseLeave={() => setHoveredId(null)}
            className="rounded-xl px-2 py-1.5 cursor-pointer transition-colors"
            style={{ background: "rgba(243, 244, 246, 0.78)" }}
          >
            <p className="text-[10px] font-medium truncate" style={{ color: "#374151" }}>
              {seg.account.name.split("—")[1]?.trim() || seg.account.name}
            </p>
            <div className="mt-1 h-1 rounded-full" style={{ background: seg.color }} />
          </div>
        ))}
      </div>
    </div>
  );
}
