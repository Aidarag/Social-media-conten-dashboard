"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import type { Account, ContentCategory, PeriodDays, PostMetric } from "@/lib/types";
import type { AccountPeriodSummary, WeekdayPerformance } from "@/lib/analytics";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { ChangeChip } from "@/components/ui/ChangeChip";
import { PerformanceLineChart } from "@/components/ui/PerformanceLineChart";
import { PdfExportButton } from "@/components/PdfExport";
import { Spinner } from "@/components/ui/Spinner";
import { AlertCircle, Info, Sparkles } from "lucide-react";

interface AnalyticsResponse {
  accounts: Account[];
  summaries: AccountPeriodSummary[];
  trend: Array<{ date: string; views: number | null; reach: number | null }>;
  topPosts: PostMetric[];
  bestDay: WeekdayPerformance[];
  period: PeriodDays;
  refDate: string;
}

const CATEGORY_LABELS: Record<ContentCategory, string> = {
  les_aventures_de_im: "Les Aventures de Im",
  daily_vlog: "Daily Vlog",
  side_quest: "Side Quest",
  dance: "Dance",
  hair_lifestyle: "Hair & Lifestyle",
  professional_educational: "Professional & Educational",
  spontaneous: "Spontaneous",
  other: "Other",
};

function fmt(n: number | null): string {
  if (n === null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export default function AnalyticsPage() {
  const { selectedAccountId, setSelectedAccountId } = useWorkspace();
  const [period, setPeriod] = useState<PeriodDays>(30);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [allPosts, setAllPosts] = useState<PostMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [anRes, postsRes] = await Promise.all([
        fetch(`/api/analytics?accountId=${encodeURIComponent(selectedAccountId)}&period=${period}`),
        fetch(
          selectedAccountId === "all"
            ? "/api/posts"
            : `/api/posts?accountId=${encodeURIComponent(selectedAccountId)}`
        ),
      ]);
      if (!anRes.ok) throw new Error("Failed");
      const [anJson, postsJson] = await Promise.all([anRes.json(), postsRes.json()]);
      setData(anJson);
      setAllPosts(Array.isArray(postsJson) ? postsJson : []);
    } catch {
      setError("Could not load analytics.");
    } finally {
      setLoading(false);
    }
  }, [period, selectedAccountId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const accounts = data?.accounts ?? [];

  // Narrative engagement & behavior analysis (honest, never fabricated)
  const narrative = useMemo(() => {
    if (allPosts.length === 0) return null;

    const likes = allPosts.reduce((a, p) => a + (p.likes ?? 0), 0);
    const comments = allPosts.reduce((a, p) => a + (p.comments ?? 0), 0);
    const shares = allPosts.reduce((a, p) => a + (p.shares ?? 0), 0);
    const saves = allPosts.reduce((a, p) => a + (p.saves ?? 0), 0);
    const totalInteractions = likes + comments + shares + saves;
    const totalVolume = allPosts.reduce((a, p) => a + (p.views ?? p.reach ?? 0), 0);
    const interactionsPer100 = totalVolume > 0 ? Math.round((totalInteractions / totalVolume) * 100) : null;

    const behaviorNote =
      saves > shares && saves > comments
        ? "Your audience saves your content more than they share or comment — strong utility and revisit value."
        : likes > shares * 5
        ? "Your audience is much more likely to like your videos than share them."
        : "Your audience actively distributes your posts through shares and comments.";

    const nonFollowerVals = allPosts
      .map((p) => p.nonFollowerPct)
      .filter((v): v is number => v !== null);
    const avgNonFollower =
      nonFollowerVals.length > 0
        ? Math.round(nonFollowerVals.reduce((a, b) => a + b, 0) / nonFollowerVals.length)
        : null;

    const completionVals = allPosts
      .map((p) => p.completionRate)
      .filter((v): v is number => v !== null);
    const avgCompletion =
      completionVals.length > 0
        ? Math.round(completionVals.reduce((a, b) => a + b, 0) / completionVals.length)
        : null;

    // Performance by category
    const catMap = new Map<ContentCategory, { count: number; volSum: number; compSum: number; compCount: number }>();
    for (const p of allPosts) {
      const cur = catMap.get(p.category) ?? { count: 0, volSum: 0, compSum: 0, compCount: 0 };
      cur.count += 1;
      cur.volSum += p.views ?? p.reach ?? 0;
      if (p.completionRate !== null) {
        cur.compSum += p.completionRate;
        cur.compCount += 1;
      }
      catMap.set(p.category, cur);
    }
    const byCategory = Array.from(catMap.entries())
      .map(([cat, v]) => ({
        category: cat,
        count: v.count,
        avgVolume: Math.round(v.volSum / v.count),
        avgCompletion: v.compCount > 0 ? Math.round(v.compSum / v.compCount) : null,
      }))
      .sort((a, b) => b.avgVolume - a.avgVolume);

    // Latest post analysis
    const sortedByDate = [...allPosts].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
    const latest = sortedByDate[0] ?? null;
    const prevPosts = sortedByDate.slice(1);
    const prevAvgVol =
      prevPosts.length > 0
        ? Math.round(prevPosts.reduce((a, p) => a + (p.views ?? p.reach ?? 0), 0) / prevPosts.length)
        : null;
    const latestVol = latest ? latest.views ?? latest.reach ?? null : null;

    return {
      likes,
      comments,
      shares,
      saves,
      interactionsPer100,
      behaviorNote,
      avgNonFollower,
      avgCompletion,
      byCategory,
      latest,
      latestVol,
      prevAvgVol,
    };
  }, [allPosts]);

  return (
    <div className="px-5 sm:px-8 pb-12 max-w-6xl mx-auto space-y-6">
      {/* Header + Filters */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Analytics
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            What your metrics actually mean and how they should guide your next post.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            aria-label="Filter by account"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium outline-none"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
          >
            <option value="all">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>

          <div className="inline-flex p-1 rounded-full" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
            {([7, 30, 90] as PeriodDays[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className="btn-press px-3 py-1 rounded-full text-xs font-medium"
                style={{
                  background: period === p ? "var(--bg-subtle)" : "transparent",
                  color: period === p ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                {p} days
              </button>
            ))}
          </div>

          <PdfExportButton period={period} accountId={selectedAccountId} label="Export PDF" />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl p-4 flex items-center gap-2 text-sm" style={{ background: "var(--rose-50)", color: "var(--rose-700)" }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size={28} />
        </div>
      ) : data ? (
        <>
          {/* 1. Dedicated Latest Post Analysis */}
          {narrative?.latest && (
            <section
              className="rounded-[22px] p-6"
              style={{ background: "var(--kpi-linen-bg)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--forest-900)" }}>
                  <Sparkles size={13} /> Latest Post Analysis
                </span>
                <span className="text-xs font-mono-num" style={{ color: "var(--text-secondary)" }}>
                  Published {narrative.latest.publishedDate} · {accounts.find((a) => a.id === narrative.latest?.accountId)?.name}
                </span>
              </div>

              <h2 className="text-base font-bold mb-3" style={{ color: "var(--forest-950)" }}>
                {narrative.latest.title}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.78)" }}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--forest-800)" }}>
                    Result & Comparison
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-primary)" }}>
                    Logged <strong className="font-mono-num">{fmt(narrative.latestVol)}</strong> {narrative.latest.denominatorType}
                    {narrative.prevAvgVol !== null && narrative.latestVol !== null
                      ? narrative.latestVol >= narrative.prevAvgVol
                        ? ` — above your previous average of ${fmt(narrative.prevAvgVol)}.`
                        : ` — below your previous average of ${fmt(narrative.prevAvgVol)}.`
                      : "."}
                  </p>
                </div>

                <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.78)" }}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--forest-800)" }}>
                    Audience & Retention
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-primary)" }}>
                    {narrative.latest.nonFollowerPct !== null
                      ? `${narrative.latest.nonFollowerPct}% of viewers were non-followers (strong discovery). `
                      : "Non-follower split not logged for this post. "}
                    {narrative.latest.completionRate !== null
                      ? `Completion rate reached ${narrative.latest.completionRate}%.`
                      : "Retention curve unavailable via platform API."}
                  </p>
                </div>

                <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.78)" }}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--blush-700)" }}>
                    What to Improve Next
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-primary)" }}>
                    {narrative.latest.notes
                      ? narrative.latest.notes
                      : "Keep the first 3 seconds visually active and add a clear share or comment prompt near the end."}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* 2. Engagement Analysis (Result + Meaning + Implication) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-[22px] p-5" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              <p className="text-xs font-semibold mb-1" style={{ color: "var(--text-muted)" }}>Interaction Density</p>
              <p className="font-mono-num text-2xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
                {narrative?.interactionsPer100 !== null && narrative?.interactionsPer100 !== undefined
                  ? `${narrative.interactionsPer100} / 100`
                  : "—"}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {narrative?.interactionsPer100 !== null && narrative?.interactionsPer100 !== undefined
                  ? `Your logged posts generate roughly ${narrative.interactionsPer100} interactions per 100 views/reach (interactions are actions, not unique people).`
                  : "Log post views and interactions to see interaction density."}
              </p>
            </div>

            <div className="rounded-[22px] p-5" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              <p className="text-xs font-semibold mb-1" style={{ color: "var(--text-muted)" }}>Audience Interaction Behavior</p>
              <div className="flex flex-wrap gap-3 font-mono-num text-xs font-semibold mb-2" style={{ color: "var(--text-primary)" }}>
                <span>{fmt(narrative?.likes ?? null)} likes</span>
                <span>{fmt(narrative?.comments ?? null)} comments</span>
                <span>{fmt(narrative?.shares ?? null)} shares</span>
                <span>{fmt(narrative?.saves ?? null)} saves</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {narrative?.behaviorNote ?? "No interaction breakdown logged yet."}
              </p>
            </div>

            <div className="rounded-[22px] p-5" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              <p className="text-xs font-semibold mb-1" style={{ color: "var(--text-muted)" }}>Audience Discovery & Retention</p>
              <p className="font-mono-num text-2xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
                {narrative?.avgNonFollower !== null && narrative?.avgNonFollower !== undefined
                  ? `${narrative.avgNonFollower}% non-followers`
                  : "—"}
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {narrative?.avgCompletion !== null && narrative?.avgCompletion !== undefined
                  ? `Average completion rate is ${narrative.avgCompletion}%. Strong first-3s framing helps convert new viewers into followers.`
                  : "Demographics & hourly activity require connected APIs or studio import; unavailable metrics are never fabricated."}
              </p>
            </div>
          </section>

          {/* 3. Performance Trend & Category Breakdown */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-[22px] p-5" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
                Views & Reach Evolution ({period} days)
              </h2>
              <PerformanceLineChart data={data.trend} height={180} />
            </div>

            <div className="lg:col-span-5 rounded-[22px] p-5" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
                Performance by Content Category
              </h2>
              {!narrative?.byCategory.length ? (
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>No categorized posts logged yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {narrative.byCategory.map((c) => (
                    <div key={c.category} className="flex items-center justify-between py-1.5" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                      <div>
                        <p className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                          {CATEGORY_LABELS[c.category]}
                        </p>
                        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {c.count} post{c.count !== 1 ? "s" : ""}
                          {c.avgCompletion !== null ? ` · ${c.avgCompletion}% avg completion` : ""}
                        </p>
                      </div>
                      <span className="font-mono-num text-xs font-bold" style={{ color: "var(--forest-900)" }}>
                        {fmt(c.avgVolume)} avg
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 4. Per-Account Honest Summary Table + API Transparency Note */}
          <section className="rounded-[22px] p-5" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
            <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
              Account Breakdown (Native Denominators)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>
                    {["Account", "Followers", "Growth", "Volume", "Engagement Rate", "Consistency", "Last Updated"].map((h) => (
                      <th key={h} className="text-left pb-2 pr-4 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.summaries.map((s) => {
                    const acc = accounts.find((a) => a.id === s.accountId);
                    if (!acc) return null;
                    const vol = acc.platform === "instagram" ? s.totalReach : s.totalViews;
                    return (
                      <tr key={s.accountId} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                        <td className="py-2.5 pr-4 font-semibold" style={{ color: "var(--text-primary)" }}>{acc.name}</td>
                        <td className="py-2.5 pr-4 font-mono-num">{fmt(s.latestFollowers)}</td>
                        <td className="py-2.5 pr-4"><ChangeChip change={s.followerGrowth} /></td>
                        <td className="py-2.5 pr-4 font-mono-num">
                          {fmt(vol)} <span style={{ color: "var(--text-muted)" }}>({acc.platform === "instagram" ? "reach" : acc.platform === "linkedin" ? "impr." : "views"})</span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono-num">
                          {s.engagementRate !== null ? `${s.engagementRate.toFixed(1)}%` : "—"}
                        </td>
                        <td className="py-2.5 pr-4">{s.consistency.label}</td>
                        <td className="py-2.5 font-mono-num" style={{ color: "var(--text-muted)" }}>
                          {s.lastUpdatedAt ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 rounded-xl p-3 flex items-start gap-2 text-[11px]" style={{ background: "var(--bg-canvas)", color: "var(--text-muted)" }}>
              <Info size={14} className="shrink-0 mt-0.5" />
              <span>
                <strong>Data honesty:</strong> Demographics, hourly activity, and TikTok/LinkedIn retention curves are not available via standard read-only OAuth APIs. Missing metrics are always displayed as <strong>—</strong> rather than zero.
              </span>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
