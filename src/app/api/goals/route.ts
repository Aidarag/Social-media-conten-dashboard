import { NextResponse } from "next/server";
import {
  listGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  listSnapshots,
  listPostMetrics,
  listIdeas,
  listAccounts,
} from "@/lib/db";
import { computeAccountPeriodSummary } from "@/lib/analytics";
import type { PeriodDays } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const goals = listGoals();
  const accounts = listAccounts();
  const snapshots = listSnapshots();
  const posts = listPostMetrics();
  const ideas = listIdeas();
  const refDate = new Date().toISOString().slice(0, 10);

  const enriched = goals.map((goal) => {
    const account = accounts.find((a) => a.id === goal.accountId);
    if (!account) return goal;
    const summary = computeAccountPeriodSummary({
      account,
      snapshots,
      posts,
      ideas,
      goals,
      periodDays: 30 as PeriodDays,
      referenceDate: refDate,
    });
    const accPosts = posts.filter((p) => p.accountId === account.id);

    let liveValue: number | null = goal.currentValue;
    if (goal.metricType === "followers") {
      liveValue = summary.latestFollowers;
    } else if (goal.metricType === "engagement_rate") {
      liveValue = summary.engagementRate !== null ? Number(summary.engagementRate.toFixed(1)) : null;
    } else if (goal.metricType === "posting_consistency") {
      liveValue = summary.consistency.ratioPct;
    } else if (goal.metricType === "posts_per_week" && summary.postsPublished !== null) {
      liveValue = Math.round((summary.postsPublished / 30) * 7 * 10) / 10;
    } else if (goal.metricType === "avg_views" || goal.metricType === "views") {
      const vols = accPosts
        .map((p) => (account.platform === "instagram" ? p.reach : p.views))
        .filter((v): v is number => v !== null);
      if (vols.length > 0) liveValue = Math.round(vols.reduce((a, b) => a + b, 0) / vols.length);
    } else if (goal.metricType === "avg_likes") {
      const likes = accPosts.map((p) => p.likes).filter((v): v is number => v !== null);
      if (likes.length > 0) liveValue = Math.round(likes.reduce((a, b) => a + b, 0) / likes.length);
    } else if (goal.metricType === "watch_time") {
      const wt = accPosts.map((p) => p.avgWatchTimeSec).filter((v): v is number => v !== null);
      if (wt.length > 0) liveValue = Number((wt.reduce((a, b) => a + b, 0) / wt.length).toFixed(1));
    } else if (goal.metricType === "retention") {
      const comp = accPosts.map((p) => p.completionRate).filter((v): v is number => v !== null);
      if (comp.length > 0) liveValue = Math.round(comp.reduce((a, b) => a + b, 0) / comp.length);
    }

    return { ...goal, currentValue: liveValue ?? goal.currentValue };
  });

  return NextResponse.json(enriched);
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.title?.trim() || !body.accountId || !body.metricType) {
    return NextResponse.json({ error: "title, accountId, metricType required" }, { status: 400 });
  }
  return NextResponse.json(createGoal(body), { status: 201 });
}

export async function PATCH(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const body = await req.json();
  const updated = updateGoal(id, body);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const ok = deleteGoal(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
