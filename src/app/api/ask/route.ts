import { NextResponse } from "next/server";
import { listAccounts, listGoals, listIdeas, listPostMetrics, listPublications } from "@/lib/db";

export const dynamic = "force-dynamic";

// Server-side Ask Imflow endpoint prepared for OpenAI API integration.
// Never exposes API keys to the client and never fabricates AI responses when no key is configured.
export async function POST(req: Request) {
  const { question } = await req.json();
  if (!question?.trim()) {
    return NextResponse.json({ error: "question is required" }, { status: 400 });
  }

  const openAiKey = process.env.OPENAI_API_KEY;
  if (!openAiKey) {
    return NextResponse.json({
      configured: false,
      provider: "none",
      message: "Connect OPENAI_API_KEY in server environment variables to enable Ask Imflow answers.",
    });
  }

  const accounts = listAccounts();
  const ideas = listIdeas();
  const publications = listPublications();
  const posts = listPostMetrics();
  const goals = listGoals();

  const contextSummary = {
    accounts: accounts.map((a) => ({ name: a.name, platform: a.platform, handle: a.handle })),
    totalIdeas: ideas.length,
    upcomingScheduled: publications
      .filter((p) => p.scheduledDate && p.status !== "published")
      .slice(0, 6)
      .map((p) => ({ accountId: p.accountId, date: p.scheduledDate, time: p.scheduledTime, status: p.status })),
    recentPosts: posts.slice(0, 6).map((p) => ({
      title: p.title,
      accountId: p.accountId,
      date: p.publishedDate,
      views: p.views,
      reach: p.reach,
      likes: p.likes,
    })),
    goals: goals.map((g) => ({ title: g.title, current: g.currentValue, target: g.targetValue, deadline: g.deadline })),
  };

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content:
              "You are Ask Imflow, Im's personal social media assistant. Answer concisely using ONLY the provided workspace context. Never fabricate statistics or claim unavailable metrics are zero.",
          },
          {
            role: "user",
            content: `Workspace context:\n${JSON.stringify(contextSummary)}\n\nQuestion: ${question.trim()}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { configured: true, provider: "openai", error: "OpenAI request failed" },
        { status: 502 }
      );
    }

    const data = await res.json();
    const answer = data?.choices?.[0]?.message?.content?.trim() ?? "";
    return NextResponse.json({
      configured: true,
      provider: "openai",
      answer,
    });
  } catch {
    return NextResponse.json(
      { configured: true, provider: "openai", error: "Could not reach OpenAI API" },
      { status: 502 }
    );
  }
}
