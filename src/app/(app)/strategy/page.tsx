"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { Account, StrategyExperiment } from "@/lib/types";
import type { HashtagInsight, WeekdayPerformance } from "@/lib/analytics";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FlaskConical,
  Hash,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
  XCircle,
} from "lucide-react";

const QUADRANT_CONFIG = [
  {
    kind: "working" as const,
    question: "What is working?",
    icon: CheckCircle2,
    bg: "var(--forest-50)",
    color: "var(--forest-900)",
  },
  {
    kind: "not_working" as const,
    question: "What is not working?",
    icon: XCircle,
    bg: "var(--rose-50)",
    color: "var(--rose-700)",
  },
  {
    kind: "improve" as const,
    question: "What should I improve?",
    icon: Wrench,
    bg: "var(--kpi-linen-bg)",
    color: "var(--forest-950)",
  },
  {
    kind: "experiment" as const,
    question: "What should I experiment with?",
    icon: FlaskConical,
    bg: "var(--blush-50)",
    color: "var(--blush-700)",
  },
];

export default function StrategyPage() {
  const router = useRouter();
  const { selectedAccountId, refreshShell } = useWorkspace();
  const [items, setItems] = useState<StrategyExperiment[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [bestDay, setBestDay] = useState<WeekdayPerformance[]>([]);
  const [hashtags, setHashtags] = useState<HashtagInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    accountId: "",
    kind: "working" as StrategyExperiment["kind"],
    title: "",
    evidence: "",
    whyItMatters: "",
    suggestedExperiment: "",
    hashtags: "",
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [stratRes, anRes] = await Promise.all([
        fetch("/api/strategy"),
        fetch(`/api/analytics?accountId=${encodeURIComponent(selectedAccountId)}&period=30`),
      ]);
      const [stratJson, anJson] = await Promise.all([stratRes.json(), anRes.json()]);
      setItems(Array.isArray(stratJson) ? stratJson : []);
      setAccounts(anJson.accounts ?? []);
      setBestDay(anJson.bestDay ?? []);
      setHashtags(anJson.hashtagInsights ?? []);
      if (anJson.accounts?.length) {
        setForm((f) => (f.accountId ? f : { ...f, accountId: anJson.accounts[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, [selectedAccountId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.accountId || !form.title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/strategy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          status: "active",
          hashtags: form.hashtags.split(/\s+/).filter(Boolean),
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setItems((prev) => [created, ...prev]);
        setAddOpen(false);
        setForm((f) => ({ ...f, title: "", evidence: "", whyItMatters: "", suggestedExperiment: "", hashtags: "" }));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/strategy?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  async function actInPlanner(item: StrategyExperiment) {
    const res = await fetch("/api/ideas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: item.title,
        description: item.suggestedExperiment || item.evidence,
        accountIds: [item.accountId],
        hashtags: item.hashtags,
        status: "in_preparation",
        notes: `From Weekly Strategy: ${item.whyItMatters}`,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      refreshShell();
      router.push(`/planner?idea=${created.id}`);
    }
  }

  const filtered = items.filter((i) => selectedAccountId === "all" || i.accountId === selectedAccountId);
  const topDay = [...bestDay]
    .filter((d) => d.sampleSize > 0 && d.avgPrimaryVolume !== null)
    .sort((a, b) => (b.avgPrimaryVolume ?? 0) - (a.avgPrimaryVolume ?? 0))[0];

  const inputClass = "w-full rounded-xl px-3 py-2 text-sm outline-none";
  const inputStyle = { background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" };

  return (
    <div className="px-5 sm:px-8 pb-12 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Strategy
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Transform your analytics into evidence-backed decisions and a realistic weekly plan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white"
          style={{ background: "var(--forest-900)" }}
        >
          <Plus size={14} />
          Add Strategic Insight
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size={28} />
        </div>
      ) : (
        <>
          {/* 1. Posting Strategy & Hashtag Strategy */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-[22px] p-5 space-y-3" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              <div className="flex items-center gap-2">
                <Calendar size={15} style={{ color: "var(--forest-800)" }} />
                <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                  Posting Strategy
                </h2>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                <li>
                  <strong style={{ color: "var(--text-primary)" }}>Best posting window:</strong>{" "}
                  {topDay
                    ? `${topDay.weekdayLabel} currently shows the strongest average volume (${topDay.sampleSize} logged post(s), ${topDay.confidence} confidence).`
                    : "Log more posts with dates to identify your highest-performing weekday."}
                </li>
                <li>
                  <strong style={{ color: "var(--text-primary)" }}>Recommended cadence:</strong>{" "}
                  2 scripted or story-led pieces on Les Aventures de Im + 1–2 crisp Dance clips (25–32s) + 1 saveable IG Main reel + 1 thoughtful LinkedIn post per week.
                </li>
                <li>
                  <strong style={{ color: "var(--text-primary)" }}>Format focus:</strong>{" "}
                  Scripted episodes and concise dance rehearsals currently deliver the highest completion rates; trim 3–4s silent intros on spontaneous clips.
                </li>
              </ul>
            </div>

            <div className="rounded-[22px] p-5 space-y-3" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
              <div className="flex items-center gap-2">
                <Hash size={15} style={{ color: "var(--blush-600)" }} />
                <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                  Hashtag Strategy
                </h2>
              </div>
              {hashtags.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  No historical hashtag performance logged yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {hashtags.slice(0, 5).map((h) => (
                    <div key={h.tag} className="flex items-center justify-between text-xs py-1" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                      <span className="font-semibold" style={{ color: "var(--forest-800)" }}>{h.tag}</span>
                      <span className="font-mono-num" style={{ color: "var(--text-muted)" }}>
                        {h.postCount} post(s) · {h.avgViews?.toLocaleString() ?? "—"} avg
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] italic" style={{ color: "var(--text-muted)" }}>
                Note: Hashtag metrics show correlation on logged posts, not proven causation. Combine 1–2 branded tags (#LesAventuresDeIm), 2 niche tags, and 2 content-specific tags.
              </p>
            </div>
          </section>

          {/* 2. Weekly Strategy Action Plan (connected directly to Content Planner) */}
          <section className="rounded-[22px] p-5" style={{ background: "var(--kpi-olive-bg)" }}>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={15} style={{ color: "var(--forest-950)" }} />
              <h2 className="text-sm font-bold" style={{ color: "var(--forest-950)" }}>
                Weekly Action Plan
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {filtered.slice(0, 3).map((item) => {
                const acc = accounts.find((a) => a.id === item.accountId);
                return (
                  <div key={item.id} className="rounded-2xl p-4 flex flex-col justify-between gap-3" style={{ background: "rgba(255,255,255,0.85)" }}>
                    <div>
                      <span className="text-[10.5px] font-semibold" style={{ color: "var(--forest-800)" }}>
                        {acc?.name ?? "Workspace"}
                      </span>
                      <p className="text-xs font-semibold mt-1" style={{ color: "var(--text-primary)" }}>
                        {item.suggestedExperiment || item.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => actInPlanner(item)}
                      className="btn-press inline-flex items-center gap-1 text-xs font-semibold self-start"
                      style={{ color: "var(--forest-900)" }}
                    >
                      Act in Content Planner <ArrowRight size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Four-Question Strategic Insights */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {QUADRANT_CONFIG.map(({ kind, question, icon: Icon, bg, color }) => {
              const qItems = filtered.filter((i) => i.kind === kind);
              return (
                <div key={kind} className="rounded-[22px] p-5 space-y-3" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: bg, color }}>
                        <Icon size={14} />
                      </span>
                      <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                        {question}
                      </h2>
                    </div>
                    <span className="font-mono-num text-xs" style={{ color: "var(--text-muted)" }}>{qItems.length}</span>
                  </div>

                  {qItems.length === 0 ? (
                    <p className="text-xs py-4" style={{ color: "var(--text-muted)" }}>
                      No insights in this category yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {qItems.map((item) => {
                        const acc = accounts.find((a) => a.id === item.accountId);
                        return (
                          <div key={item.id} className="rounded-2xl p-3.5 space-y-1.5" style={{ background: "var(--bg-canvas)" }}>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                {acc && <span className="text-[10.5px] font-semibold" style={{ color }}>{acc.name}</span>}
                                <p className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>{item.title}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                aria-label="Delete insight"
                                className="btn-press p-1 rounded-lg"
                                style={{ color: "var(--text-muted)" }}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                            {item.evidence && (
                              <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                                <strong>Evidence:</strong> {item.evidence}
                              </p>
                            )}
                            {item.whyItMatters && (
                              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                                {item.whyItMatters}
                              </p>
                            )}
                            {item.suggestedExperiment && (
                              <button
                                type="button"
                                onClick={() => actInPlanner(item)}
                                className="btn-press inline-flex items-center gap-1 text-[11px] font-semibold pt-1"
                                style={{ color: "var(--forest-800)" }}
                              >
                                Send to Planner <ArrowRight size={11} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </>
      )}

      {/* Add Insight Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Strategic Insight" size="lg">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Account</label>
              <select value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })} className={inputClass} style={inputStyle} required>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Question</label>
              <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as StrategyExperiment["kind"] })} className={inputClass} style={inputStyle}>
                <option value="working">What is working?</option>
                <option value="not_working">What is not working?</option>
                <option value="improve">What should I improve?</option>
                <option value="experiment">What should I experiment with?</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Insight Title *</label>
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputClass} style={inputStyle} required />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Evidence from your data</label>
            <textarea rows={2} value={form.evidence} onChange={(e) => setForm({ ...form, evidence: e.target.value })} className={`${inputClass} resize-none`} style={inputStyle} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Why it matters</label>
            <textarea rows={2} value={form.whyItMatters} onChange={(e) => setForm({ ...form, whyItMatters: e.target.value })} className={`${inputClass} resize-none`} style={inputStyle} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Action / Experiment</label>
            <textarea rows={2} value={form.suggestedExperiment} onChange={(e) => setForm({ ...form, suggestedExperiment: e.target.value })} className={`${inputClass} resize-none`} style={inputStyle} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-press px-4 py-2 rounded-full text-xs font-medium border" style={{ border: "1px solid var(--border-subtle)" }}>Cancel</button>
            <button type="submit" disabled={saving} className="btn-press px-5 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-2" style={{ background: "var(--forest-900)" }}>
              {saving && <Spinner size={13} />} Save Insight
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
