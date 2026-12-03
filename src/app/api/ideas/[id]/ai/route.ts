import { NextResponse } from "next/server";
import { getIdea, updateIdea, listAccounts, listPostMetrics, listSnapshots, listGoals } from "@/lib/db";
import { buildLocalAIRecommendation, computeAccountPeriodSummary } from "@/lib/analytics";
import type { PeriodDays } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const idea = getIdea(id);
  if (!idea) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const accounts = listAccounts();
  const posts = listPostMetrics();
  const snapshots = listSnapshots();
  const goals = listGoals();
  const refDate = new Date().toISOString().slice(0, 10);
  const period = 30 as PeriodDays;

  const summaries = accounts.map((account) =>
    computeAccountPeriodSummary({ account, snapshots, posts, ideas: [idea], goals, periodDays: period, referenceDate: refDate })
  );

  // Try LLM if key available
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    try {
      const prompt = buildGeminiPrompt(idea, accounts, summaries);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.6, maxOutputTokens: 800 },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const rec = parseGeminiResponse(text, accounts, summaries);
        if (rec) {
          const updated = updateIdea(id, { aiRecommendation: rec });
          return NextResponse.json({ recommendation: rec, idea: updated });
        }
      }
    } catch {}
  }

  // Fallback: local rule-based strategist (always transparent)
  const rec = buildLocalAIRecommendation({
    title: idea.title,
    description: idea.description,
    audience: idea.audience,
    intendedMessage: idea.intendedMessage,
    format: idea.format,
    notes: idea.notes,
    accounts,
    summaries,
    posts,
  });

  const updated = updateIdea(id, { aiRecommendation: rec });
  return NextResponse.json({ recommendation: rec, idea: updated });
}

function buildGeminiPrompt(idea: any, accounts: any[], summaries: any[]): string {
  const accContext = accounts.map((a: any) => {
    const s = summaries.find((s: any) => s.accountId === a.id);
    return `- ${a.name} (${a.platform}, ${a.handle}): ${a.purpose}${s?.totalViews ? `, ~${s.totalViews.toLocaleString()} views/30d` : ""}${s?.engagementRate ? `, ${s.engagementRate.toFixed(1)}% engagement` : ""}`;
  }).join("\n");

  return `You are a thoughtful social media strategist for a creator with 5 accounts. Reply ONLY with valid JSON matching this schema:
{
  "summary": "1-sentence core angle of this idea",
  "recommendedAccounts": [
    {"accountId": "...", "accountName": "...", "fitScore": 0-100, "dataEvidence": "...", "editorialFit": "..."}
  ],
  "suggestedFormat": "...",
  "nextSteps": ["step1", "step2", "step3"],
  "limitationsNote": "..."
}

IDEA:
Title: ${idea.title}
Description: ${idea.description}
Audience: ${idea.audience}
Message: ${idea.intendedMessage}
Format hint: ${idea.format}
Notes: ${idea.notes}

ACCOUNTS (sorted by fit):
${accContext}

Rules:
- Recommend 1-2 accounts max
- Explicitly label what is data-backed vs editorial
- Never fabricate metrics
- Keep nextSteps actionable`;
}

function parseGeminiResponse(text: string, accounts: any[], summaries: any[]): any | null {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]);
    if (!parsed.summary || !parsed.recommendedAccounts) return null;
    return {
      generatedAt: new Date().toISOString(),
      provider: "gemini",
      ...parsed,
      status: "pending",
    };
  } catch {
    return null;
  }
}
