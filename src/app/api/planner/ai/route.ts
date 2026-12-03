import { NextResponse } from "next/server";
import {
  getIdea,
  updateIdea,
  listAccounts,
  listIdeas,
  listPostMetrics,
  listPublications,
} from "@/lib/db";
import { computeBestDayAnalysis } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json();
  const action = body.action as "chat" | "caption" | "schedule";

  // 1. Ongoing Creative Preparation Chat
  if (action === "chat") {
    const { ideaId, message } = body;
    const idea = getIdea(ideaId);
    if (!idea || !message?.trim()) {
      return NextResponse.json({ error: "ideaId and message required" }, { status: 400 });
    }

    const userMsg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      role: "user" as const,
      content: message.trim(),
      createdAt: new Date().toISOString(),
    };

    const geminiKey = process.env.GEMINI_API_KEY;
    let reply = "";

    if (geminiKey) {
      try {
        const prompt = `You are a thoughtful creative partner helping Im develop a social media piece. Keep Im's authentic voice (French or English matching the prompt). Never be generic.
Project context:
- Title: ${idea.title}
- Raw note: ${idea.rawNote || idea.description}
- Category: ${idea.category}
- Format: ${idea.format || "Flexible"}
- Hook: ${idea.hook || "(not set)"}
- Script/Outline: ${idea.scriptOutline || "(not set)"}
- Recording plan: ${idea.creativeWorkspace.recordingPlan || "(not set)"}

Recent chat:
${idea.creativeWorkspace.chatHistory.slice(-6).map((m) => `${m.role}: ${m.content}`).join("\n")}
user: ${message.trim()}

Respond concisely and practically.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.6, maxOutputTokens: 500 },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
        }
      } catch {
        // fallback below
      }
    }

    if (!reply) {
      const lower = message.toLowerCase();
      const isFr = /\b(je|mon|ma|pour|accroche|script|scène|voix|vidéo|français)\b/i.test(message);
      if (lower.includes("hook") || lower.includes("accroche")) {
        reply = isFr
          ? `3 pistes d'accroche pour « ${idea.title} » :\n1. Directe : « Je ne pensais pas que ça allait changer ma semaine, mais… »\n2. Tension : « Personne ne parle vraiment de ce moment quand… »\n3. Visuelle : Commence par le plan le plus fort pendant 1.5s avant la première phrase.`
          : `3 hook options for "${idea.title}":\n1. Direct tension: "I almost skipped this, until I realized…"\n2. Curiosity gap: "Here is what nobody tells you about…"\n3. Visual-first: Open on the strongest 1.5s clip before saying a word.`;
      } else if (lower.includes("script") || lower.includes("scene") || lower.includes("scène")) {
        reply = isFr
          ? `Proposition de découpage pour « ${idea.title} » :\n• 0–3s : Accroche visuelle + phrase de tension\n• 3–20s : Contexte rapide (qui, où, pourquoi maintenant)\n• 20–45s : 2 à 3 moments clés rythmés (coupes nettes)\n• 45–60s : Conclusion personnelle + question ouverte en commentaire.`
          : `Scene outline for "${idea.title}":\n• 0–3s: Visual hook + tension line\n• 3–20s: Crisp setup (where you are and why it matters)\n• 20–45s: 2–3 paced beats with clean cuts\n• 45–60s: Personal takeaway + natural comment question.`;
      } else {
        reply = isFr
          ? `Pour « ${idea.title} » (${idea.format || idea.category}), concentre-toi sur une seule émotion centrale. Veux-tu que je te propose 3 accroches, un découpage en scènes, ou une note de voix-off ?`
          : `For "${idea.title}" (${idea.format || idea.category}), anchor the piece on one clear tension or feeling. Want me to draft 3 hook options, a scene sequence, or a recording plan?`;
      }
    }

    const assistantMsg = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      role: "assistant" as const,
      content: reply,
      createdAt: new Date().toISOString(),
    };

    const updated = updateIdea(idea.id, {
      creativeWorkspace: {
        ...idea.creativeWorkspace,
        chatHistory: [...idea.creativeWorkspace.chatHistory, userMsg, assistantMsg],
      },
    });

    return NextResponse.json({ message: assistantMsg, idea: updated });
  }

  // 2. Per-Platform Caption Generation / Refinement
  if (action === "caption") {
    const { ideaId, accountId, tone = "authentic", length = "medium", language = "auto", currentCaption = "", instruction = "" } = body;
    const idea = getIdea(ideaId);
    const accounts = listAccounts();
    const account = accounts.find((a) => a.id === accountId);
    if (!idea) return NextResponse.json({ error: "idea not found" }, { status: 404 });

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const prompt = `Write a social media caption for ${account?.name ?? "social media"} (${account?.platform ?? "short video"}).
Idea: ${idea.title}
Context: ${idea.description || idea.rawNote}
Hook: ${idea.hook}
Tone: ${tone} | Length: ${length} | Language: ${language}
${currentCaption ? `Current draft: ${currentCaption}` : ""}
${instruction ? `Refinement request: ${instruction}` : ""}
Return ONLY the caption text (no hashtags, no quotes). Keep Im's personal, grounded voice.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.65, maxOutputTokens: 300 },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const caption = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (caption) return NextResponse.json({ caption, provider: "gemini" });
        }
      } catch {
        // fallback
      }
    }

    const useFr =
      language === "fr" ||
      (language === "auto" && /\b(je|ma|mon|les|des|épisode|pourquoi)\b/i.test(`${idea.title} ${idea.rawNote}`));
    const isLinkedIn = account?.platform === "linkedin";
    let caption = "";

    if (isLinkedIn) {
      caption = useFr
        ? `${idea.hook || idea.title}\n\n${idea.description || idea.rawNote}\n\nEt vous, comment abordez-vous ce sujet dans vos projets ?`
        : `${idea.hook || idea.title}\n\n${idea.description || idea.rawNote}\n\nCurious how others approach this in their own workflow.`;
    } else if (length === "short") {
      caption = useFr
        ? `${idea.hook || idea.title} — dis-moi si tu te reconnais.`
        : `${idea.hook || idea.title} — tell me if you relate.`;
    } else {
      caption = useFr
        ? `${idea.hook || idea.title}\n\n${idea.intendedMessage || idea.description.slice(0, 140)}\n\nTu en penses quoi en commentaire ?`
        : `${idea.hook || idea.title}\n\n${idea.intendedMessage || idea.description.slice(0, 140)}\n\nWhat would you try first?`;
    }

    return NextResponse.json({ caption, provider: "local_rules" });
  }

  // 3. AI Smart Bulk Scheduling Proposal
  if (action === "schedule") {
    const accounts = listAccounts();
    const ideas = listIdeas();
    const posts = listPostMetrics();
    const existingPubs = listPublications();

    const readyIdeas = ideas.filter(
      (i) => i.status === "ready" || i.status === "in_preparation"
    );

    const occupied = new Set(
      existingPubs
        .filter((p) => p.scheduledDate)
        .map((p) => `${p.accountId}:${p.scheduledDate}`)
    );

    const proposals: Array<{
      ideaId: string;
      ideaTitle: string;
      accountId: string;
      accountName: string;
      proposedDate: string;
      proposedTime: string;
      reason: string;
    }> = [];

    const today = new Date();
    const defaultTimes: Record<string, string> = {
      tiktok: "18:30",
      instagram: "19:00",
      linkedin: "09:30",
    };

    for (const idea of readyIdeas.slice(0, 6)) {
      const targetAccIds = idea.accountIds.length > 0 ? idea.accountIds : accounts[0] ? [accounts[0].id] : [];

      for (const accId of targetAccIds) {
        const alreadyScheduled = existingPubs.some(
          (p) => p.ideaId === idea.id && p.accountId === accId && p.scheduledDate
        );
        if (alreadyScheduled) continue;

        const acc = accounts.find((a) => a.id === accId);
        if (!acc) continue;

        const accPosts = posts.filter((p) => p.accountId === accId);
        const bestDays = computeBestDayAnalysis(accPosts)
          .filter((d) => d.sampleSize > 0 && d.avgPrimaryVolume !== null)
          .sort((a, b) => (b.avgPrimaryVolume ?? 0) - (a.avgPrimaryVolume ?? 0));
        const preferredWeekday = bestDays[0]?.weekdayIndex ?? (acc.platform === "linkedin" ? 1 : 3); // 0=Mon..6=Sun

        // Find next open date matching preferred weekday (or next open slot within 14 days)
        let chosenDate = "";
        for (let offset = 1; offset <= 14; offset++) {
          const d = new Date(today.getTime() + offset * 86400000);
          const iso = d.toISOString().slice(0, 10);
          const monIndex = (d.getDay() + 6) % 7;
          if (monIndex === preferredWeekday && !occupied.has(`${accId}:${iso}`)) {
            chosenDate = iso;
            break;
          }
        }
        if (!chosenDate) {
          for (let offset = 1; offset <= 14; offset++) {
            const iso = new Date(today.getTime() + offset * 86400000).toISOString().slice(0, 10);
            if (!occupied.has(`${accId}:${iso}`)) {
              chosenDate = iso;
              break;
            }
          }
        }
        if (!chosenDate) continue;

        occupied.add(`${accId}:${chosenDate}`);
        proposals.push({
          ideaId: idea.id,
          ideaTitle: idea.title,
          accountId: acc.id,
          accountName: acc.name,
          proposedDate: chosenDate,
          proposedTime: defaultTimes[acc.platform] ?? "18:00",
          reason: bestDays[0]
            ? `Aligned with ${bestDays[0].weekdayLabel} (${bestDays[0].sampleSize} past post(s), ${bestDays[0].confidence} confidence) & open calendar slot.`
            : `Open ${acc.platform} slot spaced cleanly from existing scheduled publications.`,
        });
      }
    }

    return NextResponse.json({ proposals });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
