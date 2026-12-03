export type Platform = "tiktok" | "instagram" | "linkedin";

export type IdeaStatus =
  | "idea"
  | "in_preparation"
  | "ready"
  | "scheduled"
  | "published"
  // Legacy statuses kept for seamless DB compatibility
  | "research"
  | "develop"
  | "produce";

export type PublicationStatus = "draft" | "ready" | "scheduled" | "published";

export type ContentCategory =
  | "les_aventures_de_im"
  | "daily_vlog"
  | "side_quest"
  | "dance"
  | "hair_lifestyle"
  | "professional_educational"
  | "spontaneous"
  | "other";

export type DenominatorType = "views" | "reach" | "impressions";

export type PeriodDays = 7 | 30 | 90;

export interface Account {
  id: string;
  name: string;
  platform: Platform;
  handle: string;
  purpose: string;
  accentColor: "lavender" | "pink" | "sage" | "amber" | "slate";
  connectionStatus: "manual" | "csv_import" | "api_planned";
  trendsOptIn: boolean;
  prioritizeOriginalStorytelling: boolean;
  lastSyncedAt: string | null;
  createdAt: string;
}

export interface AIRecommendation {
  generatedAt: string;
  provider: "local_rules" | "gemini" | "openai";
  summary: string;
  suggestedTitle?: string;
  suggestedDescription?: string;
  suggestedCategory?: ContentCategory;
  suggestedAudience?: string;
  recommendedAccounts: Array<{
    accountId: string;
    accountName: string;
    fitScore: number;
    dataEvidence: string;
    editorialFit: string;
  }>;
  suggestedFormat: string;
  nextSteps: string[];
  limitationsNote: string;
  status: "pending" | "accepted" | "rejected" | "skipped";
}

export interface CreativeMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface CreativeWorkspace {
  brainstorming: string;
  creativeDirection: string;
  recordingPlan: string;
  scenes: string[];
  voiceOverNotes: string;
  chatHistory: CreativeMessage[];
}

export interface Publication {
  id: string;
  ideaId: string;
  accountId: string;
  caption: string;
  hashtags: string[];
  scheduledDate: string | null; // YYYY-MM-DD
  scheduledTime: string | null; // HH:MM
  status: PublicationStatus;
  publishedAt: string | null;
  publishedUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface HashtagGroup {
  id: string;
  name: string;
  tier: "branded" | "niche_audience" | "content_specific";
  platform: Platform | "all";
  tags: string[];
  createdAt: string;
}

export interface Idea {
  id: string;
  title: string;
  description: string;
  rawNote: string; // Preserves original unstructured FR/EN thought
  category: ContentCategory;
  accountId: string | null; // Primary account (legacy compat)
  accountIds: string[]; // Multi-account support: one idea -> multiple accounts
  status: IdeaStatus;
  audience: string;
  intendedMessage: string;
  format: string;
  notes: string;
  hook: string;
  scriptOutline: string;
  caption: string;
  hashtags: string[];
  researchLinks: string[];
  scheduledDate: string | null; // YYYY-MM-DD
  scheduledTime: string | null; // HH:MM
  publishedAt: string | null;
  publishedUrl: string;
  aiRecommendation: AIRecommendation | null;
  creativeWorkspace: CreativeWorkspace;
  publications: Publication[];
  createdAt: string;
  updatedAt: string;
}

export interface StoryReminder {
  id: string;
  title: string;
  accountId: string | null;
  cadence: "daily" | "weekdays" | "weekly";
  preferredTime: string;
  lastDoneDate: string | null; // YYYY-MM-DD
  snoozedUntil: string | null; // YYYY-MM-DD
  dismissed: boolean;
  createdAt: string;
}

export interface AccountSnapshot {
  id: string;
  accountId: string;
  snapshotDate: string; // YYYY-MM-DD
  followers: number | null;
  views: number | null;
  reach: number | null;
  interactions: number | null;
  denominatorType: DenominatorType;
  postsPublished: number | null;
  source: "manual_entry" | "csv_import" | "manual_seed";
  notes: string;
  createdAt: string;
}

export interface PostMetric {
  id: string;
  accountId: string;
  ideaId: string | null;
  title: string;
  publishedDate: string; // YYYY-MM-DD
  postUrl: string;
  format: string;
  category: ContentCategory;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  denominatorType: DenominatorType;
  avgWatchTimeSec: number | null;
  durationSec: number | null;
  completionRate: number | null; // 0-100 %
  followerConversion: number | null; // new followers attributed
  nonFollowerPct: number | null; // 0-100 %
  hashtags: string[];
  source: "manual_entry" | "csv_import" | "manual_seed";
  notes: string;
  createdAt: string;
}

export type GoalMetricType =
  | "followers"
  | "posting_consistency"
  | "avg_views"
  | "avg_likes"
  | "engagement_rate"
  | "watch_time"
  | "retention"
  // Legacy aliases
  | "views"
  | "posts_per_week";

export interface Goal {
  id: string;
  accountId: string;
  metricType: GoalMetricType;
  title: string;
  targetValue: number;
  baselineValue: number;
  currentValue: number | null;
  deadline: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyReview {
  id: string;
  month: string; // YYYY-MM
  accountId: string | "all";
  achieved: string[];
  improved: string[];
  declined: string[];
  changesToMake: string[];
  nextGoalsSummary: string[];
  generatedAt: string;
}

export interface StrategyExperiment {
  id: string;
  accountId: string;
  kind: "working" | "not_working" | "improve" | "experiment";
  title: string;
  evidence: string;
  whyItMatters: string;
  suggestedExperiment: string;
  status: "active" | "completed" | "paused";
  hashtags: string[];
  createdAt: string;
}

export interface WorkspaceSettings {
  ownerName: string;
  workspaceLabel: string;
  defaultPeriodDays: PeriodDays;
  weekStartsOn: "monday" | "sunday";
  storyRemindersEnabled: boolean;
  aiModeLabel: string;
}
