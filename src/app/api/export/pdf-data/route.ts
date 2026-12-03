import { NextResponse } from "next/server";
import {
  listAccounts, listGoals, listPostMetrics, listSnapshots, listIdeas,
} from "@/lib/db";
import { computeAccountPeriodSummary } from "@/lib/analytics";
import type { PeriodDays } from "@/lib/types";

export const dynamic = "force-dynamic";

// Returns structured JSON that the client uses to build a PDF via jsPDF
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const period = (Number(searchParams.get("period") ?? "30") || 30) as PeriodDays;
  const accountId = searchParams.get("accountId") ?? "all";
  const refDate = searchParams.get("ref") ?? new Date().toISOString().slice(0, 10);

  const accounts = listAccounts();
  const snapshots = listSnapshots();
  const posts = listPostMetrics();
  const ideas = listIdeas();
  const goals = listGoals();

  const filteredAccounts = accountId === "all" ? accounts : accounts.filter((a) => a.id === accountId);

  const summaries = filteredAccounts.map((account) =>
    computeAccountPeriodSummary({ account, snapshots, posts, ideas, goals, periodDays: period, referenceDate: refDate })
  );

  const filteredPosts = accountId === "all"
    ? posts.filter((p) => p.publishedDate >= refDate.slice(0, 7))
    : posts.filter((p) => p.accountId === accountId);

  const topPosts = [...filteredPosts]
    .sort((a, b) => (b.views ?? b.reach ?? 0) - (a.views ?? a.reach ?? 0))
    .slice(0, 5);

  const filteredGoals = accountId === "all"
    ? goals
    : goals.filter((g) => g.accountId === accountId);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    period,
    refDate,
    accounts: filteredAccounts,
    summaries,
    topPosts,
    goals: filteredGoals,
    dataLimitationsNote:
      "All metrics reflect manually logged snapshots and post records. Missing values are explicitly shown as — rather than zero. Do not sum followers across accounts as unique audiences. Engagement rates use account-specific denominators; cross-account averages are not shown.",
  });
}
