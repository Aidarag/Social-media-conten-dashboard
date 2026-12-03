"use client";

import { useState } from "react";
import type { Idea, Account } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PlatformBadge } from "@/components/ui/PlatformBadge";
import { Calendar, ChevronRight } from "lucide-react";

interface Props {
  idea: Idea;
  accounts: Account[];
  onClick?: () => void;
}

export function IdeaCard({ idea, accounts, onClick }: Props) {
  const account = accounts.find((a) => a.id === idea.accountId);

  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-2xl p-4 border transition-all duration-150 group btn-press"
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
      }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)")}
      onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-subtle)")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <StatusBadge status={idea.status} />
            {account && <PlatformBadge platform={account.platform} />}
          </div>
          <h3
            className="font-semibold text-sm leading-snug line-clamp-2"
            style={{ color: "var(--text-primary)" }}
          >
            {idea.title}
          </h3>
          {idea.description && (
            <p
              className="mt-1 text-xs line-clamp-2"
              style={{ color: "var(--text-muted)" }}
            >
              {idea.description}
            </p>
          )}
        </div>
        <ChevronRight
          size={16}
          className="shrink-0 mt-1 transition-transform duration-150 group-hover:translate-x-0.5"
          style={{ color: "var(--text-muted)" }}
        />
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center gap-3 mt-3 pt-3" style={{ borderTop: "1px solid var(--border-subtle)" }}>
        {account && (
          <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            {account.name}
          </span>
        )}
        {idea.format && (
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: "var(--bg-subtle)", color: "var(--text-muted)" }}
          >
            {idea.format}
          </span>
        )}
        {idea.scheduledDate && (
          <span className="flex items-center gap-1 text-xs ml-auto" style={{ color: "var(--lavender-500)" }}>
            <Calendar size={11} />
            {new Date(idea.scheduledDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
      </div>
    </button>
  );
}
