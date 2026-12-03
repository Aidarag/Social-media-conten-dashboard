import { NextResponse } from "next/server";
import {
  listAccounts, listPostMetrics, listSnapshots, listGoals, listIdeas,
} from "@/lib/db";
import {
  computeAccountPeriodSummary, buildViewsTrend,
  computeBestDayAnalysis, computeHashtagInsights,
} from "@/lib/analytics";
import type { PeriodDays } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const accountId = searchParams.get("accountId") ?? "all";
  const period = (Number(searchParams.get("period") ?? "30") || 30) as PeriodDays;
  const refDate = searchParams.get("ref") ?? new Date().toISOString().slice(0, 10);

  const accounts = listAccounts();
  const snapshots = listSnapshots();
  const posts = listPostMetrics();
  const ideas = listIdeas();
  const goals = listGoals();

  const filteredAccounts = accountId === "all"
    ? accounts
    : accounts.filter((a) => a.id === accountId);

  const summaries = filteredAccounts.map((account) =>
    computeAccountPeriodSummary({ account, snapshots, posts, ideas, goals, periodDays: period, referenceDate: refDate })
  );

  const filteredPosts = accountId === "all"
    ? posts
    : posts.filter((p) => p.accountId === accountId);

  const trendPoints = filteredAccounts.flatMap((acc) =>
    buildViewsTrend({ snapshots, accountId: acc.id, periodDays: period, referenceDate: refDate })
  );

  // Merge trend points by date for multi-account
  const trendByDate = new Map<string, { views: number | null; reach: number | null }>();
  for (const pt of trendPoints) {
    const ex = trendByDate.get(pt.date) ?? { views: null, reach: null };
    if (pt.views !== null) ex.views = (ex.views ?? 0) + pt.views;
    if (pt.reach !== null) ex.reach = (ex.reach ?? 0) + pt.reach;
    trendByDate.set(pt.date, ex);
  }
  const trend = Array.from(trendByDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }));

  const topPosts = filteredPosts
    .filter((p) => p.publishedDate >= new Date(new Date().getTime() - period * 86400000).toISOString().slice(0, 10))
    .sort((a, b) => (b.views ?? b.reach ?? 0) - (a.views ?? a.reach ?? 0))
    .slice(0, 10);

  const bestDay = computeBestDayAnalysis(filteredPosts);
  const hashtagInsights = computeHashtagInsights(filteredPosts).slice(0, 20);

  return NextResponse.json({ accounts, summaries, trend, topPosts, bestDay, hashtagInsights, period, refDate });
}
