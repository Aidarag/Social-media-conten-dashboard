import { NextResponse } from "next/server";
import {
  listHashtagGroups,
  createHashtagGroup,
  deleteHashtagGroup,
  listPostMetrics,
  listAccounts,
} from "@/lib/db";
import { computeHashtagInsights } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const accountId = searchParams.get("accountId");
  const topic = (searchParams.get("topic") ?? "").toLowerCase();

  const groups = listHashtagGroups();
  const posts = listPostMetrics();
  const accounts = listAccounts();
  const account = accountId ? accounts.find((a) => a.id === accountId) : null;

  const filteredPosts = accountId ? posts.filter((p) => p.accountId === accountId) : posts;
  const historical = computeHashtagInsights(filteredPosts);

  // Build 3-tier recommendations clearly separating data-supported vs relevance-based
  const brandedGroups = groups.filter((g) => g.tier === "branded");
  const nicheGroups = groups.filter(
    (g) =>
      g.tier === "niche_audience" &&
      (!account || g.platform === "all" || g.platform === account.platform)
  );

  const branded = Array.from(new Set(brandedGroups.flatMap((g) => g.tags))).map((tag) => {
    const stat = historical.find((h) => h.tag.toLowerCase() === tag.toLowerCase());
    return {
      tag,
      source: stat ? "data_supported" : "brand_identity",
      evidence: stat
        ? `${stat.postCount} post(s) · avg ${stat.avgViews?.toLocaleString() ?? "—"} views`
        : "Saved branded series tag",
    };
  });

  const nicheAudience = Array.from(new Set(nicheGroups.flatMap((g) => g.tags))).map((tag) => {
    const stat = historical.find((h) => h.tag.toLowerCase() === tag.toLowerCase());
    return {
      tag,
      source: stat ? "data_supported" : "relevance",
      evidence: stat
        ? `${stat.postCount} post(s) · avg ${stat.avgEngagementRate?.toFixed(1) ?? "—"}% eng.`
        : "Audience & geographic identity match",
    };
  });

  // Content-specific suggestions derived from topic keywords + historical tags
  const topicCandidates: string[] = [];
  if (topic.includes("hair") || topic.includes("cheveux") || topic.includes("braid")) {
    topicCandidates.push("#NaturalHairRoutine", "#ProtectiveStyles", "#SundayReset");
  }
  if (topic.includes("dance") || topic.includes("danse") || topic.includes("afro")) {
    topicCandidates.push("#AfroDance", "#DanceRehearsal", "#ChoreoDiary", "#Musicality");
  }
  if (topic.includes("vlog") || topic.includes("ville") || topic.includes("quest") || topic.includes("bissap")) {
    topicCandidates.push("#SideQuest", "#DailyVlog", "#CityWalk", "#Storytime");
  }
  if (topic.includes("linkedin") || topic.includes("build") || topic.includes("tech") || topic.includes("analytics")) {
    topicCandidates.push("#BuildInPublic", "#ProductThinking", "#CreatorTools");
  }
  if (topicCandidates.length === 0) {
    topicCandidates.push("#CreatorDiary", "#BehindTheScenes", "#Storytelling");
  }

  const contentSpecific = Array.from(new Set(topicCandidates)).map((tag) => {
    const stat = historical.find((h) => h.tag.toLowerCase() === tag.toLowerCase());
    return {
      tag,
      source: stat ? "data_supported" : "relevance",
      evidence: stat
        ? `Used on ${stat.postCount} post(s) · avg ${stat.avgViews?.toLocaleString() ?? "—"}`
        : "Suggested based on content topic & format",
    };
  });

  return NextResponse.json({
    groups,
    recommendations: {
      branded,
      nicheAudience,
      contentSpecific,
    },
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.name?.trim() || !Array.isArray(body.tags) || body.tags.length === 0) {
    return NextResponse.json({ error: "name and tags required" }, { status: 400 });
  }
  const created = createHashtagGroup({
    name: body.name,
    tier: body.tier ?? "niche_audience",
    platform: body.platform ?? "all",
    tags: body.tags.map((t: string) => (t.startsWith("#") ? t : `#${t}`)),
  });
  return NextResponse.json(created, { status: 201 });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const ok = deleteHashtagGroup(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
