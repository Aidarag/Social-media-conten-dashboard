"use client";

import { useEffect, useState, useCallback } from "react";
import type { Account, Goal, GoalMetricType, MonthlyReview } from "@/lib/types";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { GoalProgressBar } from "@/components/ui/GoalProgressBar";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState } from "@/components/ui/EmptyState";
import { Check, FileText, Plus, Sparkles, Target, Trash2, X } from "lucide-react";

const METRIC_LABELS: Record<GoalMetricType, string> = {
  followers: "Follower growth",
  posting_consistency: "Posting consistency (%)",
  avg_views: "Average views",
  avg_likes: "Average likes",
  engagement_rate: "Engagement rate (%)",
  watch_time: "Average watch time (sec)",
  retention: "Audience retention / completion (%)",
  views: "Total views",
  posts_per_week: "Posts / week",
};

interface GoalSuggestion {
  accountId: string;
  accountName: string;
  metricType: GoalMetricType;
  title: string;
  baselineValue: number;
  targetValue: number;
  deadline: string;
  rationale: string;
}

function daysUntil(deadline: string): number {
  const now = new Date();
  const target = new Date(deadline + "T00:00:00");
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export default function GoalsPage() {
  const { selectedAccountId } = useWorkspace();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [reviews, setReviews] = useState<MonthlyReview[]>([]);
  const [suggestions, setSuggestions] = useState<GoalSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    accountId: "",
    metricType: "followers" as GoalMetricType,
    title: "",
    targetValue: "",
    baselineValue: "",
    deadline: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10),
    notes: "",
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [goalsRes, ovRes, revRes] = await Promise.all([
        fetch("/api/goals"),
        fetch("/api/overview"),
        fetch("/api/goals/ai"),
      ]);
      const [goalsData, ovData, revData] = await Promise.all([
        goalsRes.json(),
        ovRes.json(),
        revRes.json(),
      ]);
      setGoals(Array.isArray(goalsData) ? goalsData : []);
      setAccounts(ovData.accounts ?? []);
      setReviews(Array.isArray(revData) ? revData : []);
      if (ovData.accounts?.length) {
        setForm((f) => (f.accountId ? f : { ...f, accountId: ovData.accounts[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          targetValue: Number(form.targetValue),
          baselineValue: Number(form.baselineValue || 0),
          currentValue: Number(form.baselineValue || 0),
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setGoals((prev) => [created, ...prev]);
        setAddOpen(false);
        setForm((f) => ({ ...f, title: "", targetValue: "", baselineValue: "", notes: "" }));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/goals?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }

  async function handleSuggestGoals() {
    setSuggestLoading(true);
    try {
      const res = await fetch("/api/goals/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suggest", accountId: selectedAccountId }),
      });
      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.suggestions ?? []);
      }
    } finally {
      setSuggestLoading(false);
    }
  }

  async function acceptSuggestion(s: GoalSuggestion, idx: number) {
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId: s.accountId,
        metricType: s.metricType,
        title: s.title,
        baselineValue: s.baselineValue,
        currentValue: s.baselineValue,
        targetValue: s.targetValue,
        deadline: s.deadline,
        notes: s.rationale,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setGoals((prev) => [created, ...prev]);
      setSuggestions((prev) => prev.filter((_, i) => i !== idx));
    }
  }

  async function handleGenerateReview() {
    setReviewLoading(true);
    try {
      const res = await fetch("/api/goals/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "review", accountId: selectedAccountId }),
      });
      if (res.ok) {
        const created = await res.json();
        setReviews((prev) => [created, ...prev]);
      }
    } finally {
      setReviewLoading(false);
    }
  }

  const visibleAccounts =
    selectedAccountId === "all" ? accounts : accounts.filter((a) => a.id === selectedAccountId);
  const goalsByAccount = visibleAccounts
    .map((account) => ({
      account,
      goals: goals.filter((g) => g.accountId === account.id),
    }))
    .filter((g) => g.goals.length > 0);

  const inputStyle = { background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" };
  const inputClass = "w-full rounded-xl px-3 py-2 text-sm outline-none";

  return (
    <div className="px-5 sm:px-8 pb-12 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>Goals</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Realistic monthly targets grounded in your actual pace, plus end-of-month reviews.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={suggestLoading}
            onClick={handleSuggestGoals}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border"
            style={{ background: "var(--blush-50)", border: "1px solid var(--blush-200)", color: "var(--forest-950)" }}
          >
            {suggestLoading ? <Spinner size={12} /> : <Sparkles size={12} />}
            AI Suggest Goals
          </button>
          <button
            type="button"
            disabled={reviewLoading}
            onClick={handleGenerateReview}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
          >
            {reviewLoading ? <Spinner size={12} /> : <FileText size={12} />}
            Generate Month Review
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white"
            style={{ background: "var(--forest-900)" }}
          >
            <Plus size={14} />
            New Goal
          </button>
        </div>
      </div>

      {/* AI Goal Suggestions (Accept / Reject) */}
      {suggestions.length > 0 && (
        <section className="panel-enter rounded-[22px] p-5 space-y-3" style={{ background: "var(--blush-50)", border: "1px solid var(--blush-200)" }}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: "var(--forest-950)" }}>
              AI Suggested Achievable Goals ({suggestions.length})
            </span>
            <button type="button" onClick={() => setSuggestions([])} className="text-xs" style={{ color: "var(--text-muted)" }}>
              Dismiss all
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestions.map((s, idx) => (
              <div key={`${s.accountId}-${s.metricType}-${idx}`} className="rounded-2xl p-4 space-y-2" style={{ background: "white" }}>
                <p className="text-[11px] font-semibold" style={{ color: "var(--forest-800)" }}>{s.accountName}</p>
                <p className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>{s.title}</p>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{s.rationale}</p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => acceptSuggestion(s, idx)}
                    className="btn-press inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ background: "var(--forest-900)" }}
                  >
                    <Check size={11} /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => setSuggestions((prev) => prev.filter((_, i) => i !== idx))}
                    className="btn-press inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium"
                    style={{ background: "var(--bg-subtle)", color: "var(--text-muted)" }}
                  >
                    <X size={11} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Goals by Account */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner size={28} /></div>
      ) : goalsByAccount.length === 0 ? (
        <EmptyState
          icon={<Target size={22} />}
          title="No goals yet"
          description="Create a monthly goal or click AI Suggest Goals."
        />
      ) : (
        <div className="space-y-8">
          {goalsByAccount.map(({ account, goals: accGoals }) => (
            <div key={account.id}>
              <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
                {account.name} <span className="font-normal text-xs" style={{ color: "var(--text-muted)" }}>{account.handle}</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {accGoals.map((goal) => {
                  const cur = goal.currentValue ?? goal.baselineValue;
                  const range = goal.targetValue - goal.baselineValue;
                  const pct = range > 0 ? Math.min(100, Math.max(0, Math.round(((cur - goal.baselineValue) / range) * 100))) : 0;
                  const remaining = Math.max(0, Number((goal.targetValue - cur).toFixed(1)));
                  const days = daysUntil(goal.deadline);

                  return (
                    <div key={goal.id} className="rounded-[22px] p-5 space-y-3" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>{goal.title}</h3>
                          <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>{METRIC_LABELS[goal.metricType]}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}>
                            {days < 0 ? `${Math.abs(days)}d past` : `${days}d left`}
                          </span>
                          <button type="button" onClick={() => handleDelete(goal.id)} aria-label="Delete goal" className="btn-press p-1 rounded-lg" style={{ color: "var(--text-muted)" }}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 text-center rounded-xl p-2.5" style={{ background: "var(--bg-canvas)" }}>
                        <div>
                          <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Start</p>
                          <p className="font-mono-num text-xs font-semibold">{goal.baselineValue.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Current</p>
                          <p className="font-mono-num text-xs font-bold" style={{ color: "var(--forest-900)" }}>{cur.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Target</p>
                          <p className="font-mono-num text-xs font-semibold">{goal.targetValue.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>Left</p>
                          <p className="font-mono-num text-xs font-semibold" style={{ color: "var(--blush-700)" }}>{remaining.toLocaleString()}</p>
                        </div>
                      </div>

                      <GoalProgressBar value={cur} baseline={goal.baselineValue} target={goal.targetValue} />
                      <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--text-muted)" }}>
                        <span>{pct}% complete</span>
                        <span>Deadline {goal.deadline}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* End-of-Month Reviews */}
      {reviews.length > 0 && (
        <section className="rounded-[22px] p-6 space-y-4" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
          <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            End-of-Month Reviews
          </h2>
          {reviews.slice(0, 2).map((rev) => (
            <div key={rev.id} className="rounded-2xl p-4 space-y-2.5" style={{ background: "var(--bg-canvas)" }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold" style={{ color: "var(--forest-900)" }}>Month: {rev.month}</span>
                <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Generated {new Date(rev.generatedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="font-semibold mb-1" style={{ color: "var(--forest-800)" }}>Achieved & Improved</p>
                  <ul className="space-y-1 list-disc pl-4" style={{ color: "var(--text-secondary)" }}>
                    {[...rev.achieved, ...rev.improved].slice(0, 4).map((line, i) => <li key={i}>{line}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold mb-1" style={{ color: "var(--blush-700)" }}>Changes & Next Month</p>
                  <ul className="space-y-1 list-disc pl-4" style={{ color: "var(--text-secondary)" }}>
                    {[...rev.changesToMake, ...rev.nextGoalsSummary].slice(0, 4).map((line, i) => <li key={i}>{line}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Add Goal Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Monthly Goal" size="md">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Account *</label>
            <select value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })} className={inputClass} style={inputStyle} required>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Goal Title *</label>
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} style={inputStyle} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Metric</label>
              <select value={form.metricType} onChange={(e) => setForm({ ...form, metricType: e.target.value as GoalMetricType })} className={inputClass} style={inputStyle}>
                {(["followers", "posting_consistency", "avg_views", "avg_likes", "engagement_rate", "watch_time", "retention"] as GoalMetricType[]).map((k) => (
                  <option key={k} value={k}>{METRIC_LABELS[k]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Deadline *</label>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className={inputClass} style={inputStyle} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Starting Value *</label>
              <input type="number" step="any" value={form.baselineValue} onChange={(e) => setForm({ ...form, baselineValue: e.target.value })} className={inputClass} style={inputStyle} required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Target Value *</label>
              <input type="number" step="any" value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: e.target.value })} className={inputClass} style={inputStyle} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-press px-4 py-2 rounded-full text-xs font-medium border" style={{ border: "1px solid var(--border-subtle)" }}>Cancel</button>
            <button type="submit" disabled={saving} className="btn-press px-5 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-2" style={{ background: "var(--forest-900)" }}>
              {saving && <Spinner size={13} />} Save Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
