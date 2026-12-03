import { NextResponse } from "next/server";
import {
  listAccounts,
  listGoals,
  listIdeas,
  listMonthlyReviews,
  listPostMetrics,
  listSnapshots,
  saveMonthlyReview,
} from "@/lib/db";
import { computeAccountPeriodSummary } from "@/lib/analytics";
import type { GoalMetricType, PeriodDays } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listMonthlyReviews());
}

export async function POST(req: Request) {
  const body = await req.json();
  const action = body.action as "suggest" | "review";

  const accounts = listAccounts();
  const snapshots = listSnapshots();
  const posts = listPostMetrics();
  const ideas = listIdeas();
  const goals = listGoals();
  const refDate = new Date().toISOString().slice(0, 10);
  const nextMonthEnd = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
    .toISOString()
    .slice(0, 10);

  if (action === "suggest") {
    const accountId = body.accountId as string | undefined;
    const targetAccounts = accountId && accountId !== "all"
      ? accounts.filter((a) => a.id === accountId)
      : accounts;

    const suggestions: Array<{
      accountId: string;
      accountName: string;
      metricType: GoalMetricType;
      title: string;
      baselineValue: number;
      targetValue: number;
      deadline: string;
      rationale: string;
    }> = [];

    for (const acc of targetAccounts) {
      const summary = computeAccountPeriodSummary({
        account: acc,
        snapshots,
        posts,
        ideas,
        goals,
        periodDays: 30 as PeriodDays,
        referenceDate: refDate,
      });

      if (summary.latestFollowers !== null) {
        const monthlyGain = summary.followerGrowth.deltaAbs ?? Math.round(summary.latestFollowers * 0.08);
        const realisticGain = Math.max(50, Math.round(monthlyGain * 1.15));
        const target = Math.round((summary.latestFollowers + realisticGain) / 10) * 10;
        suggestions.push({
          accountId: acc.id,
          accountName: acc.name,
          metricType: "followers",
          title: `Reach ${target.toLocaleString()} followers on ${acc.name}`,
          baselineValue: summary.latestFollowers,
          targetValue: target,
          deadline: nextMonthEnd,
          rationale: `Based on ${summary.latestFollowers.toLocaleString()} current followers and recent 30d pace (${summary.followerGrowth.label}).`,
        });
      }

      const accPosts = posts.filter((p) => p.accountId === acc.id);
      const validCompletion = accPosts
        .map((p) => p.completionRate)
        .filter((v): v is number => v !== null);
      if (validCompletion.length > 0) {
        const avgComp = Math.round(validCompletion.reduce((a, b) => a + b, 0) / validCompletion.length);
        const targetComp = Math.min(75, avgComp + 5);
        suggestions.push({
          accountId: acc.id,
          accountName: acc.name,
          metricType: "retention",
          title: `Lift average completion rate to ${targetComp}% on ${acc.name}`,
          baselineValue: avgComp,
          targetValue: targetComp,
          deadline: nextMonthEnd,
          rationale: `Current logged average is ${avgComp}% across ${validCompletion.length} post(s); +5 pts is achievable with tighter 3s hooks.`,
        });
      }
    }

    return NextResponse.json({ suggestions });
  }

  if (action === "review") {
    const month = body.month || refDate.slice(0, 7);
    const accountId = body.accountId || "all";
    const scopedAccounts = accountId === "all" ? accounts : accounts.filter((a) => a.id === accountId);
    const scopedGoals = accountId === "all" ? goals : goals.filter((g) => g.accountId === accountId);

    const achieved: string[] = [];
    const improved: string[] = [];
    const declined: string[] = [];
    const changesToMake: string[] = [];
    const nextGoalsSummary: string[] = [];

    for (const g of scopedGoals) {
      const cur = g.currentValue ?? g.baselineValue;
      const pct = g.targetValue > g.baselineValue
        ? Math.round(((cur - g.baselineValue) / (g.targetValue - g.baselineValue)) * 100)
        : 0;
      if (cur >= g.targetValue) {
        achieved.push(`${g.title} (reached ${cur.toLocaleString()} / ${g.targetValue.toLocaleString()})`);
      } else if (pct >= 50) {
        improved.push(`${g.title} is ${pct}% complete (${(g.targetValue - cur).toLocaleString()} remaining).`);
      } else {
        declined.push(`${g.title} is behind pace at ${pct}% (${cur.toLocaleString()} vs ${g.targetValue.toLocaleString()} target).`);
      }
    }

    for (const acc of scopedAccounts) {
      const s = computeAccountPeriodSummary({
        account: acc,
        snapshots,
        posts,
        ideas,
        goals,
        periodDays: 30 as PeriodDays,
        referenceDate: refDate,
      });
      if (s.followerGrowth.direction === "up") {
        improved.push(`${acc.name} grew followers (${s.followerGrowth.label}).`);
      } else if (s.followerGrowth.direction === "down") {
        declined.push(`${acc.name} follower growth slowed (${s.followerGrowth.label}).`);
      }
      if (s.engagementChange.direction === "up") {
        improved.push(`${acc.name} engagement improved (${s.engagementChange.label}).`);
      } else if (s.engagementChange.direction === "down") {
        declined.push(`${acc.name} engagement dipped (${s.engagementChange.label}).`);
      }
    }

    changesToMake.push(
      "Prioritize formats with the strongest completion and save ratios (scripted episodes & concise dance breakdowns).",
      "Trim slow 3–4s intros on spontaneous videos to reduce early non-follower drop-off."
    );
    nextGoalsSummary.push(
      "Set 1 realistic follower or retention target per active account based on the last 30 days' actual posting cadence.",
      "Keep weekly posting cadence sustainable rather than chasing daily uploads."
    );

    const saved = saveMonthlyReview({
      month,
      accountId,
      achieved: achieved.length > 0 ? achieved : ["No goals reached 100% yet — review pacing and adjust targets if needed."],
      improved: improved.length > 0 ? improved : ["Log at least two snapshots per account to detect month-over-month improvements."],
      declined: declined.length > 0 ? declined : ["No major declines detected in logged metrics."],
      changesToMake,
      nextGoalsSummary,
      generatedAt: new Date().toISOString(),
    });

    return NextResponse.json(saved, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
