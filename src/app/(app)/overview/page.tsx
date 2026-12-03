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
  ideaStatusCounts: Record<string, number>;
}

export default function OverviewPage() {
  const { refreshShell } = useWorkspace();
  const [data, setData] = useState<OverviewData | null>(null);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quickAddOpen, setQuickAddOpen] = useState(false);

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

  const conciseSummary = useMemo(() => {
    if (!data) return "";
    const scheduled = data.upcomingPublications.length;
    const ready = data.ideaStatusCounts.ready ?? 0;
    const growing = data.summaries.filter((s) => s.followerGrowth.direction === "up").length;
    return `${growing} of ${data.accounts.length} accounts growing · ${scheduled} upcoming scheduled · ${ready} ready to schedule`;
  }, [data]);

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
          {/* TOP ROW (Tessera exact 2-zone composition: Greeting + Map on left, 3 colorful gradient platform cards on right) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Top-Left: Greeting + Supporting Info + Where My Audience Is Map */}
            <div className="lg:col-span-5 flex flex-col justify-between pt-1">
              <div>
                <h1 className="text-3xl sm:text-[34px] font-bold tracking-tight leading-tight" style={{ color: "#111317" }}>
                  Good morning, Im.
                </h1>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium"
                    style={{
                      background: "rgba(255, 255, 255, 0.85)",
                      border: "1px solid rgba(255,255,255,0.95)",
                      color: "#4b525e",
                    }}
                  >
                    <Clock size={11} />
                    {data.upcomingPublications.length > 0
                      ? `Next post ${data.upcomingPublications[0].scheduledDate}`
                      : "No post scheduled yet"}
                  </span>

                  <Link
                    href="/planner"
                    className="btn-press inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-semibold text-white"
                    style={{ background: "#111317" }}
                  >
                    Open planner
                  </Link>
                </div>

                <p className="mt-3 text-xs flex items-center gap-1.5" style={{ color: "#4b525e" }}>
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "#16a34a" }} />
                  <span>{conciseSummary}</span>
                </p>
              </div>

              {/* Geographic Map Widget */}
              <AudienceMapCard />
            </div>

            {/* Top-Right: 3 Colorful Gradient Platform Cards (Instagram, TikTok, LinkedIn) */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <PlatformCards accounts={data.accounts} summaries={data.summaries} />
            </div>
          </section>

          {/* BOTTOM ROW (Tessera exact 3-column composition: My Ideas Donut | Upcoming Schedule | Ask Imflow) */}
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
              <AskImflowCard />
            </div>
          </section>

          {/* Controlled Quick Add Idea Modal triggered by '+' inside My Ideas donut */}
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
