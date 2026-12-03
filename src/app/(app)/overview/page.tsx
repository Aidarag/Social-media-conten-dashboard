"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { PlatformCards } from "@/components/overview/PlatformCards";
import { AudienceMapCard } from "@/components/overview/AudienceMapCard";
import { IdeasDonutCard } from "@/components/overview/IdeasDonutCard";
import { SchedulePreviewCard, type UpcomingPublicationItem } from "@/components/overview/SchedulePreviewCard";
import { AskImflowCard } from "@/components/overview/AskImflowCard";
import { QuickCaptureModal } from "@/components/QuickCaptureModal";
import { Spinner } from "@/components/ui/Spinner";
import { AlertCircle, Clock } from "lucide-react";
import type { Account, Idea } from "@/lib/types";
import type { AccountPeriodSummary } from "@/lib/analytics";

interface OverviewData {
  accounts: Account[];
  summaries: AccountPeriodSummary[];
  upcomingPublications: UpcomingPublicationItem[];
  activeDaysByAccount: Record<string, { activeCount: number; days: boolean[] }>;
  ideaStatusCounts: Record<string, number>;
}

function getDynamicGreeting(now: Date, name: string): string {
  const h = now.getHours();
  if (h < 12) return `Good morning, ${name}.`;
  if (h < 18) return `Good afternoon, ${name}.`;
  return `Good evening, ${name}.`;
}

function formatCountdown(targetDate: string | null, targetTime: string | null, nowMs: number): string {
  if (!targetDate) return "No upcoming posts";
  const timePart = targetTime && /^\d{2}:\d{2}/.test(targetTime) ? targetTime : "12:00";
  const targetMs = new Date(`${targetDate}T${timePart}:00`).getTime();
  if (Number.isNaN(targetMs)) return "No upcoming posts";

  const diffMin = Math.round((targetMs - nowMs) / 60000);
  if (diffMin <= 0) return "Next post due now";

  const days = Math.floor(diffMin / 1440);
  const hours = Math.floor((diffMin % 1440) / 60);
  const mins = diffMin % 60;

  if (days > 0) return `Next post in ${days}d ${hours}h`;
  if (hours > 0) return `Next post in ${hours}h ${mins}m`;
  return `Next post in ${mins}m`;
}

export default function OverviewPage() {
  const { settings, refreshShell } = useWorkspace();
  const [data, setData] = useState<OverviewData | null>(null);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  // Keep greeting & live countdown accurate every 30s
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ovRes, ideasRes] = await Promise.all([
        fetch("/api/overview?period=30"),
        fetch("/api/ideas"),
      ]);
      if (!ovRes.ok) throw new Error("Failed to load overview");
      const [ovJson, ideasJson] = await Promise.all([ovRes.json(), ideasRes.json()]);
      setData({
        accounts: ovJson.accounts ?? [],
        summaries: ovJson.summaries ?? [],
        upcomingPublications: ovJson.upcomingPublications ?? [],
        activeDaysByAccount: ovJson.activeDaysByAccount ?? {},
        ideaStatusCounts: ovJson.ideaStatusCounts ?? {},
      });
      setIdeas(Array.isArray(ideasJson) ? ideasJson : []);
    } catch {
      setError("Could not load overview data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const ownerName = settings?.ownerName || "Im";
  const greeting = getDynamicGreeting(now, ownerName);

  // Pick the nearest chronological future scheduled publication (or earliest scheduled)
  const nextUpcoming = useMemo(() => {
    const list = data?.upcomingPublications ?? [];
    if (list.length === 0) return null;
    const nowMs = now.getTime();
    const future = list.find((p) => {
      if (!p.scheduledDate) return false;
      const t = p.scheduledTime && /^\d{2}:\d{2}/.test(p.scheduledTime) ? p.scheduledTime : "12:00";
      return new Date(`${p.scheduledDate}T${t}:00`).getTime() >= nowMs;
    });
    return future ?? list[0];
  }, [data, now]);

  const countdownLabel = nextUpcoming
    ? formatCountdown(nextUpcoming.scheduledDate, nextUpcoming.scheduledTime, now.getTime())
    : "No upcoming posts";

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-28">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-7 pb-10 pt-2 max-w-[1340px] mx-auto space-y-5">
      {error && (
        <div className="rounded-2xl p-4 flex items-center gap-2 text-sm" style={{ background: "var(--rose-50)", color: "var(--rose-700)" }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {data && (
        <>
          {/* TOP ROW: Greeting + Live Countdown + Dotted World Map on left | 3 Platform Cards on right */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between pt-1">
              <div>
                <h1 className="text-3xl sm:text-[34px] font-bold tracking-tight leading-tight" style={{ color: "#111317" }}>
                  {greeting}
                </h1>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  {nextUpcoming ? (
                    <Link
                      href={`/planner?idea=${nextUpcoming.ideaId}`}
                      className="btn-press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium"
                      style={{
                        background: "rgba(255, 255, 255, 0.88)",
                        border: "1px solid rgba(255,255,255,0.95)",
                        color: "#111317",
                        boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
                      }}
                    >
                      <Clock size={12} style={{ color: "#4b525e" }} />
                      <span className="font-mono-num">{countdownLabel}</span>
                    </Link>
                  ) : (
                    <Link
                      href="/planner?view=calendar"
                      className="btn-press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium"
                      style={{
                        background: "rgba(255, 255, 255, 0.85)",
                        border: "1px solid rgba(255,255,255,0.95)",
                        color: "#4b525e",
                      }}
                    >
                      <Clock size={12} />
                      <span>No upcoming posts</span>
                    </Link>
                  )}
                </div>
              </div>

              {/* Dotted World Map Widget */}
              <AudienceMapCard />
            </div>

            {/* 3 Colorful Gradient Platform Cards (Instagram, TikTok, LinkedIn) */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <PlatformCards
                accounts={data.accounts}
                summaries={data.summaries}
                activeDaysByAccount={data.activeDaysByAccount}
                onAccountAdded={() => {
                  fetchAll();
                  refreshShell();
                }}
              />
            </div>
          </section>

          {/* BOTTOM ROW: My Ideas Donut | Upcoming Schedule | Ask Imflow */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-4">
              <IdeasDonutCard
                accounts={data.accounts}
                ideas={ideas}
                onQuickAdd={() => setQuickAddOpen(true)}
              />
            </div>

            <div className="lg:col-span-4">
              <SchedulePreviewCard
                upcoming={data.upcomingPublications}
                readyCount={data.ideaStatusCounts.ready ?? 0}
              />
            </div>

            <div className="lg:col-span-4">
              <AskImflowCard
                accounts={data.accounts}
                upcoming={data.upcomingPublications}
                readyCount={data.ideaStatusCounts.ready ?? 0}
              />
            </div>
          </section>

          {/* Quick Add Idea Modal triggered by '+' inside My Ideas donut */}
          <QuickCaptureModal
            accounts={data.accounts}
            triggerVariant="none"
            externalOpen={quickAddOpen}
            onExternalClose={() => setQuickAddOpen(false)}
            onCreated={(created) => {
              setIdeas((prev) => [created, ...prev]);
              fetchAll();
              refreshShell();
            }}
          />
        </>
      )}
    </div>
  );
}
