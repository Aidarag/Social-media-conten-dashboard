import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_SETTINGS,
  EMPTY_WORKSPACE,
  SEED_GOALS,
  SEED_HASHTAG_GROUPS,
  SEED_IDEAS,
  SEED_POST_METRICS,
  SEED_PUBLICATIONS,
  SEED_SNAPSHOTS,
  SEED_STORIES,
  SEED_STRATEGY,
} from "./seed";
import type {
  Account,
  AccountSnapshot,
  AIRecommendation,
  ContentCategory,
  CreativeWorkspace,
  Goal,
  HashtagGroup,
  Idea,
  IdeaStatus,
  MonthlyReview,
  PostMetric,
  Publication,
  PublicationStatus,
  StoryReminder,
  StrategyExperiment,
  WorkspaceSettings,
} from "./types";

const globalForDb = globalThis as unknown as {
  __imflowDb?: DatabaseSync;
  __imflowDbPath?: string;
};

function resolveDbPath(): string {
  if (process.env.IMFLOW_DB_PATH) return process.env.IMFLOW_DB_PATH;
  if (process.env.VERCEL) return path.join("/tmp", "imflow.db");
  return path.join(process.cwd(), "data", "imflow.db");
}

function safeAlter(db: DatabaseSync, sql: string) {
  try {
    db.exec(sql);
  } catch {
    // Column already exists
  }
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      platform TEXT NOT NULL,
      handle TEXT NOT NULL,
      purpose TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      connection_status TEXT NOT NULL DEFAULT 'manual',
      trends_opt_in INTEGER NOT NULL DEFAULT 0,
      prioritize_original_storytelling INTEGER NOT NULL DEFAULT 0,
      last_synced_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ideas (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      raw_note TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'other',
      account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
      account_ids_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL,
      audience TEXT NOT NULL DEFAULT '',
      intended_message TEXT NOT NULL DEFAULT '',
      format TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      hook TEXT NOT NULL DEFAULT '',
      script_outline TEXT NOT NULL DEFAULT '',
      caption TEXT NOT NULL DEFAULT '',
      hashtags_json TEXT NOT NULL DEFAULT '[]',
      research_links_json TEXT NOT NULL DEFAULT '[]',
      scheduled_date TEXT,
      scheduled_time TEXT,
      published_at TEXT,
      published_url TEXT NOT NULL DEFAULT '',
      ai_recommendation_json TEXT,
      creative_workspace_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS publications (
      id TEXT PRIMARY KEY,
      idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      caption TEXT NOT NULL DEFAULT '',
      hashtags_json TEXT NOT NULL DEFAULT '[]',
      scheduled_date TEXT,
      scheduled_time TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      published_at TEXT,
      published_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hashtag_groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'niche_audience',
      platform TEXT NOT NULL DEFAULT 'all',
      tags_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS monthly_reviews (
      id TEXT PRIMARY KEY,
      month TEXT NOT NULL,
      account_id TEXT NOT NULL DEFAULT 'all',
      achieved_json TEXT NOT NULL DEFAULT '[]',
      improved_json TEXT NOT NULL DEFAULT '[]',
      declined_json TEXT NOT NULL DEFAULT '[]',
      changes_json TEXT NOT NULL DEFAULT '[]',
      next_goals_json TEXT NOT NULL DEFAULT '[]',
      generated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS story_reminders (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      account_id TEXT REFERENCES accounts(id) ON DELETE SET NULL,
      cadence TEXT NOT NULL DEFAULT 'daily',
      preferred_time TEXT NOT NULL DEFAULT '10:00',
      last_done_date TEXT,
      snoozed_until TEXT,
      dismissed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS account_snapshots (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      snapshot_date TEXT NOT NULL,
      followers INTEGER,
      views INTEGER,
      reach INTEGER,
      interactions INTEGER,
      denominator_type TEXT NOT NULL DEFAULT 'views',
      posts_published INTEGER,
      source TEXT NOT NULL DEFAULT 'manual_entry',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS post_metrics (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      idea_id TEXT REFERENCES ideas(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      published_date TEXT NOT NULL,
      post_url TEXT NOT NULL DEFAULT '',
      format TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'other',
      views INTEGER,
      reach INTEGER,
      likes INTEGER,
      comments INTEGER,
      shares INTEGER,
      saves INTEGER,
      denominator_type TEXT NOT NULL DEFAULT 'views',
      avg_watch_time_sec REAL,
      duration_sec REAL,
      completion_rate REAL,
      follower_conversion INTEGER,
      non_follower_pct REAL,
      hashtags_json TEXT NOT NULL DEFAULT '[]',
      source TEXT NOT NULL DEFAULT 'manual_entry',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      metric_type TEXT NOT NULL,
      title TEXT NOT NULL,
      target_value REAL NOT NULL,
      baseline_value REAL NOT NULL DEFAULT 0,
      current_value REAL,
      deadline TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS strategy_experiments (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      evidence TEXT NOT NULL,
      why_it_matters TEXT NOT NULL,
      suggested_experiment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      hashtags_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL
    );
  `);

  // Safe migrations for existing v1 SQLite files
  safeAlter(db, "ALTER TABLE ideas ADD COLUMN raw_note TEXT NOT NULL DEFAULT ''");
  safeAlter(db, "ALTER TABLE ideas ADD COLUMN category TEXT NOT NULL DEFAULT 'other'");
  safeAlter(db, "ALTER TABLE ideas ADD COLUMN account_ids_json TEXT NOT NULL DEFAULT '[]'");
  safeAlter(db, "ALTER TABLE ideas ADD COLUMN creative_workspace_json TEXT");
  safeAlter(db, "ALTER TABLE post_metrics ADD COLUMN category TEXT NOT NULL DEFAULT 'other'");
  safeAlter(db, "ALTER TABLE post_metrics ADD COLUMN completion_rate REAL");
  safeAlter(db, "ALTER TABLE post_metrics ADD COLUMN follower_conversion INTEGER");
  safeAlter(db, "ALTER TABLE post_metrics ADD COLUMN non_follower_pct REAL");
}

function seedIfEmpty(db: DatabaseSync) {
  const row = db.prepare("SELECT COUNT(*) as cnt FROM accounts").get() as { cnt: number };
  if (row.cnt === 0) {
    seedData(db, true);
    return;
  }

  // Upgrade v1 demo seed (5 old accounts) cleanly to the updated 4-account workspace
  const legacyAcc = db
    .prepare("SELECT id FROM accounts WHERE id = 'tiktok-ims-adventures'")
    .get() as { id: string } | undefined;
  if (legacyAcc) {
    db.exec(`
      DELETE FROM monthly_reviews;
      DELETE FROM hashtag_groups;
      DELETE FROM publications;
      DELETE FROM strategy_experiments;
      DELETE FROM goals;
      DELETE FROM post_metrics;
      DELETE FROM account_snapshots;
      DELETE FROM story_reminders;
      DELETE FROM ideas;
      DELETE FROM accounts;
    `);
    seedData(db, true);
  }
}

function seedData(db: DatabaseSync, includeSampleContent: boolean) {
  const insertAcc = db.prepare(`
    INSERT INTO accounts (
      id, name, platform, handle, purpose, accent_color, connection_status,
      trends_opt_in, prioritize_original_storytelling, last_synced_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const a of DEFAULT_ACCOUNTS) {
    insertAcc.run(
      a.id,
      a.name,
      a.platform,
      a.handle,
      a.purpose,
      a.accentColor,
      a.connectionStatus,
      a.trendsOptIn ? 1 : 0,
      a.prioritizeOriginalStorytelling ? 1 : 0,
      includeSampleContent ? a.lastSyncedAt : null,
      a.createdAt
    );
  }

  db.prepare("INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)").run(
    "workspace",
    JSON.stringify(DEFAULT_SETTINGS)
  );

  const insertHg = db.prepare(`
    INSERT INTO hashtag_groups (id, name, tier, platform, tags_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const hg of SEED_HASHTAG_GROUPS) {
    insertHg.run(hg.id, hg.name, hg.tier, hg.platform, JSON.stringify(hg.tags), hg.createdAt);
  }

  if (!includeSampleContent) return;

  const insertIdea = db.prepare(`
    INSERT INTO ideas (
      id, title, description, raw_note, category, account_id, account_ids_json, status,
      audience, intended_message, format, notes, hook, script_outline, caption,
      hashtags_json, research_links_json, scheduled_date, scheduled_time, published_at,
      published_url, ai_recommendation_json, creative_workspace_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const i of SEED_IDEAS) {
    insertIdea.run(
      i.id,
      i.title,
      i.description,
      i.rawNote,
      i.category,
      i.accountId,
      JSON.stringify(i.accountIds),
      i.status,
      i.audience,
      i.intendedMessage,
      i.format,
      i.notes,
      i.hook,
      i.scriptOutline,
      i.caption,
      JSON.stringify(i.hashtags),
      JSON.stringify(i.researchLinks),
      i.scheduledDate,
      i.scheduledTime,
      i.publishedAt,
      i.publishedUrl,
      i.aiRecommendation ? JSON.stringify(i.aiRecommendation) : null,
      JSON.stringify(i.creativeWorkspace),
      i.createdAt,
      i.updatedAt
    );
  }

  const insertPub = db.prepare(`
    INSERT INTO publications (
      id, idea_id, account_id, caption, hashtags_json, scheduled_date,
      scheduled_time, status, published_at, published_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of SEED_PUBLICATIONS) {
    insertPub.run(
      p.id,
      p.ideaId,
      p.accountId,
      p.caption,
      JSON.stringify(p.hashtags),
      p.scheduledDate,
      p.scheduledTime,
      p.status,
      p.publishedAt,
      p.publishedUrl,
      p.createdAt,
      p.updatedAt
    );
  }

  const insertStory = db.prepare(`
    INSERT INTO story_reminders (
      id, title, account_id, cadence, preferred_time, last_done_date,
      snoozed_until, dismissed, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const s of SEED_STORIES) {
    insertStory.run(
      s.id,
      s.title,
      s.accountId,
      s.cadence,
      s.preferredTime,
      s.lastDoneDate,
      s.snoozedUntil,
      s.dismissed ? 1 : 0,
      s.createdAt
    );
  }

  const insertSnap = db.prepare(`
    INSERT INTO account_snapshots (
      id, account_id, snapshot_date, followers, views, reach, interactions,
      denominator_type, posts_published, source, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const s of SEED_SNAPSHOTS) {
    insertSnap.run(
      s.id,
      s.accountId,
      s.snapshotDate,
      s.followers,
      s.views,
      s.reach,
      s.interactions,
      s.denominatorType,
      s.postsPublished,
      s.source,
      s.notes,
      s.createdAt
    );
  }

  const insertPost = db.prepare(`
    INSERT INTO post_metrics (
      id, account_id, idea_id, title, published_date, post_url, format, category,
      views, reach, likes, comments, shares, saves, denominator_type,
      avg_watch_time_sec, duration_sec, completion_rate, follower_conversion, non_follower_pct,
      hashtags_json, source, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of SEED_POST_METRICS) {
    insertPost.run(
      p.id,
      p.accountId,
      p.ideaId,
      p.title,
      p.publishedDate,
      p.postUrl,
      p.format,
      p.category,
      p.views,
      p.reach,
      p.likes,
      p.comments,
      p.shares,
      p.saves,
      p.denominatorType,
      p.avgWatchTimeSec,
      p.durationSec,
      p.completionRate,
      p.followerConversion,
      p.nonFollowerPct,
      JSON.stringify(p.hashtags),
      p.source,
      p.notes,
      p.createdAt
    );
  }

  const insertGoal = db.prepare(`
    INSERT INTO goals (
      id, account_id, metric_type, title, target_value, baseline_value,
      current_value, deadline, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const g of SEED_GOALS) {
    insertGoal.run(
      g.id,
      g.accountId,
      g.metricType,
      g.title,
      g.targetValue,
      g.baselineValue,
      g.currentValue,
      g.deadline,
      g.notes,
      g.createdAt,
      g.updatedAt
    );
  }

  const insertStrat = db.prepare(`
    INSERT INTO strategy_experiments (
      id, account_id, kind, title, evidence, why_it_matters,
      suggested_experiment, status, hashtags_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const st of SEED_STRATEGY) {
    insertStrat.run(
      st.id,
      st.accountId,
      st.kind,
      st.title,
      st.evidence,
      st.whyItMatters,
      st.suggestedExperiment,
      st.status,
      JSON.stringify(st.hashtags),
      st.createdAt
    );
  }
}

export function getDb(): DatabaseSync {
  const dbPath = resolveDbPath();
  if (globalForDb.__imflowDb && globalForDb.__imflowDbPath === dbPath) {
    return globalForDb.__imflowDb;
  }

  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  initSchema(db);
  seedIfEmpty(db);

  globalForDb.__imflowDb = db;
  globalForDb.__imflowDbPath = dbPath;
  return db;
}

export function resetWorkspace(mode: "seed" | "empty"): void {
  const db = getDb();
  db.exec(`
    DELETE FROM monthly_reviews;
    DELETE FROM hashtag_groups;
    DELETE FROM publications;
    DELETE FROM strategy_experiments;
    DELETE FROM goals;
    DELETE FROM post_metrics;
    DELETE FROM account_snapshots;
    DELETE FROM story_reminders;
    DELETE FROM ideas;
    DELETE FROM accounts;
  `);
  seedData(db, mode === "seed");
}

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// --- Mappers ---
function mapAccount(r: Record<string, unknown>): Account {
  return {
    id: String(r.id),
    name: String(r.name),
    platform: r.platform as Account["platform"],
    handle: String(r.handle),
    purpose: String(r.purpose),
    accentColor: r.accent_color as Account["accentColor"],
    connectionStatus: r.connection_status as Account["connectionStatus"],
    trendsOptIn: Boolean(r.trends_opt_in),
    prioritizeOriginalStorytelling: Boolean(r.prioritize_original_storytelling),
    lastSyncedAt: (r.last_synced_at as string | null) ?? null,
    createdAt: String(r.created_at),
  };
}

function mapPublication(r: Record<string, unknown>): Publication {
  return {
    id: String(r.id),
    ideaId: String(r.idea_id),
    accountId: String(r.account_id),
    caption: String(r.caption ?? ""),
    hashtags: parseJsonSafe<string[]>(r.hashtags_json as string | null, []),
    scheduledDate: (r.scheduled_date as string | null) ?? null,
    scheduledTime: (r.scheduled_time as string | null) ?? null,
    status: (r.status as PublicationStatus) ?? "draft",
    publishedAt: (r.published_at as string | null) ?? null,
    publishedUrl: String(r.published_url ?? ""),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapIdea(r: Record<string, unknown>, pubs: Publication[] = []): Idea {
  const legacyAccId = (r.account_id as string | null) ?? null;
  const parsedIds = parseJsonSafe<string[]>(r.account_ids_json as string | null, []);
  const accountIds = parsedIds.length > 0 ? parsedIds : legacyAccId ? [legacyAccId] : [];
  const rawWorkspace = parseJsonSafe<Partial<CreativeWorkspace>>(
    r.creative_workspace_json as string | null,
    {}
  );

  return {
    id: String(r.id),
    title: String(r.title),
    description: String(r.description ?? ""),
    rawNote: String(r.raw_note ?? ""),
    category: (r.category as ContentCategory) || "other",
    accountId: accountIds[0] ?? legacyAccId,
    accountIds,
    status: r.status as IdeaStatus,
    audience: String(r.audience ?? ""),
    intendedMessage: String(r.intended_message ?? ""),
    format: String(r.format ?? ""),
    notes: String(r.notes ?? ""),
    hook: String(r.hook ?? ""),
    scriptOutline: String(r.script_outline ?? ""),
    caption: String(r.caption ?? ""),
    hashtags: parseJsonSafe<string[]>(r.hashtags_json as string | null, []),
    researchLinks: parseJsonSafe<string[]>(r.research_links_json as string | null, []),
    scheduledDate: (r.scheduled_date as string | null) ?? null,
    scheduledTime: (r.scheduled_time as string | null) ?? null,
    publishedAt: (r.published_at as string | null) ?? null,
    publishedUrl: String(r.published_url ?? ""),
    aiRecommendation: parseJsonSafe<AIRecommendation | null>(
      r.ai_recommendation_json as string | null,
      null
    ),
    creativeWorkspace: {
      ...EMPTY_WORKSPACE,
      ...rawWorkspace,
      scenes: Array.isArray(rawWorkspace.scenes) ? rawWorkspace.scenes : [],
      chatHistory: Array.isArray(rawWorkspace.chatHistory) ? rawWorkspace.chatHistory : [],
    },
    publications: pubs,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapHashtagGroup(r: Record<string, unknown>): HashtagGroup {
  return {
    id: String(r.id),
    name: String(r.name),
    tier: r.tier as HashtagGroup["tier"],
    platform: r.platform as HashtagGroup["platform"],
    tags: parseJsonSafe<string[]>(r.tags_json as string | null, []),
    createdAt: String(r.created_at),
  };
}

function mapMonthlyReview(r: Record<string, unknown>): MonthlyReview {
  return {
    id: String(r.id),
    month: String(r.month),
    accountId: String(r.account_id),
    achieved: parseJsonSafe<string[]>(r.achieved_json as string | null, []),
    improved: parseJsonSafe<string[]>(r.improved_json as string | null, []),
    declined: parseJsonSafe<string[]>(r.declined_json as string | null, []),
    changesToMake: parseJsonSafe<string[]>(r.changes_json as string | null, []),
    nextGoalsSummary: parseJsonSafe<string[]>(r.next_goals_json as string | null, []),
    generatedAt: String(r.generated_at),
  };
}

function mapStory(r: Record<string, unknown>): StoryReminder {
  return {
    id: String(r.id),
    title: String(r.title),
    accountId: (r.account_id as string | null) ?? null,
    cadence: r.cadence as StoryReminder["cadence"],
    preferredTime: String(r.preferred_time ?? "10:00"),
    lastDoneDate: (r.last_done_date as string | null) ?? null,
    snoozedUntil: (r.snoozed_until as string | null) ?? null,
    dismissed: Boolean(r.dismissed),
    createdAt: String(r.created_at),
  };
}

function mapSnapshot(r: Record<string, unknown>): AccountSnapshot {
  return {
    id: String(r.id),
    accountId: String(r.account_id),
    snapshotDate: String(r.snapshot_date),
    followers: (r.followers as number | null) ?? null,
    views: (r.views as number | null) ?? null,
    reach: (r.reach as number | null) ?? null,
    interactions: (r.interactions as number | null) ?? null,
    denominatorType: r.denominator_type as AccountSnapshot["denominatorType"],
    postsPublished: (r.posts_published as number | null) ?? null,
    source: r.source as AccountSnapshot["source"],
    notes: String(r.notes ?? ""),
    createdAt: String(r.created_at),
  };
}

function mapPostMetric(r: Record<string, unknown>): PostMetric {
  return {
    id: String(r.id),
    accountId: String(r.account_id),
    ideaId: (r.idea_id as string | null) ?? null,
    title: String(r.title),
    publishedDate: String(r.published_date),
    postUrl: String(r.post_url ?? ""),
    format: String(r.format ?? ""),
    category: (r.category as ContentCategory) || "other",
    views: (r.views as number | null) ?? null,
    reach: (r.reach as number | null) ?? null,
    likes: (r.likes as number | null) ?? null,
    comments: (r.comments as number | null) ?? null,
    shares: (r.shares as number | null) ?? null,
    saves: (r.saves as number | null) ?? null,
    denominatorType: r.denominator_type as PostMetric["denominatorType"],
    avgWatchTimeSec: (r.avg_watch_time_sec as number | null) ?? null,
    durationSec: (r.duration_sec as number | null) ?? null,
    completionRate: (r.completion_rate as number | null) ?? null,
    followerConversion: (r.follower_conversion as number | null) ?? null,
    nonFollowerPct: (r.non_follower_pct as number | null) ?? null,
    hashtags: parseJsonSafe<string[]>(r.hashtags_json as string | null, []),
    source: r.source as PostMetric["source"],
    notes: String(r.notes ?? ""),
    createdAt: String(r.created_at),
  };
}

function mapGoal(r: Record<string, unknown>): Goal {
  return {
    id: String(r.id),
    accountId: String(r.account_id),
    metricType: r.metric_type as Goal["metricType"],
    title: String(r.title),
    targetValue: Number(r.target_value),
    baselineValue: Number(r.baseline_value ?? 0),
    currentValue: (r.current_value as number | null) ?? null,
    deadline: String(r.deadline),
    notes: String(r.notes ?? ""),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapStrategy(r: Record<string, unknown>): StrategyExperiment {
  return {
    id: String(r.id),
    accountId: String(r.account_id),
    kind: r.kind as StrategyExperiment["kind"],
    title: String(r.title),
    evidence: String(r.evidence),
    whyItMatters: String(r.why_it_matters),
    suggestedExperiment: String(r.suggested_experiment),
    status: r.status as StrategyExperiment["status"],
    hashtags: parseJsonSafe<string[]>(r.hashtags_json as string | null, []),
    createdAt: String(r.created_at),
  };
}

// --- Accounts ---
export function listAccounts(): Account[] {
  const rows = getDb()
    .prepare("SELECT * FROM accounts ORDER BY created_at ASC, name ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapAccount);
}

export function createAccount(input: {
  name: string;
  platform: Account["platform"];
  handle: string;
  purpose?: string;
}): Account {
  const id = `${input.platform}-${crypto.randomUUID().slice(0, 6)}`;
  const now = new Date().toISOString();
  const accentMap: Record<Account["platform"], Account["accentColor"]> = {
    instagram: "sage",
    tiktok: "pink",
    linkedin: "slate",
  };
  const cleanHandle = input.handle.trim().startsWith("@") || input.platform === "linkedin"
    ? input.handle.trim()
    : `@${input.handle.trim()}`;

  getDb()
    .prepare(
      `INSERT INTO accounts (
        id, name, platform, handle, purpose, accent_color, connection_status,
        trends_opt_in, prioritize_original_storytelling, last_synced_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'manual', 0, 0, NULL, ?)`
    )
    .run(
      id,
      input.name.trim(),
      input.platform,
      cleanHandle,
      (input.purpose ?? "").trim() || `${input.platform} creator account`,
      accentMap[input.platform],
      now
    );

  const row = getDb()
    .prepare("SELECT * FROM accounts WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapAccount(row);
}

export function updateAccount(
  id: string,
  patch: Partial<
    Pick<
      Account,
      "name" | "handle" | "purpose" | "trendsOptIn" | "prioritizeOriginalStorytelling" | "connectionStatus" | "lastSyncedAt"
    >
  >
): Account | null {
  const existing = getDb()
    .prepare("SELECT * FROM accounts WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!existing) return null;
  const cur = mapAccount(existing);
  const next = {
    name: patch.name ?? cur.name,
    handle: patch.handle ?? cur.handle,
    purpose: patch.purpose ?? cur.purpose,
    trendsOptIn: patch.trendsOptIn !== undefined ? patch.trendsOptIn : cur.trendsOptIn,
    prioritizeOriginalStorytelling:
      patch.prioritizeOriginalStorytelling !== undefined
        ? patch.prioritizeOriginalStorytelling
        : cur.prioritizeOriginalStorytelling,
    connectionStatus: patch.connectionStatus ?? cur.connectionStatus,
    lastSyncedAt: patch.lastSyncedAt !== undefined ? patch.lastSyncedAt : cur.lastSyncedAt,
  };
  getDb()
    .prepare(
      `UPDATE accounts SET
        name = ?, handle = ?, purpose = ?, trends_opt_in = ?,
        prioritize_original_storytelling = ?, connection_status = ?, last_synced_at = ?
       WHERE id = ?`
    )
    .run(
      next.name,
      next.handle,
      next.purpose,
      next.trendsOptIn ? 1 : 0,
      next.prioritizeOriginalStorytelling ? 1 : 0,
      next.connectionStatus,
      next.lastSyncedAt,
      id
    );
  const updated = getDb()
    .prepare("SELECT * FROM accounts WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapAccount(updated);
}

// --- Publications ---
export function listPublications(ideaId?: string): Publication[] {
  const rows = (
    ideaId
      ? getDb()
          .prepare("SELECT * FROM publications WHERE idea_id = ? ORDER BY scheduled_date ASC, created_at ASC")
          .all(ideaId)
      : getDb()
          .prepare("SELECT * FROM publications ORDER BY scheduled_date ASC, created_at ASC")
          .all()
  ) as Array<Record<string, unknown>>;
  return rows.map(mapPublication);
}

export function upsertPublication(input: {
  id?: string;
  ideaId: string;
  accountId: string;
  caption?: string;
  hashtags?: string[];
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  status?: PublicationStatus;
  publishedAt?: string | null;
  publishedUrl?: string;
}): Publication {
  const db = getDb();
  const now = new Date().toISOString();

  const existingRow = input.id
    ? (db.prepare("SELECT * FROM publications WHERE id = ?").get(input.id) as Record<string, unknown> | undefined)
    : (db
        .prepare("SELECT * FROM publications WHERE idea_id = ? AND account_id = ?")
        .get(input.ideaId, input.accountId) as Record<string, unknown> | undefined);

  if (existingRow) {
    const cur = mapPublication(existingRow);
    const next = {
      caption: input.caption ?? cur.caption,
      hashtags: input.hashtags ?? cur.hashtags,
      scheduledDate: input.scheduledDate !== undefined ? input.scheduledDate : cur.scheduledDate,
      scheduledTime: input.scheduledTime !== undefined ? input.scheduledTime : cur.scheduledTime,
      status: input.status ?? cur.status,
      publishedAt: input.publishedAt !== undefined ? input.publishedAt : cur.publishedAt,
      publishedUrl: input.publishedUrl ?? cur.publishedUrl,
    };
    db.prepare(
      `UPDATE publications SET
        caption = ?, hashtags_json = ?, scheduled_date = ?, scheduled_time = ?,
        status = ?, published_at = ?, published_url = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      next.caption,
      JSON.stringify(next.hashtags),
      next.scheduledDate,
      next.scheduledTime,
      next.status,
      next.publishedAt,
      next.publishedUrl,
      now,
      cur.id
    );
    const row = db.prepare("SELECT * FROM publications WHERE id = ?").get(cur.id) as Record<string, unknown>;
    return mapPublication(row);
  }

  const id = `pub-${crypto.randomUUID().slice(0, 8)}`;
  const status: PublicationStatus = input.status ?? (input.scheduledDate ? "scheduled" : "draft");
  db.prepare(
    `INSERT INTO publications (
      id, idea_id, account_id, caption, hashtags_json, scheduled_date,
      scheduled_time, status, published_at, published_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.ideaId,
    input.accountId,
    input.caption ?? "",
    JSON.stringify(input.hashtags ?? []),
    input.scheduledDate ?? null,
    input.scheduledTime ?? null,
    status,
    input.publishedAt ?? null,
    input.publishedUrl ?? "",
    now,
    now
  );
  const row = db.prepare("SELECT * FROM publications WHERE id = ?").get(id) as Record<string, unknown>;
  return mapPublication(row);
}

export function deletePublication(id: string): boolean {
  const res = getDb().prepare("DELETE FROM publications WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Ideas ---
export function listIdeas(): Idea[] {
  const rows = getDb()
    .prepare("SELECT * FROM ideas ORDER BY updated_at DESC")
    .all() as Array<Record<string, unknown>>;
  const allPubs = listPublications();
  const pubsByIdea = new Map<string, Publication[]>();
  for (const p of allPubs) {
    const arr = pubsByIdea.get(p.ideaId) ?? [];
    arr.push(p);
    pubsByIdea.set(p.ideaId, arr);
  }
  return rows.map((r) => mapIdea(r, pubsByIdea.get(String(r.id)) ?? []));
}

export function getIdea(id: string): Idea | null {
  const row = getDb()
    .prepare("SELECT * FROM ideas WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return mapIdea(row, listPublications(id));
}

export function createIdea(
  input: Partial<Omit<Idea, "id" | "createdAt" | "updatedAt" | "publications">> & {
    title?: string;
    description?: string;
    rawNote?: string;
  }
): Idea {
  const id = `idea-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const rawNote = (input.rawNote ?? "").trim();
  const fallbackTitle = rawNote ? rawNote.split(/\n/)[0].slice(0, 72) : "Untitled idea";
  const title = (input.title ?? "").trim() || fallbackTitle;
  const description = (input.description ?? "").trim() || rawNote;
  const accountIds =
    input.accountIds && input.accountIds.length > 0
      ? input.accountIds
      : input.accountId
      ? [input.accountId]
      : [];
  const primaryAccountId = accountIds[0] ?? null;
  const status: IdeaStatus = input.status ?? (input.scheduledDate ? "scheduled" : "idea");

  getDb()
    .prepare(
      `INSERT INTO ideas (
        id, title, description, raw_note, category, account_id, account_ids_json, status,
        audience, intended_message, format, notes, hook, script_outline, caption,
        hashtags_json, research_links_json, scheduled_date, scheduled_time, published_at,
        published_url, ai_recommendation_json, creative_workspace_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      title,
      description,
      rawNote,
      input.category ?? "other",
      primaryAccountId,
      JSON.stringify(accountIds),
      status,
      input.audience ?? "",
      input.intendedMessage ?? "",
      input.format ?? "",
      input.notes ?? "",
      input.hook ?? "",
      input.scriptOutline ?? "",
      input.caption ?? "",
      JSON.stringify(input.hashtags ?? []),
      JSON.stringify(input.researchLinks ?? []),
      input.scheduledDate ?? null,
      input.scheduledTime ?? null,
      input.publishedAt ?? null,
      input.publishedUrl ?? "",
      input.aiRecommendation ? JSON.stringify(input.aiRecommendation) : null,
      JSON.stringify(input.creativeWorkspace ?? EMPTY_WORKSPACE),
      now,
      now
    );
  return getIdea(id)!;
}

export function updateIdea(
  id: string,
  patch: Partial<Omit<Idea, "id" | "createdAt" | "publications">>
): Idea | null {
  const cur = getIdea(id);
  if (!cur) return null;
  const now = new Date().toISOString();
  const nextAccountIds =
    patch.accountIds !== undefined
      ? patch.accountIds
      : patch.accountId !== undefined
      ? patch.accountId
        ? [patch.accountId]
        : []
      : cur.accountIds;
  const nextPrimary = nextAccountIds[0] ?? null;

  const next = {
    ...cur,
    ...patch,
    accountId: nextPrimary,
    accountIds: nextAccountIds,
    hashtags: patch.hashtags ?? cur.hashtags,
    researchLinks: patch.researchLinks ?? cur.researchLinks,
    aiRecommendation:
      patch.aiRecommendation !== undefined ? patch.aiRecommendation : cur.aiRecommendation,
    creativeWorkspace: patch.creativeWorkspace
      ? { ...cur.creativeWorkspace, ...patch.creativeWorkspace }
      : cur.creativeWorkspace,
    updatedAt: now,
  };

  getDb()
    .prepare(
      `UPDATE ideas SET
        title = ?, description = ?, raw_note = ?, category = ?, account_id = ?, account_ids_json = ?,
        status = ?, audience = ?, intended_message = ?, format = ?, notes = ?, hook = ?,
        script_outline = ?, caption = ?, hashtags_json = ?, research_links_json = ?,
        scheduled_date = ?, scheduled_time = ?, published_at = ?, published_url = ?,
        ai_recommendation_json = ?, creative_workspace_json = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(
      next.title,
      next.description,
      next.rawNote,
      next.category,
      next.accountId,
      JSON.stringify(next.accountIds),
      next.status,
      next.audience,
      next.intendedMessage,
      next.format,
      next.notes,
      next.hook,
      next.scriptOutline,
      next.caption,
      JSON.stringify(next.hashtags),
      JSON.stringify(next.researchLinks),
      next.scheduledDate,
      next.scheduledTime,
      next.publishedAt,
      next.publishedUrl,
      next.aiRecommendation ? JSON.stringify(next.aiRecommendation) : null,
      JSON.stringify(next.creativeWorkspace),
      next.updatedAt,
      id
    );
  return getIdea(id);
}

export function deleteIdea(id: string): boolean {
  const res = getDb().prepare("DELETE FROM ideas WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Hashtag Groups ---
export function listHashtagGroups(): HashtagGroup[] {
  const rows = getDb()
    .prepare("SELECT * FROM hashtag_groups ORDER BY tier ASC, created_at ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapHashtagGroup);
}

export function createHashtagGroup(input: {
  name: string;
  tier: HashtagGroup["tier"];
  platform: HashtagGroup["platform"];
  tags: string[];
}): HashtagGroup {
  const id = `hg-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO hashtag_groups (id, name, tier, platform, tags_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(id, input.name.trim(), input.tier, input.platform, JSON.stringify(input.tags), now);
  const row = getDb()
    .prepare("SELECT * FROM hashtag_groups WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapHashtagGroup(row);
}

export function deleteHashtagGroup(id: string): boolean {
  const res = getDb().prepare("DELETE FROM hashtag_groups WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Monthly Reviews ---
export function listMonthlyReviews(): MonthlyReview[] {
  const rows = getDb()
    .prepare("SELECT * FROM monthly_reviews ORDER BY month DESC, generated_at DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapMonthlyReview);
}

export function saveMonthlyReview(input: Omit<MonthlyReview, "id">): MonthlyReview {
  const id = `rev-${crypto.randomUUID().slice(0, 8)}`;
  getDb()
    .prepare(
      `INSERT INTO monthly_reviews (
        id, month, account_id, achieved_json, improved_json, declined_json,
        changes_json, next_goals_json, generated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.month,
      input.accountId,
      JSON.stringify(input.achieved),
      JSON.stringify(input.improved),
      JSON.stringify(input.declined),
      JSON.stringify(input.changesToMake),
      JSON.stringify(input.nextGoalsSummary),
      input.generatedAt
    );
  const row = getDb()
    .prepare("SELECT * FROM monthly_reviews WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapMonthlyReview(row);
}

// --- Stories ---
export function listStories(): StoryReminder[] {
  const rows = getDb()
    .prepare("SELECT * FROM story_reminders ORDER BY dismissed ASC, created_at DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapStory);
}

export function createStory(input: {
  title: string;
  accountId?: string | null;
  cadence?: StoryReminder["cadence"];
  preferredTime?: string;
}): StoryReminder {
  const id = `story-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO story_reminders (
        id, title, account_id, cadence, preferred_time, last_done_date, snoozed_until, dismissed, created_at
      ) VALUES (?, ?, ?, ?, ?, NULL, NULL, 0, ?)`
    )
    .run(
      id,
      input.title.trim(),
      input.accountId ?? null,
      input.cadence ?? "daily",
      input.preferredTime ?? "10:00",
      now
    );
  const row = getDb()
    .prepare("SELECT * FROM story_reminders WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapStory(row);
}

export function updateStory(
  id: string,
  patch: Partial<Omit<StoryReminder, "id" | "createdAt">>
): StoryReminder | null {
  const row = getDb()
    .prepare("SELECT * FROM story_reminders WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const cur = mapStory(row);
  const next = {
    title: patch.title ?? cur.title,
    accountId: patch.accountId !== undefined ? patch.accountId : cur.accountId,
    cadence: patch.cadence ?? cur.cadence,
    preferredTime: patch.preferredTime ?? cur.preferredTime,
    lastDoneDate: patch.lastDoneDate !== undefined ? patch.lastDoneDate : cur.lastDoneDate,
    snoozedUntil: patch.snoozedUntil !== undefined ? patch.snoozedUntil : cur.snoozedUntil,
    dismissed: patch.dismissed !== undefined ? patch.dismissed : cur.dismissed,
  };
  getDb()
    .prepare(
      `UPDATE story_reminders SET
        title = ?, account_id = ?, cadence = ?, preferred_time = ?,
        last_done_date = ?, snoozed_until = ?, dismissed = ?
       WHERE id = ?`
    )
    .run(
      next.title,
      next.accountId,
      next.cadence,
      next.preferredTime,
      next.lastDoneDate,
      next.snoozedUntil,
      next.dismissed ? 1 : 0,
      id
    );
  const updated = getDb()
    .prepare("SELECT * FROM story_reminders WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapStory(updated);
}

export function deleteStory(id: string): boolean {
  const res = getDb().prepare("DELETE FROM story_reminders WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Snapshots ---
export function listSnapshots(): AccountSnapshot[] {
  const rows = getDb()
    .prepare("SELECT * FROM account_snapshots ORDER BY snapshot_date ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapSnapshot);
}

export function createSnapshot(
  input: Omit<AccountSnapshot, "id" | "createdAt">
): AccountSnapshot {
  const id = `snap-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO account_snapshots (
        id, account_id, snapshot_date, followers, views, reach, interactions,
        denominator_type, posts_published, source, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.accountId,
      input.snapshotDate,
      input.followers,
      input.views,
      input.reach,
      input.interactions,
      input.denominatorType,
      input.postsPublished,
      input.source,
      input.notes ?? "",
      now
    );
  getDb()
    .prepare("UPDATE accounts SET last_synced_at = ? WHERE id = ?")
    .run(input.snapshotDate, input.accountId);
  const row = getDb()
    .prepare("SELECT * FROM account_snapshots WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapSnapshot(row);
}

// --- Post Metrics ---
export function listPostMetrics(): PostMetric[] {
  const rows = getDb()
    .prepare("SELECT * FROM post_metrics ORDER BY published_date DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapPostMetric);
}

export function createPostMetric(
  input: Omit<PostMetric, "id" | "createdAt">
): PostMetric {
  const id = `post-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO post_metrics (
        id, account_id, idea_id, title, published_date, post_url, format, category,
        views, reach, likes, comments, shares, saves, denominator_type,
        avg_watch_time_sec, duration_sec, completion_rate, follower_conversion, non_follower_pct,
        hashtags_json, source, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.accountId,
      input.ideaId,
      input.title.trim(),
      input.publishedDate,
      input.postUrl ?? "",
      input.format ?? "",
      input.category ?? "other",
      input.views,
      input.reach,
      input.likes,
      input.comments,
      input.shares,
      input.saves,
      input.denominatorType,
      input.avgWatchTimeSec,
      input.durationSec,
      input.completionRate ?? null,
      input.followerConversion ?? null,
      input.nonFollowerPct ?? null,
      JSON.stringify(input.hashtags ?? []),
      input.source,
      input.notes ?? "",
      now
    );
  getDb()
    .prepare("UPDATE accounts SET last_synced_at = ? WHERE id = ?")
    .run(input.publishedDate, input.accountId);
  const row = getDb()
    .prepare("SELECT * FROM post_metrics WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapPostMetric(row);
}

// --- Goals ---
export function listGoals(): Goal[] {
  const rows = getDb()
    .prepare("SELECT * FROM goals ORDER BY deadline ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapGoal);
}

export function createGoal(
  input: Omit<Goal, "id" | "createdAt" | "updatedAt">
): Goal {
  const id = `goal-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO goals (
        id, account_id, metric_type, title, target_value, baseline_value,
        current_value, deadline, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.accountId,
      input.metricType,
      input.title.trim(),
      input.targetValue,
      input.baselineValue,
      input.currentValue,
      input.deadline,
      input.notes ?? "",
      now,
      now
    );
  const row = getDb()
    .prepare("SELECT * FROM goals WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapGoal(row);
}

export function updateGoal(
  id: string,
  patch: Partial<Omit<Goal, "id" | "createdAt">>
): Goal | null {
  const row = getDb()
    .prepare("SELECT * FROM goals WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const cur = mapGoal(row);
  const now = new Date().toISOString();
  const next = { ...cur, ...patch, updatedAt: now };
  getDb()
    .prepare(
      `UPDATE goals SET
        account_id = ?, metric_type = ?, title = ?, target_value = ?,
        baseline_value = ?, current_value = ?, deadline = ?, notes = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(
      next.accountId,
      next.metricType,
      next.title,
      next.targetValue,
      next.baselineValue,
      next.currentValue,
      next.deadline,
      next.notes,
      next.updatedAt,
      id
    );
  const updated = getDb()
    .prepare("SELECT * FROM goals WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapGoal(updated);
}

export function deleteGoal(id: string): boolean {
  const res = getDb().prepare("DELETE FROM goals WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Strategy ---
export function listStrategyExperiments(): StrategyExperiment[] {
  const rows = getDb()
    .prepare("SELECT * FROM strategy_experiments ORDER BY created_at DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapStrategy);
}

export function createStrategyExperiment(
  input: Omit<StrategyExperiment, "id" | "createdAt">
): StrategyExperiment {
  const id = `strat-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO strategy_experiments (
        id, account_id, kind, title, evidence, why_it_matters,
        suggested_experiment, status, hashtags_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.accountId,
      input.kind,
      input.title.trim(),
      input.evidence.trim(),
      input.whyItMatters.trim(),
      input.suggestedExperiment.trim(),
      input.status ?? "active",
      JSON.stringify(input.hashtags ?? []),
      now
    );
  const row = getDb()
    .prepare("SELECT * FROM strategy_experiments WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapStrategy(row);
}

export function updateStrategyExperiment(
  id: string,
  patch: Partial<Omit<StrategyExperiment, "id" | "createdAt">>
): StrategyExperiment | null {
  const row = getDb()
    .prepare("SELECT * FROM strategy_experiments WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const cur = mapStrategy(row);
  const next = { ...cur, ...patch, hashtags: patch.hashtags ?? cur.hashtags };
  getDb()
    .prepare(
      `UPDATE strategy_experiments SET
        account_id = ?, kind = ?, title = ?, evidence = ?, why_it_matters = ?,
        suggested_experiment = ?, status = ?, hashtags_json = ?
       WHERE id = ?`
    )
    .run(
      next.accountId,
      next.kind,
      next.title,
      next.evidence,
      next.whyItMatters,
      next.suggestedExperiment,
      next.status,
      JSON.stringify(next.hashtags),
      id
    );
  const updated = getDb()
    .prepare("SELECT * FROM strategy_experiments WHERE id = ?")
    .get(id) as Record<string, unknown>;
  return mapStrategy(updated);
}

export function deleteStrategyExperiment(id: string): boolean {
  const res = getDb().prepare("DELETE FROM strategy_experiments WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Settings ---
export function getSettings(): WorkspaceSettings {
  const row = getDb()
    .prepare("SELECT value_json FROM settings WHERE key = 'workspace'")
    .get() as { value_json: string } | undefined;
  const parsed = parseJsonSafe<WorkspaceSettings>(
    row?.value_json ?? null,
    DEFAULT_SETTINGS
  );
  const hasLlmKey = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
  return {
    ...parsed,
    aiModeLabel: hasLlmKey
      ? process.env.GEMINI_API_KEY
        ? "Gemini API (Server-Side Key Active)"
        : "OpenAI API (Server-Side Key Active)"
      : "Local Intelligence (Optional GEMINI_API_KEY in .env.local)",
  };
}

export function updateSettings(patch: Partial<WorkspaceSettings>): WorkspaceSettings {
  const cur = getSettings();
  const next: WorkspaceSettings = {
    ...cur,
    ...patch,
  };
  getDb()
    .prepare("INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)")
    .run("workspace", JSON.stringify(next));
  return getSettings();
}
