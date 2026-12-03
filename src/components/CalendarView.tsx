"use client";

import { useMemo, useState } from "react";
import type { Idea, Account } from "@/lib/types";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  ideas: Idea[];
  accounts: Account[];
  onSelectIdea?: (idea: Idea) => void;
  weekStartsOn?: "monday" | "sunday";
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number, weekStartsOn: "monday" | "sunday") {
  const day = new Date(year, month, 1).getDay(); // 0=Sun
  if (weekStartsOn === "monday") return (day + 6) % 7; // 0=Mon
  return day;
}

const DOW_SUN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DOW_MON = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarView({ ideas, accounts, onSelectIdea, weekStartsOn = "monday" }: Props) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const days = getDaysInMonth(year, month);
  const offset = getFirstDayOfMonth(year, month, weekStartsOn);
  const DOW = weekStartsOn === "monday" ? DOW_MON : DOW_SUN;

  const ideaByDate = useMemo(() => {
    const map: Record<string, Idea[]> = {};
    for (const idea of ideas) {
      if (!idea.scheduledDate) continue;
      const d = idea.scheduledDate;
      if (!map[d]) map[d] = [];
      map[d].push(idea);
    }
    return map;
  }, [ideas]);

  function prev() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function next() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  const monthLabel = new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const cells: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border-subtle)", background: "var(--bg-surface)" }}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-4"
        style={{ borderBottom: "1px solid var(--border-subtle)" }}
      >
        <span className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>{monthLabel}</span>
        <div className="flex gap-1">
          <button onClick={prev} className="btn-press w-8 h-8 flex items-center justify-center rounded-lg" style={{ color: "var(--text-muted)" }} aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <button onClick={next} className="btn-press w-8 h-8 flex items-center justify-center rounded-lg" style={{ color: "var(--text-muted)" }} aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* DOW row */}
      <div className="grid grid-cols-7 px-2 pt-2">
        {DOW.map((d) => (
          <div key={d} className="text-center py-1 text-xs font-semibold tracking-wide" style={{ color: "var(--text-muted)" }}>
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-px px-2 pb-2" style={{ background: "var(--border-subtle)" }}>
        {cells.map((day, i) => {
          if (day === null) {
            return <div key={`empty-${i}`} style={{ background: "var(--bg-surface)" }} />;
          }
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const dayIdeas = ideaByDate[dateStr] ?? [];
          const isToday = dateStr === todayStr;

          return (
            <div
              key={day}
              className="min-h-16 p-1.5 flex flex-col gap-1"
              style={{ background: "var(--bg-surface)" }}
            >
              <span
                className="text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full self-end"
                style={{
                  color: isToday ? "white" : "var(--text-secondary)",
                  background: isToday ? "var(--lavender-500)" : "transparent",
                }}
              >
                {day}
              </span>
              {dayIdeas.slice(0, 3).map((idea) => {
                const acc = accounts.find((a) => a.id === idea.accountId);
                const accent = acc?.accentColor ?? "lavender";
                const COLOR_MAP: Record<string, string> = {
                  lavender: "var(--lavender-500)",
                  pink: "var(--pink-500)",
                  sage: "var(--sage-500)",
                  amber: "#d97706",
                  slate: "#64748b",
                };
                return (
                  <button
                    key={idea.id}
                    onClick={() => onSelectIdea?.(idea)}
                    className="w-full text-left text-xs px-1.5 py-0.5 rounded-md truncate font-medium btn-press"
                    style={{
                      background: COLOR_MAP[accent] + "20",
                      color: COLOR_MAP[accent],
                    }}
                    title={idea.title}
                  >
                    {idea.title}
                  </button>
                );
              })}
              {dayIdeas.length > 3 && (
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  +{dayIdeas.length - 3}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
