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

  // Upcoming scheduled publications (joined with idea title & account)
  const upcomingPublications = publications
    .filter((p) => p.scheduledDate && p.status !== "published")
    .sort((a, b) => (a.scheduledDate ?? "").localeCompare(b.scheduledDate ?? ""))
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
    activeStories: activeStories.slice(0, 3),
    goals,
    strategy,
    settings,
    refDate,
    period,
  });
}
