import { NextResponse } from "next/server";
import {
  listAccounts,
  listGoals,
  listIdeas,
  listPostMetrics,
  listPublications,
  listSnapshots,
  listStories,
  listStrategyExperiments,
  getSettings,
} from "@/lib/db";
import { computeAccountPeriodSummary, buildViewsTrend } from "@/lib/analytics";
import type { PeriodDays } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const period = (Number(searchParams.get("period") ?? "30") || 30) as PeriodDays;
  const refDate = searchParams.get("ref") ?? new Date().toISOString().slice(0, 10);

  const [accounts, snapshots, posts, ideas, publications, goals, stories, strategy, settings] = [
    listAccounts(),
    listSnapshots(),
    listPostMetrics(),
    listIdeas(),
    listPublications(),
    listGoals(),
    listStories(),
    listStrategyExperiments(),
    getSettings(),
  ];

  const summaries = accounts.map((account) =>
    computeAccountPeriodSummary({
      account,
      snapshots,
      posts,
      ideas,
      goals,
      periodDays: period,
      referenceDate: refDate,
    })
  );

  const trendAll = buildViewsTrend({ snapshots, accountId: "all", periodDays: period, referenceDate: refDate });

  const ideaStatusCounts: Record<string, number> = {
    idea: 0,
    in_preparation: 0,
    ready: 0,
    scheduled: 0,
    published: 0,
  };
  for (const idea of ideas) {
    const normalized =
      idea.status === "research" || idea.status === "develop" || idea.status === "produce"
        ? "in_preparation"
        : idea.status;
    if (ideaStatusCounts[normalized] !== undefined) ideaStatusCounts[normalized]++;
  }

  // Upcoming scheduled publications sorted strictly chronologically (date + time)
  const upcomingPublications = publications
    .filter((p) => p.scheduledDate && p.status !== "published")
    .sort((a, b) => {
      const aKey = `${a.scheduledDate ?? ""}T${a.scheduledTime ?? "23:59"}`;
      const bKey = `${b.scheduledDate ?? ""}T${b.scheduledTime ?? "23:59"}`;
      return aKey.localeCompare(bKey);
    })
    .map((p) => {
      const idea = ideas.find((i) => i.id === p.ideaId);
      const account = accounts.find((a) => a.id === p.accountId);
      return {
        ...p,
        ideaTitle: idea?.title ?? "Untitled project",
        accountName: account?.name ?? p.accountId,
        platform: account?.platform ?? "tiktok",
      };
    })
    .slice(0, 10);

  // Real 30-day activity boolean array per account (from logged post_metrics & published publications)
  const refMs = new Date(`${refDate}T12:00:00Z`).getTime();
  const activeDaysByAccount: Record<string, { activeCount: number; days: boolean[] }> = {};
  for (const acc of accounts) {
    const activeDates = new Set<string>();
    for (const pm of posts) {
      if (pm.accountId === acc.id && pm.publishedDate) activeDates.add(pm.publishedDate);
    }
    for (const pub of publications) {
      if (pub.accountId === acc.id && pub.status === "published" && pub.publishedAt) {
        activeDates.add(pub.publishedAt.slice(0, 10));
      }
    }
    const days: boolean[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(refMs - i * 86400000).toISOString().slice(0, 10);
      days.push(activeDates.has(d));
    }
    activeDaysByAccount[acc.id] = {
      activeCount: days.filter(Boolean).length,
      days,
    };
  }

  const upcoming = ideas
    .filter((i) => i.scheduledDate && i.status !== "published")
    .sort((a, b) => (a.scheduledDate ?? "").localeCompare(b.scheduledDate ?? ""))
    .slice(0, 10);

  const activeStories = stories.filter((s) => !s.dismissed && !s.snoozedUntil);

  return NextResponse.json({
    accounts,
    summaries,
    trendAll,
    ideaStatusCounts,
    upcoming,
    upcomingPublications,
    activeDaysByAccount,
    activeStories: activeStories.slice(0, 3),
    goals,
    strategy,
    settings,
    refDate,
    period,
  });
}
