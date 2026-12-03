"use client";

import { useState } from "react";
import type { StoryReminder, Account } from "@/lib/types";
import { Bell, Check, Clock, X } from "lucide-react";

interface Props {
  stories: StoryReminder[];
  accounts: Account[];
  onUpdate: (id: string, patch: Partial<StoryReminder>) => void;
}

export function StoryBanner({ stories, accounts, onUpdate }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const active = stories.filter(
    (s) =>
      !s.dismissed &&
      (s.snoozedUntil === null || s.snoozedUntil <= today) &&
      (s.lastDoneDate === null || s.lastDoneDate < today)
  );

  if (active.length === 0) return null;

  return (
    <div
      className="rounded-2xl p-4 mb-6"
      style={{
        background: "var(--lavender-50)",
        border: "1px solid var(--lavender-100)",
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Bell size={15} style={{ color: "var(--lavender-500)" }} />
        <span className="text-sm font-semibold" style={{ color: "var(--lavender-600)" }}>
          Story Reminders
        </span>
      </div>
      <div className="space-y-2">
        {active.map((s) => {
          const account = accounts.find((a) => a.id === s.accountId);
          return (
            <div
              key={s.id}
              className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
              style={{ background: "white", border: "1px solid var(--lavender-100)" }}
            >
              <div>
                <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                  {s.title}
                </p>
                {account && (
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {account.name} · {s.preferredTime}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onUpdate(s.id, { snoozedUntil: tomorrow() })}
                  aria-label="Snooze"
                  className="btn-press flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
                  style={{ background: "var(--bg-subtle)", color: "var(--text-muted)" }}
                >
                  <Clock size={11} />
                  Snooze
                </button>
                <button
                  onClick={() => onUpdate(s.id, { lastDoneDate: today })}
                  aria-label="Mark done"
                  className="btn-press flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
                  style={{ background: "var(--sage-50)", color: "var(--sage-500)" }}
                >
                  <Check size={11} />
                  Done
                </button>
                <button
                  onClick={() => onUpdate(s.id, { dismissed: true })}
                  aria-label="Dismiss"
                  className="btn-press flex items-center justify-center w-6 h-6 rounded-lg"
                  style={{ color: "var(--text-muted)" }}
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}
