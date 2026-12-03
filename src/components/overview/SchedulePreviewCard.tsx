"use client";

import Link from "next/link";
import { ArrowUpRight, Calendar, Clock } from "lucide-react";
import type { Platform } from "@/lib/types";

export interface UpcomingPublicationItem {
  id: string;
  ideaId: string;
  ideaTitle: string;
  accountId: string;
  accountName: string;
  platform: Platform;
  scheduledDate: string | null;
  scheduledTime: string | null;
  status: string;
}

interface Props {
  upcoming: UpcomingPublicationItem[];
  readyCount: number;
}

const PLATFORM_PILL: Record<Platform, { bg: string; color: string; label: string }> = {
  instagram: { bg: "#dcfce7", color: "#15803d", label: "Instagram" },
  tiktok: { bg: "#fae8ff", color: "#86198f", label: "TikTok" },
  linkedin: { bg: "#dbeafe", color: "#1d4ed8", label: "LinkedIn" },
};

export function SchedulePreviewCard({ upcoming, readyCount }: Props) {
  return (
    <div className="glass-card rounded-[26px] p-5 flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold" style={{ color: "#111317" }}>
            Upcoming Schedule
          </h2>
          <Link
            href="/planner?view=calendar"
            className="btn-press inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold"
            style={{ background: "#111317", color: "#ffffff" }}
          >
            Full Schedule <ArrowUpRight size={12} />
          </Link>
        </div>

        {/* Two compact top KPIs matching Tessera's center card top row */}
        <div className="grid grid-cols-2 gap-3 pb-3.5 mb-3.5" style={{ borderBottom: "1px solid #eceef2" }}>
          <div>
            <p className="text-[11px]" style={{ color: "#7c8492" }}>Scheduled</p>
            <p className="font-mono-num text-2xl font-bold leading-tight mt-0.5" style={{ color: "#111317" }}>
              {upcoming.length}
            </p>
          </div>
          <div>
            <p className="text-[11px]" style={{ color: "#7c8492" }}>Ready to schedule</p>
            <p className="font-mono-num text-2xl font-bold leading-tight mt-0.5" style={{ color: "#111317" }}>
              {readyCount}
            </p>
          </div>
        </div>

        {/* Upcoming Publications List */}
        {upcoming.length === 0 ? (
          <div className="py-8 text-center">
            <Calendar size={20} className="mx-auto mb-2" style={{ color: "#9ca3af" }} />
            <p className="text-xs font-medium" style={{ color: "#4b525e" }}>
              No upcoming posts scheduled
            </p>
            <Link
              href="/planner?view=calendar"
              className="inline-block mt-2 text-xs font-semibold"
              style={{ color: "#2563eb" }}
            >
              Open Schedule →
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {upcoming.slice(0, 4).map((pub) => {
              const badge = PLATFORM_PILL[pub.platform] ?? PLATFORM_PILL.tiktok;
              return (
                <Link
                  key={pub.id}
                  href={`/planner?idea=${pub.ideaId}`}
                  className="block rounded-2xl p-2.5 transition-colors hover:bg-gray-50/90"
                  style={{ background: "rgba(248, 249, 251, 0.85)", border: "1px solid #eef0f4" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold truncate" style={{ color: "#111317" }}>
                      {pub.ideaTitle}
                    </p>
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 capitalize"
                      style={{ background: "#f3f4f6", color: "#374151" }}
                    >
                      {pub.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ background: badge.bg, color: badge.color }}
                    >
                      {pub.accountName}
                    </span>
                    {pub.scheduledDate && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-mono-num" style={{ color: "#6b7280" }}>
                        <Clock size={10} />
                        {new Date(pub.scheduledDate + "T00:00:00").toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                        {pub.scheduledTime ? ` · ${pub.scheduledTime}` : ""}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
