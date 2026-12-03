import { NextResponse } from "next/server";
import { listAccounts } from "@/lib/db";
import type { ContentCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

const CATEGORY_RULES: Array<{
  category: ContentCategory;
  keywords: string[];
  format: string;
  defaultAudience: string;
}> = [
  {
    category: "les_aventures_de_im",
    keywords: ["aventure", "aventures", "épisode", "episode", "histoire", "story", "ville", "voyage", "semaine", "étudiant", "student"],
    format: "Scripted episode (60-75s)",
    defaultAudience: "International students & storytelling community",
  },
  {
    category: "dance",
    keywords: ["danse", "dance", "choréo", "choreo", "afro", "répet", "rehearsal", "groove", "freestyle", "musicality", "son", "trend"],
    format: "Dance video (25-35s)",
    defaultAudience: "Dancers, choreographers & music lovers",
  },
  {
    category: "hair_lifestyle",
    keywords: ["cheveux", "hair", "tresses", "braids", "routine", "skincare", "lifestyle", "dimanche", "sunday", "cozy", "reset", "outfit"],
    format: "Hair & lifestyle reel (45-60s)",
    defaultAudience: "Natural hair & lifestyle community",
  },
  {
    category: "side_quest",
    keywords: ["side quest", "quête", "tester", "chercher", "bissap", "café", "spot", "adresse", "défi", "challenge"],
    format: "Side quest vlog (45-60s)",
    defaultAudience: "Curious explorers & local community",
  },
  {
    category: "daily_vlog",
    keywords: ["vlog", "journée", "24h", "matin", "morning", "day in my life", "quotidien", "cours"],
    format: "Daily vlog (45-65s)",
    defaultAudience: "Community following daily student & creator life",
  },
  {
    category: "professional_educational",
    keywords: ["linkedin", "carrière", "career", "projet", "project", "tech", "code", "ia", "ai", "produit", "product", "engineering", "stage", "internship", "portfolio", "apprendre", "leçon"],
    format: "Structured post + visual",
    defaultAudience: "Peers, builders, and tech/product professionals",
  },
  {
    category: "spontaneous",
    keywords: ["spontané", "spontaneous", "rant", "vite fait", "pensée", "thought", "micro", "pluie"],
    format: "Spontaneous video (25-40s)",
    defaultAudience: "Core followers enjoying candid moments",
  },
];

function localOrganize(rawNote: string, accounts: ReturnType<typeof listAccounts>) {
  const lower = rawNote.toLowerCase();
  const isFrench = /\b(je|j'|mon|ma|mes|pour|avec|dans|sur|les|des|une|épisode|danse|cheveux|vidéo|idée)\b/i.test(rawNote);

  let matched = CATEGORY_RULES.find((r) => r.keywords.some((k) => lower.includes(k)));
  if (!matched) {
    matched = {
      category: "other",
      keywords: [],
      format: "Short vertical video (45s)",
      defaultAudience: isFrench ? "Audience principale et communauté créative" : "Core creative community",
    };
  }

  // Recommend 1-2 relevant accounts
  const accountIds: string[] = [];
  const has = (id: string) => accounts.some((a) => a.id === id);

  if (matched.category === "dance" && has("tiktok-dance")) {
    accountIds.push("tiktok-dance");
  } else if (matched.category === "professional_educational" && has("linkedin")) {
    accountIds.push("linkedin");
  } else if (matched.category === "les_aventures_de_im" || matched.category === "side_quest" || matched.category === "daily_vlog") {
    if (has("tiktok-aventures")) accountIds.push("tiktok-aventures");
    if (has("ig-main")) accountIds.push("ig-main");
  } else if (matched.category === "hair_lifestyle") {
    if (has("ig-main")) accountIds.push("ig-main");
    if (lower.includes("tiktok") && has("tiktok-aventures")) accountIds.push("tiktok-aventures");
  } else {
    if (lower.includes("instagram") || lower.includes("ig")) {
      if (has("ig-main")) accountIds.push("ig-main");
    }
    if (lower.includes("tiktok")) {
      if (has("tiktok-aventures")) accountIds.push("tiktok-aventures");
    }
    if (lower.includes("linkedin")) {
      if (has("linkedin")) accountIds.push("linkedin");
    }
    if (accountIds.length === 0 && accounts[0]) {
      accountIds.push(accounts[0].id);
    }
  }

  // Clean title from first sentence/line
  const firstLine = rawNote.replace(/\s+/g, " ").trim().split(/[.!?\n]/)[0] || rawNote.trim();
  const cleanTitle =
    firstLine.length > 74 ? `${firstLine.slice(0, 71).trim()}…` : firstLine;

  const description =
    rawNote.trim().length > 140
      ? rawNote.trim()
      : isFrench
      ? `${rawNote.trim()} — Angle structuré autour d'une accroche rapide et d'un format ${matched.format.toLowerCase()}.`
      : `${rawNote.trim()} — Structured around a crisp opening hook in a ${matched.format.toLowerCase()} format.`;

  return {
    provider: "local_rules" as const,
    suggestedTitle: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
    suggestedDescription: description,
    suggestedCategory: matched.category,
    suggestedAccountIds: accountIds,
    suggestedAudience: matched.defaultAudience,
    suggestedFormat: matched.format,
  };
}

export async function POST(req: Request) {
  const { rawNote } = await req.json();
  if (!rawNote?.trim()) {
    return NextResponse.json({ error: "rawNote is required" }, { status: 400 });
  }

  const accounts = listAccounts();
  const geminiKey = process.env.GEMINI_API_KEY;

  if (geminiKey) {
    try {
      const accList = accounts.map((a) => `${a.id}: ${a.name} (${a.purpose})`).join("\n");
      const prompt = `Organize this creator's raw note (preserve their language — French or English — and creative intent). Return ONLY JSON:
{
  "suggestedTitle": "concise title",
  "suggestedDescription": "1-2 sentence structured description",
  "suggestedCategory": "les_aventures_de_im|daily_vlog|side_quest|dance|hair_lifestyle|professional_educational|spontaneous|other",
  "suggestedAccountIds": ["account_id"],
  "suggestedAudience": "intended audience or objective",
  "suggestedFormat": "short format description"
}
Accounts:\n${accList}\nRaw note:\n${rawNote}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 450 },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (parsed.suggestedTitle) {
            return NextResponse.json({ provider: "gemini", ...parsed });
          }
        }
      }
    } catch {
      // Fallback to local
    }
  }

  return NextResponse.json(localOrganize(rawNote, accounts));
}
