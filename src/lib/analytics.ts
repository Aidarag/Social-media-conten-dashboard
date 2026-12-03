import type {
  Account,
  AccountSnapshot,
  AIRecommendation,
  DenominatorType,
  Goal,
  Idea,
  PeriodDays,
  PostMetric,
} from "./types";

export interface ChangeIndicator {
  direction: "up" | "down" | "flat" | "unavailable";
  deltaAbs: number | null;
  deltaPct: number | null;
  label: string;
}

export interface AccountPeriodSummary {
  accountId: string;
  periodDays: PeriodDays;
  latestFollowers: number | null;
  followerGrowth: ChangeIndicator;
  totalViews: number | null;
  viewsChange: ChangeIndicator;
  totalReach: number | null;
  postsPublished: number | null;
  engagementRate: number | null;
  engagementDenominator: DenominatorType | "mixed" | "unavailable";
  engagementLabel: string;
  engagementChange: ChangeIndicator;
  avgWatchTimeSec: number | null;
  retentionPct: number | null;
  lastUpdatedAt: string | null;
  dataSourceLabel: string;
  consistency: {
    completed: number;
    planned: number;
    ratioPct: number | null;
    label: string;
  };
  missingMetricsCount: number;
}

export interface TrendPoint {
  date: string;
  views: number | null;
  reach: number | null;
  followers: number | null;
}

export interface WeekdayPerformance {
  weekdayIndex: number; // 0=Mon .. 6=Sun
  weekdayLabel: string;
  sampleSize: number;
  avgPrimaryVolume: number | null;
  primaryVolumeLabel: string;
  avgEngagementRate: number | null;
  denominatorLabel: string;
  confidence: "none" | "sparse" | "moderate" | "solid";
  note: string;
}

export interface HashtagInsight {
  tag: string;
  postCount: number;
  avgViews: number | null;
  avgEngagementRate: number | null;
  denominatorLabel: string;
}

function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function formatISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDaysISO(dateStr: string, days: number): string {
  const dt = parseISODate(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatISODate(dt);
}

export function computeChange(
  current: number | null,
  previous: number | null,
  unitSuffix = "",
  isPercentPoint = false
): ChangeIndicator {
  if (current === null || previous === null) {
    return {
      direction: "unavailable",
      deltaAbs: null,
      deltaPct: null,
      label: "No prior baseline",
    };
  }
  const deltaAbs = current - previous;
  if (Math.abs(deltaAbs) < 1e-6) {
    return {
      direction: "flat",
      deltaAbs: 0,
      deltaPct: 0,
      label: "Flat (0%)",
    };
  }

  const direction = deltaAbs > 0 ? "up" : "down";
  const prefix = direction === "up" ? "Up" : "Down";

  if (isPercentPoint) {
    const absRounded = Math.abs(deltaAbs).toFixed(1);
    return {
      direction,
      deltaAbs,
      deltaPct: deltaAbs,
      label: `${prefix} ${absRounded} pts`,
    };
  }

  if (previous === 0) {
    return {
      direction,
      deltaAbs,
      deltaPct: null,
      label: `${prefix} ${Math.abs(deltaAbs).toLocaleString()}${unitSuffix}`,
    };
  }

  const pct = (deltaAbs / Math.abs(previous)) * 100;
  return {
    direction,
    deltaAbs,
    deltaPct: pct,
    label: `${prefix} ${Math.abs(pct).toFixed(1)}%`,
  };
}

function sumNullable(values: Array<number | null>): { sum: number | null; missingCount: number } {
  let hasNumeric = false;
  let total = 0;
  let missingCount = 0;
  for (const v of values) {
    if (v === null || v === undefined || Number.isNaN(v)) {
      missingCount += 1;
    } else {
      hasNumeric = true;
      total += v;
    }
  }
  return { sum: hasNumeric ? total : null, missingCount };
}

export function computePostInteractions(post: PostMetric): number | null {
  const parts = [post.likes, post.comments, post.shares, post.saves];
  if (parts.every((p) => p === null || p === undefined)) {
    return null;
  }
  return parts.reduce<number>((acc, p) => acc + (p ?? 0), 0);
}

export function computePostEngagementRate(post: PostMetric): {
  rate: number | null;
  denominatorType: DenominatorType;
  label: string;
} {
  const interactions = computePostInteractions(post);
  const denom =
    post.denominatorType === "reach"
      ? post.reach
      : post.denominatorType === "views"
      ? post.views
      : post.views ?? post.reach;

  if (interactions === null || denom === null || denom <= 0) {
    return {
      rate: null,
      denominatorType: post.denominatorType,
      label: `Eng. / ${post.denominatorType} unavailable`,
    };
  }

  return {
    rate: (interactions / denom) * 100,
    denominatorType: post.denominatorType,
    label: `Eng. / ${post.denominatorType}`,
  };
}

function computeEngagementFromSnapshotsOrPosts(
  snapshots: AccountSnapshot[],
  posts: PostMetric[]
): {
  rate: number | null;
  denominator: DenominatorType | "mixed" | "unavailable";
  label: string;
} {
  // Prefer post-level metrics when available in period, otherwise snapshot interactions
  if (posts.length > 0) {
    const validPosts = posts.filter((p) => {
      const inter = computePostInteractions(p);
      const denom = p.denominatorType === "reach" ? p.reach : p.views;
      return inter !== null && denom !== null && denom > 0;
    });

    if (validPosts.length > 0) {
      const denoms = new Set(validPosts.map((p) => p.denominatorType));
      if (denoms.size > 1) {
        return {
          rate: null,
          denominator: "mixed",
          label: "Mixed denominators (not averaged)",
        };
      }
      const denomType = validPosts[0].denominatorType;
      let totalInter = 0;
      let totalDenom = 0;
      for (const p of validPosts) {
        totalInter += computePostInteractions(p) ?? 0;
        totalDenom += (denomType === "reach" ? p.reach : p.views) ?? 0;
      }
      if (totalDenom > 0) {
        return {
          rate: (totalInter / totalDenom) * 100,
          denominator: denomType,
          label: `Eng. / ${denomType}`,
        };
      }
    }
  }

  const validSnaps = snapshots.filter((s) => {
    const denom = s.denominatorType === "reach" ? s.reach : s.views;
    return s.interactions !== null && denom !== null && denom > 0;
  });

  if (validSnaps.length === 0) {
    return {
      rate: null,
      denominator: "unavailable",
      label: "Engagement unavailable",
    };
  }

  const snapDenoms = new Set(validSnaps.map((s) => s.denominatorType));
  if (snapDenoms.size > 1) {
    return {
      rate: null,
      denominator: "mixed",
      label: "Mixed denominators (not averaged)",
    };
  }

  const denomType = validSnaps[0].denominatorType;
  let totalInter = 0;
  let totalDenom = 0;
  for (const s of validSnaps) {
    totalInter += s.interactions ?? 0;
    totalDenom += (denomType === "reach" ? s.reach : s.views) ?? 0;
  }

  if (totalDenom <= 0) {
    return {
      rate: null,
      denominator: "unavailable",
      label: "Engagement unavailable",
    };
  }

  return {
    rate: (totalInter / totalDenom) * 100,
    denominator: denomType,
    label: `Eng. / ${denomType}`,
  };
}

export function computeAccountPeriodSummary(params: {
  account: Account;
  snapshots: AccountSnapshot[];
  posts: PostMetric[];
  ideas: Idea[];
  goals: Goal[];
  periodDays: PeriodDays;
  referenceDate: string; // YYYY-MM-DD
}): AccountPeriodSummary {
  const { account, snapshots, posts, ideas, goals, periodDays, referenceDate } = params;

  const periodStart = addDaysISO(referenceDate, -(periodDays - 1));
  const prevEnd = addDaysISO(periodStart, -1);
  const prevStart = addDaysISO(prevEnd, -(periodDays - 1));

  const accSnaps = snapshots
    .filter((s) => s.accountId === account.id)
    .sort((a, b) => a.snapshotDate.localeCompare(b.snapshotDate));

  const currentSnaps = accSnaps.filter(
    (s) => s.snapshotDate >= periodStart && s.snapshotDate <= referenceDate
  );
  const prevSnaps = accSnaps.filter(
    (s) => s.snapshotDate >= prevStart && s.snapshotDate <= prevEnd
  );

  const accPosts = posts
    .filter((p) => p.accountId === account.id)
    .sort((a, b) => a.publishedDate.localeCompare(b.publishedDate));

  const currentPosts = accPosts.filter(
    (p) => p.publishedDate >= periodStart && p.publishedDate <= referenceDate
  );
  const prevPosts = accPosts.filter(
    (p) => p.publishedDate >= prevStart && p.publishedDate <= prevEnd
  );

  // Latest followers across all snapshots up to referenceDate
  const snapsWithFollowers = accSnaps.filter(
    (s) => s.snapshotDate <= referenceDate && s.followers !== null
  );
  const latestFollowerSnap = snapsWithFollowers[snapsWithFollowers.length - 1] ?? null;
  const latestFollowers = latestFollowerSnap?.followers ?? null;

  // Net follower growth inside selected period (latest in period - earliest in/before period)
  const periodFollowerSnaps = currentSnaps.filter((s) => s.followers !== null);
  const priorFollowerSnaps = accSnaps.filter(
    (s) => s.snapshotDate < periodStart && s.followers !== null
  );
  const startFollowerSnap =
    priorFollowerSnaps[priorFollowerSnaps.length - 1] ?? periodFollowerSnaps[0] ?? null;
  const endFollowerSnap = periodFollowerSnaps[periodFollowerSnaps.length - 1] ?? null;

  let followerGrowth: ChangeIndicator;
  if (
    startFollowerSnap &&
    endFollowerSnap &&
    startFollowerSnap.id !== endFollowerSnap.id &&
    startFollowerSnap.followers !== null &&
    endFollowerSnap.followers !== null
  ) {
    followerGrowth = computeChange(endFollowerSnap.followers, startFollowerSnap.followers);
  } else {
    followerGrowth = {
      direction: "unavailable",
      deltaAbs: null,
      deltaPct: null,
      label: "Needs 2+ snapshots",
    };
  }

  // Views & Reach: prefer snapshots if present, else aggregate from post_metrics
  const curViewsRes =
    currentSnaps.length > 0
      ? sumNullable(currentSnaps.map((s) => s.views))
      : sumNullable(currentPosts.map((p) => p.views));
  const prevViewsRes =
    prevSnaps.length > 0
      ? sumNullable(prevSnaps.map((s) => s.views))
      : sumNullable(prevPosts.map((p) => p.views));

  const curReachRes =
    currentSnaps.length > 0
      ? sumNullable(currentSnaps.map((s) => s.reach))
      : sumNullable(currentPosts.map((p) => p.reach));
  const prevReachRes =
    prevSnaps.length > 0
      ? sumNullable(prevSnaps.map((s) => s.reach))
      : sumNullable(prevPosts.map((p) => p.reach));

  // Primary volume comparison (views or reach fallback for comparison indicator)
  const viewsChange =
    curViewsRes.sum !== null || prevViewsRes.sum !== null
      ? computeChange(curViewsRes.sum, prevViewsRes.sum)
      : computeChange(curReachRes.sum, prevReachRes.sum);

  // Posts published: post_metrics count in period if any, else sum of snapshot postsPublished
  let postsPublished: number | null = null;
  if (currentPosts.length > 0) {
    postsPublished = currentPosts.length;
  } else if (currentSnaps.length > 0) {
    postsPublished = sumNullable(currentSnaps.map((s) => s.postsPublished)).sum;
  }

  // Engagement (respecting compatible denominators!)
  const curEng = computeEngagementFromSnapshotsOrPosts(currentSnaps, currentPosts);
  const prevEng = computeEngagementFromSnapshotsOrPosts(prevSnaps, prevPosts);
  const engagementChange =
    curEng.denominator === prevEng.denominator &&
    curEng.denominator !== "mixed" &&
    curEng.denominator !== "unavailable"
      ? computeChange(curEng.rate, prevEng.rate, "", true)
      : {
          direction: "unavailable" as const,
          deltaAbs: null,
          deltaPct: null,
          label: "No comparable baseline",
        };

  // Watch time & retention from posts
  const watchPosts = currentPosts.filter((p) => p.avgWatchTimeSec !== null);
  const avgWatchTimeSec =
    watchPosts.length > 0
      ? watchPosts.reduce((acc, p) => acc + (p.avgWatchTimeSec ?? 0), 0) / watchPosts.length
      : null;

  const retentionPosts = currentPosts.filter(
    (p) => p.avgWatchTimeSec !== null && p.durationSec !== null && p.durationSec > 0
  );
  const retentionPct =
    retentionPosts.length > 0
      ? (retentionPosts.reduce(
          (acc, p) => acc + (p.avgWatchTimeSec ?? 0) / (p.durationSec ?? 1),
          0
        ) /
          retentionPosts.length) *
        100
      : null;

  // Posting consistency: completed planned posts / planned posts in period
  const plannedIdeas = ideas.filter(
    (idea) =>
      idea.accountId === account.id &&
      idea.scheduledDate !== null &&
      idea.scheduledDate >= periodStart &&
      idea.scheduledDate <= referenceDate &&
      (idea.status === "scheduled" || idea.status === "published" || idea.status === "ready")
  );
  const completedPlanned = plannedIdeas.filter((i) => i.status === "published").length;
  const freqGoal = goals.find(
    (g) => g.accountId === account.id && g.metricType === "posts_per_week"
  );

  let consistency: AccountPeriodSummary["consistency"];
  if (plannedIdeas.length > 0) {
    const ratioPct = (completedPlanned / plannedIdeas.length) * 100;
    consistency = {
      completed: completedPlanned,
      planned: plannedIdeas.length,
      ratioPct,
      label: `${completedPlanned}/${plannedIdeas.length} planned (${Math.round(ratioPct)}%)`,
    };
  } else if (freqGoal) {
    const targetForPeriod = Math.max(1, Math.round((freqGoal.targetValue * periodDays) / 7));
    const actualCount = postsPublished ?? 0;
    const ratioPct = Math.min(100, (actualCount / targetForPeriod) * 100);
    consistency = {
      completed: actualCount,
      planned: targetForPeriod,
      ratioPct,
      label: `${actualCount}/${targetForPeriod} vs goal (${Math.round(ratioPct)}%)`,
    };
  } else {
    consistency = {
      completed: 0,
      planned: 0,
      ratioPct: null,
      label: "Not applicable (no target)",
    };
  }

  const latestSnapDate = accSnaps[accSnaps.length - 1]?.snapshotDate ?? null;
  const latestPostDate = accPosts[accPosts.length - 1]?.publishedDate ?? null;
  const lastUpdatedAt =
    latestSnapDate && latestPostDate
      ? latestSnapDate > latestPostDate
        ? latestSnapDate
        : latestPostDate
      : latestSnapDate ?? latestPostDate ?? account.lastSyncedAt;

  const sources = new Set<string>();
  currentSnaps.forEach((s) => sources.add(s.source));
  currentPosts.forEach((p) => sources.add(p.source));
  const dataSourceLabel =
    sources.size === 0
      ? "No data in period"
      : Array.from(sources)
          .map((s) =>
            s === "manual_seed"
              ? "Starter manual log"
              : s === "csv_import"
              ? "CSV import"
              : "Manual entry"
          )
          .join(", ");

  const missingMetricsCount =
    (latestFollowers === null ? 1 : 0) +
    (curViewsRes.sum === null && curReachRes.sum === null ? 1 : 0) +
    (curEng.rate === null ? 1 : 0) +
    curViewsRes.missingCount;

  return {
    accountId: account.id,
    periodDays,
    latestFollowers,
    followerGrowth,
    totalViews: curViewsRes.sum,
    viewsChange,
    totalReach: curReachRes.sum,
    postsPublished,
    engagementRate: curEng.rate,
    engagementDenominator: curEng.denominator,
    engagementLabel: curEng.label,
    engagementChange,
    avgWatchTimeSec,
    retentionPct,
    lastUpdatedAt,
    dataSourceLabel,
    consistency,
    missingMetricsCount,
  };
}

export function buildViewsTrend(params: {
  snapshots: AccountSnapshot[];
  accountId: string | "all";
  periodDays: PeriodDays;
  referenceDate: string;
}): TrendPoint[] {
  const { snapshots, accountId, periodDays, referenceDate } = params;
  const start = addDaysISO(referenceDate, -(periodDays - 1));
  const filtered = snapshots.filter(
    (s) =>
      s.snapshotDate >= start &&
      s.snapshotDate <= referenceDate &&
      (accountId === "all" || s.accountId === accountId)
  );

  const byDate = new Map<
    string,
    { views: number | null; reach: number | null; followers: number | null }
  >();

  for (const s of filtered) {
    const existing = byDate.get(s.snapshotDate) ?? {
      views: null,
      reach: null,
      followers: null,
    };
    if (s.views !== null) {
      existing.views = (existing.views ?? 0) + s.views;
    }
    if (s.reach !== null) {
      existing.reach = (existing.reach ?? 0) + s.reach;
    }
    if (s.followers !== null) {
      existing.followers = (existing.followers ?? 0) + s.followers;
    }
    byDate.set(s.snapshotDate, existing);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      views: val.views,
      reach: val.reach,
      followers: val.followers,
    }));
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function computeBestDayAnalysis(posts: PostMetric[]): WeekdayPerformance[] {
  const buckets = WEEKDAYS.map((label, idx) => ({
    weekdayIndex: idx,
    weekdayLabel: label,
    posts: [] as PostMetric[],
  }));

  for (const p of posts) {
    const dt = parseISODate(p.publishedDate);
    // getUTCDay: 0=Sun..6=Sat -> convert to 0=Mon..6=Sun
    const monIdx = (dt.getUTCDay() + 6) % 7;
    buckets[monIdx].posts.push(p);
  }

  return buckets.map((b) => {
    const n = b.posts.length;
    if (n === 0) {
      return {
        weekdayIndex: b.weekdayIndex,
        weekdayLabel: b.weekdayLabel,
        sampleSize: 0,
        avgPrimaryVolume: null,
        primaryVolumeLabel: "Unavailable",
        avgEngagementRate: null,
        denominatorLabel: "Unavailable",
        confidence: "none",
        note: "No posts recorded on this weekday",
      };
    }

    const withViews = b.posts.filter((p) => p.views !== null);
    const withReach = b.posts.filter((p) => p.reach !== null);

    let avgPrimaryVolume: number | null = null;
    let primaryVolumeLabel = "Unavailable";
    if (withViews.length > 0) {
      avgPrimaryVolume =
        withViews.reduce((s, p) => s + (p.views ?? 0), 0) / withViews.length;
      primaryVolumeLabel = "Avg views";
    } else if (withReach.length > 0) {
      avgPrimaryVolume =
        withReach.reduce((s, p) => s + (p.reach ?? 0), 0) / withReach.length;
      primaryVolumeLabel = "Avg reach";
    }

    const engPosts = b.posts
      .map((p) => computePostEngagementRate(p))
      .filter((r) => r.rate !== null);
    const denoms = new Set(engPosts.map((e) => e.denominatorType));
    const avgEngagementRate =
      engPosts.length > 0 && denoms.size === 1
        ? engPosts.reduce((s, e) => s + (e.rate ?? 0), 0) / engPosts.length
        : null;
    const denominatorLabel =
      denoms.size > 1
        ? "Mixed denominators"
        : engPosts[0]?.label ?? "Unavailable";

    const confidence: WeekdayPerformance["confidence"] =
      n >= 5 ? "solid" : n >= 3 ? "moderate" : "sparse";

    const note =
      confidence === "sparse"
        ? `Sparse sample (n=${n}) — avoid strong conclusions`
        : confidence === "moderate"
        ? `Moderate sample (n=${n})`
        : `Consistent sample (n=${n})`;

    return {
      weekdayIndex: b.weekdayIndex,
      weekdayLabel: b.weekdayLabel,
      sampleSize: n,
      avgPrimaryVolume,
      primaryVolumeLabel,
      avgEngagementRate,
      denominatorLabel,
      confidence,
      note,
    };
  });
}

export function computeHashtagInsights(posts: PostMetric[]): HashtagInsight[] {
  const map = new Map<string, PostMetric[]>();
  for (const post of posts) {
    for (const rawTag of post.hashtags) {
      const tag = rawTag.startsWith("#") ? rawTag.toLowerCase() : `#${rawTag.toLowerCase()}`;
      const list = map.get(tag) ?? [];
      list.push(post);
      map.set(tag, list);
    }
  }

  const insights: HashtagInsight[] = [];
  for (const [tag, tagPosts] of map.entries()) {
    const withViews = tagPosts.filter((p) => p.views !== null);
    const avgViews =
      withViews.length > 0
        ? withViews.reduce((s, p) => s + (p.views ?? 0), 0) / withViews.length
        : null;

    const engs = tagPosts
      .map((p) => computePostEngagementRate(p))
      .filter((e) => e.rate !== null);
    const denoms = new Set(engs.map((e) => e.denominatorType));
    const avgEngagementRate =
      engs.length > 0 && denoms.size === 1
        ? engs.reduce((s, e) => s + (e.rate ?? 0), 0) / engs.length
        : null;
    const denominatorLabel =
      denoms.size > 1 ? "Mixed denominators" : engs[0]?.label ?? "Unavailable";

    insights.push({
      tag,
      postCount: tagPosts.length,
      avgViews,
      avgEngagementRate,
      denominatorLabel,
    });
  }

  return insights.sort((a, b) => {
    if (b.postCount !== a.postCount) return b.postCount - a.postCount;
    return (b.avgViews ?? 0) - (a.avgViews ?? 0);
  });
}

export function buildLocalAIRecommendation(params: {
  title: string;
  description: string;
  audience: string;
  intendedMessage: string;
  format: string;
  notes: string;
  accounts: Account[];
  summaries: AccountPeriodSummary[];
  posts: PostMetric[];
}): AIRecommendation {
  const text = [
    params.title,
    params.description,
    params.audience,
    params.intendedMessage,
    params.format,
    params.notes,
  ]
    .join(" ")
    .toLowerCase();

  const keywordRules: Array<{
    matcher: (acc: Account) => boolean;
    keywords: string[];
    editorialReason: string;
    defaultFormat: string;
  }> = [
    {
      matcher: (a) => a.id === "tiktok-ims-adventures" || a.name.toLowerCase().includes("adventure"),
      keywords: [
        "story",
        "storytime",
        "personal",
        "travel",
        "adventure",
        "day in",
        "vlog",
        "reflection",
        "lesson",
        "experience",
        "city",
        "trip",
        "moving",
        "journal",
      ],
      editorialReason:
        "Prioritizes original personal storytelling and lived narrative arcs over generic trends.",
      defaultFormat: "60–90s talking-head or voiceover story (TikTok)",
    },
    {
      matcher: (a) => a.id === "tiktok-dance" || a.name.toLowerCase().includes("dance"),
      keywords: [
        "dance",
        "choreo",
        "choreography",
        "routine",
        "music",
        "beat",
        "trend",
        "sound",
        "rehearsal",
        "studio",
        "combo",
        "freestyle",
      ],
      editorialReason:
        "Dedicated to movement, choreography, and opt-in audio/dance trends without diluting storytelling.",
      defaultFormat: "15–30s vertical movement clip with beat-synced cut",
    },
    {
      matcher: (a) => a.id === "ig-personal" || (a.platform === "instagram" && a.name.toLowerCase().includes("personal")),
      keywords: [
        "life",
        "update",
        "weekend",
        "photo",
        "carousel",
        "friends",
        "routine",
        "casual",
        "behind",
        "recap",
        "outfit",
        "coffee",
        "daily",
      ],
      editorialReason:
        "Fits warm, low-pressure personal updates, photo dumps, and casual life moments.",
      defaultFormat: "5-slide photo carousel or 20s lifestyle Reel",
    },
    {
      matcher: (a) => a.id === "ig-isa" || a.name.toLowerCase().includes("isa"),
      keywords: [
        "campus",
        "community",
        "event",
        "club",
        "student",
        "association",
        "isa",
        "international",
        "announce",
        "meetup",
        "workshop",
        "culture",
        "welcome",
      ],
      editorialReason:
        "Designed for clear community announcements, campus events, and student engagement.",
      defaultFormat: "Info carousel + Story reminder countdown",
    },
    {
      matcher: (a) => a.platform === "linkedin",
      keywords: [
        "career",
        "project",
        "build",
        "product",
        "software",
        "engineering",
        "internship",
        "job",
        "portfolio",
        "case study",
        "tech",
        "design",
        "ai",
        "leadership",
        "work",
      ],
      editorialReason:
        "Aligned with professional projects, builder logs, and career learnings for peers and recruiters.",
      defaultFormat: "Structured text post + 1 clean visual or short demo clip",
    },
  ];

  const scored = params.accounts.map((acc) => {
    const rule = keywordRules.find((r) => r.matcher(acc));
    const matches = rule
      ? rule.keywords.filter((kw) => text.includes(kw))
      : [];
    const summary = params.summaries.find((s) => s.accountId === acc.id);
    const accPosts = params.posts.filter((p) => p.accountId === acc.id);

    let score = 45 + matches.length * 14;
    if (acc.prioritizeOriginalStorytelling && text.includes("trend") && !text.includes("dance")) {
      score -= 8;
    }
    if (summary?.engagementRate !== null && summary?.engagementRate !== undefined) {
      score += Math.min(12, Math.round(summary.engagementRate));
    }
    score = Math.max(25, Math.min(96, score));

    const dataEvidence =
      accPosts.length > 0 && summary
        ? `Based on ${accPosts.length} recorded post(s) in the last ${summary.periodDays}d: ${
            summary.totalViews !== null
              ? `${summary.totalViews.toLocaleString()} views`
              : summary.totalReach !== null
              ? `${summary.totalReach.toLocaleString()} reach`
              : "volume unavailable"
          }${
            summary.engagementRate !== null
              ? `, ${summary.engagementRate.toFixed(1)}% (${summary.engagementLabel})`
              : ""
          }.`
        : "No recent recorded post metrics for this account yet — score relies primarily on account identity.";

    const editorialFit =
      matches.length > 0
        ? `Keyword cues (${matches.slice(0, 4).join(", ")}) match ${acc.name}: ${
            rule?.editorialReason ?? acc.purpose
          }`
        : `Editorial identity (${acc.purpose}) could work if framed specifically for ${acc.name}'s audience.`;

    return {
      accountId: acc.id,
      accountName: acc.name,
      fitScore: score,
      dataEvidence,
      editorialFit,
      suggestedFormat: rule?.defaultFormat ?? "Short vertical video or carousel",
    };
  });

  scored.sort((a, b) => b.fitScore - a.fitScore);
  const top = scored.slice(0, 2);
  const lead = top[0];

  const cleanSummary = params.description.trim()
    ? `${params.title.trim()}: ${params.description.trim().slice(0, 180)}${
        params.description.trim().length > 180 ? "…" : ""
      }`
    : params.title.trim();

  return {
    generatedAt: new Date().toISOString(),
    provider: "local_rules",
    summary: `Core angle — ${cleanSummary}`,
    recommendedAccounts: top.map((t) => ({
      accountId: t.accountId,
      accountName: t.accountName,
      fitScore: t.fitScore,
      dataEvidence: t.dataEvidence,
      editorialFit: t.editorialFit,
    })),
    suggestedFormat: params.format.trim() || lead?.suggestedFormat || "Short-form vertical post",
    nextSteps: [
      "Draft a 1-sentence hook stating the tension or concrete takeaway in the first 3 seconds.",
      "Verify whether you want a single-account release or a tailored cross-account adaptation (never cross-post blindly).",
      "Move the card to Develop and assign a realistic target date only once the outline feels ready.",
    ],
    limitationsNote:
      "Generated by Imflow's transparent local strategist (separating recorded metrics from editorial reasoning). Add GEMINI_API_KEY or OPENAI_API_KEY in .env.local to enable optional LLM synthesis.",
    status: "pending",
  };
}
