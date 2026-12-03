"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Account, ContentCategory, Idea } from "@/lib/types";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import {
  ArrowRight,
  Search,
  Sparkles,
  Trash2,
  Edit3,
  Check,
  Lightbulb,
} from "lucide-react";

const CATEGORY_LABELS: Record<ContentCategory, string> = {
  les_aventures_de_im: "Les Aventures de Im",
  daily_vlog: "Daily Vlog",
  side_quest: "Side Quest",
  dance: "Dance",
  hair_lifestyle: "Hair & Lifestyle",
  professional_educational: "Professional & Educational",
  spontaneous: "Spontaneous",
  other: "Other",
};

const BAR_COLORS: Record<string, string> = {
  sage: "#3d5439",
  pink: "#d1648a",
  lavender: "#283625",
  slate: "#758478",
  amber: "#c98636",
};

export default function IdeasPage() {
  const router = useRouter();
  const { selectedAccountId, refreshShell } = useWorkspace();

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  // Freeform capture state
  const [rawNote, setRawNote] = useState("");
  const [savingRaw, setSavingRaw] = useState(false);
  const [organizing, setOrganizing] = useState(false);
  const [aiDraft, setAiDraft] = useState<{
    suggestedTitle: string;
    suggestedDescription: string;
    suggestedCategory: ContentCategory;
    suggestedAccountIds: string[];
    suggestedAudience: string;
    suggestedFormat: string;
    provider: string;
  } | null>(null);

  // Library filters
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterAccount, setFilterAccount] = useState<string>(selectedAccountId);

  // Edit modal
  const [editing, setEditing] = useState<Idea | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setFilterAccount(selectedAccountId);
  }, [selectedAccountId]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ideasRes, ovRes] = await Promise.all([
        fetch("/api/ideas"),
        fetch("/api/overview"),
      ]);
      const [ideasJson, ovJson] = await Promise.all([ideasRes.json(), ovRes.json()]);
      setIdeas(Array.isArray(ideasJson) ? ideasJson : []);
      setAccounts(ovJson.accounts ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleOrganizeWithAI() {
    if (!rawNote.trim()) return;
    setOrganizing(true);
    try {
      const res = await fetch("/api/ideas/organize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawNote: rawNote.trim() }),
      });
      if (res.ok) {
        setAiDraft(await res.json());
      }
    } finally {
      setOrganizing(false);
    }
  }

  async function handleSaveIdea(useDraft: boolean) {
    if (!rawNote.trim()) return;
    setSavingRaw(true);
    try {
      const payload =
        useDraft && aiDraft
          ? {
              rawNote: rawNote.trim(),
              title: aiDraft.suggestedTitle,
              description: aiDraft.suggestedDescription,
              category: aiDraft.suggestedCategory,
              accountIds: aiDraft.suggestedAccountIds,
              audience: aiDraft.suggestedAudience,
              format: aiDraft.suggestedFormat,
            }
          : {
              rawNote: rawNote.trim(),
            };

      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const created = await res.json();
        setIdeas((prev) => [created, ...prev]);
        setRawNote("");
        setAiDraft(null);
        refreshShell();
      }
    } finally {
      setSavingRaw(false);
    }
  }

  async function handleMoveToPlanner(idea: Idea) {
    if (idea.status === "idea") {
      const res = await fetch(`/api/ideas/${idea.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "in_preparation" }),
      });
      if (res.ok) {
        const updated = await res.json();
        setIdeas((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        refreshShell();
      }
    }
    router.push(`/planner?idea=${idea.id}`);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/ideas/${id}`, { method: "DELETE" });
    setIdeas((prev) => prev.filter((i) => i.id !== id));
    refreshShell();
  }

  async function handleSaveEdit() {
    if (!editing) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/ideas/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      if (res.ok) {
        const updated = await res.json();
        setIdeas((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setEditing(null);
        refreshShell();
      }
    } finally {
      setSavingEdit(false);
    }
  }

  // Ideas distribution across accounts (one idea can belong to multiple accounts)
  const distribution = useMemo(() => {
    const counts = accounts.map((acc) => {
      const count = ideas.filter((i) => i.accountIds.includes(acc.id)).length;
      return { account: acc, count };
    });
    const totalAssignments = counts.reduce((a, c) => a + c.count, 0) || 1;
    return counts.map((c) => ({
      ...c,
      pct: Math.round((c.count / totalAssignments) * 100),
    }));
  }, [ideas, accounts]);

  const filtered = ideas.filter((idea) => {
    if (filterCategory !== "all" && idea.category !== filterCategory) return false;
    if (filterAccount !== "all" && !idea.accountIds.includes(filterAccount)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (
        !idea.title.toLowerCase().includes(q) &&
        !idea.description.toLowerCase().includes(q) &&
        !idea.rawNote.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const inputClass = "w-full rounded-xl px-3 py-2 text-sm outline-none";
  const inputStyle = {
    background: "var(--bg-canvas)",
    border: "1px solid var(--border-subtle)",
    color: "var(--text-primary)",
  };

  return (
    <div className="px-5 sm:px-8 pb-12 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
          Ideas
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
          Your creative notebook — write freely in French or English, organize with AI when you want, assign one idea to multiple accounts.
        </p>
      </div>

      {/* 1. Large Rounded Quick Idea Capture Notebook */}
      <section
        className="rounded-[24px] p-5 sm:p-6"
        style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
      >
        <textarea
          rows={4}
          value={rawNote}
          onChange={(e) => setRawNote(e.target.value)}
          placeholder="Write anything that comes to mind — incomplete thoughts, French or English, episode sparks, dance combos, LinkedIn lessons…"
          className="w-full rounded-2xl p-4 text-sm sm:text-[15px] leading-relaxed outline-none resize-y"
          style={{
            background: "var(--bg-canvas)",
            border: "1px solid var(--border-subtle)",
            color: "var(--text-primary)",
            minHeight: 112,
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 mt-3.5">
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            No mandatory fields · Original note is always preserved
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOrganizeWithAI}
              disabled={!rawNote.trim() || organizing}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border disabled:opacity-50"
              style={{
                background: "var(--blush-50)",
                border: "1px solid var(--blush-200)",
                color: "var(--forest-950)",
              }}
            >
              {organizing ? <Spinner size={13} /> : <Sparkles size={13} />}
              Organize with AI
            </button>
            <button
              type="button"
              onClick={() => handleSaveIdea(Boolean(aiDraft))}
              disabled={!rawNote.trim() || savingRaw}
              className="btn-press inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold text-white disabled:opacity-50"
              style={{ background: "var(--forest-900)" }}
            >
              {savingRaw && <Spinner size={13} />}
              {aiDraft ? "Save Organized Idea" : "Save Raw Note"}
            </button>
          </div>
        </div>

        {/* Editable AI Organization Preview */}
        {aiDraft && (
          <div
            className="panel-enter mt-4 rounded-2xl p-4 space-y-3"
            style={{ background: "var(--forest-50)", border: "1px solid var(--forest-100)" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold inline-flex items-center gap-1.5" style={{ color: "var(--forest-900)" }}>
                <Sparkles size={12} /> AI Organization Preview (editable — your original note stays intact)
              </span>
              <button
                type="button"
                onClick={() => setAiDraft(null)}
                className="text-xs"
                style={{ color: "var(--text-muted)" }}
              >
                Dismiss
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Title</label>
                <input
                  type="text"
                  value={aiDraft.suggestedTitle}
                  onChange={(e) => setAiDraft({ ...aiDraft, suggestedTitle: e.target.value })}
                  className={inputClass}
                  style={{ ...inputStyle, background: "white" }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Category</label>
                <select
                  value={aiDraft.suggestedCategory}
                  onChange={(e) => setAiDraft({ ...aiDraft, suggestedCategory: e.target.value as ContentCategory })}
                  className={inputClass}
                  style={{ ...inputStyle, background: "white" }}
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Structured description</label>
              <textarea
                rows={2}
                value={aiDraft.suggestedDescription}
                onChange={(e) => setAiDraft({ ...aiDraft, suggestedDescription: e.target.value })}
                className={`${inputClass} resize-none`}
                style={{ ...inputStyle, background: "white" }}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Assigned accounts (select one or more)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((acc) => {
                  const active = aiDraft.suggestedAccountIds.includes(acc.id);
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() =>
                        setAiDraft({
                          ...aiDraft,
                          suggestedAccountIds: active
                            ? aiDraft.suggestedAccountIds.filter((x) => x !== acc.id)
                            : [...aiDraft.suggestedAccountIds, acc.id],
                        })
                      }
                      className="btn-press text-xs px-3 py-1 rounded-full font-medium inline-flex items-center gap-1"
                      style={{
                        background: active ? "var(--forest-900)" : "white",
                        color: active ? "white" : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      {active && <Check size={11} />}
                      {acc.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Lightweight Animated Ideas Distribution across Accounts */}
      <section
        className="rounded-[20px] p-4 sm:p-5"
        style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
            Ideas distribution across accounts
          </span>
          <span className="text-xs font-mono-num" style={{ color: "var(--text-muted)" }}>
            {ideas.length} total idea{ideas.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Animated segmented bar */}
        <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 mb-3" style={{ background: "var(--bg-subtle)" }}>
          {distribution.map(({ account, count, pct }) =>
            count > 0 ? (
              <div
                key={account.id}
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(pct, 4)}%`,
                  background: BAR_COLORS[account.accentColor] ?? "var(--forest-800)",
                }}
                title={`${account.name}: ${count} idea(s)`}
              />
            ) : null
          )}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          {distribution.map(({ account, count, pct }) => (
            <button
              key={account.id}
              type="button"
              onClick={() => setFilterAccount(filterAccount === account.id ? "all" : account.id)}
              className="inline-flex items-center gap-1.5 text-xs transition-opacity"
              style={{
                color: filterAccount === account.id ? "var(--text-primary)" : "var(--text-secondary)",
                fontWeight: filterAccount === account.id ? 600 : 400,
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: BAR_COLORS[account.accentColor] ?? "var(--forest-800)" }}
              />
              <span>{account.name}</span>
              <span className="font-mono-num" style={{ color: "var(--text-muted)" }}>
                {count} ({pct}%)
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Centralized Searchable Ideas Library (Clean Unified List, Not Repetitive Cards) */}
      <section
        className="rounded-[22px] overflow-hidden"
        style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
      >
        <div
          className="p-4 flex flex-wrap items-center gap-2.5"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <div
            className="flex items-center gap-2 flex-1 min-w-48 rounded-full px-3.5 py-1.5"
            style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)" }}
          >
            <Search size={14} style={{ color: "var(--text-muted)" }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ideas & original notes…"
              className="flex-1 text-xs sm:text-sm outline-none bg-transparent"
              style={{ color: "var(--text-primary)" }}
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-full px-3 py-1.5 text-xs font-medium outline-none"
            style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
          >
            <option value="all">All categories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>

          <select
            value={filterAccount}
            onChange={(e) => setFilterAccount(e.target.value)}
            aria-label="Filter by account"
            className="rounded-full px-3 py-1.5 text-xs font-medium outline-none"
            style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
          >
            <option value="all">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size={24} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center px-6">
            <Lightbulb size={22} className="mx-auto mb-2" style={{ color: "var(--text-muted)" }} />
            <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>No ideas match your filter</p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              Write a thought above to add it directly to your library.
            </p>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
            {filtered.map((idea) => {
              const assignedAccounts = accounts.filter((a) => idea.accountIds.includes(a.id));
              return (
                <div key={idea.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <StatusBadge status={idea.status} />
                      <span
                        className="text-[11px] px-2 py-0.5 rounded-full font-medium"
                        style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
                      >
                        {CATEGORY_LABELS[idea.category] ?? "Other"}
                      </span>
                      {assignedAccounts.map((acc) => (
                        <span
                          key={acc.id}
                          className="text-[11px] px-2 py-0.5 rounded-full font-medium"
                          style={{ background: "var(--forest-50)", color: "var(--forest-900)" }}
                        >
                          {acc.name}
                        </span>
                      ))}
                    </div>

                    <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                      {idea.title}
                    </p>
                    {idea.description && (
                      <p className="text-xs mt-0.5 line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                        {idea.description}
                      </p>
                    )}
                    {idea.rawNote && idea.rawNote !== idea.description && (
                      <p className="text-[11px] mt-1 italic line-clamp-1" style={{ color: "var(--text-muted)" }}>
                        Original note: &ldquo;{idea.rawNote}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveToPlanner(idea)}
                      className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-white"
                      style={{ background: "var(--forest-800)" }}
                    >
                      Open in Planner <ArrowRight size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(idea)}
                      aria-label="Edit idea"
                      className="btn-press w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(idea.id)}
                      aria-label="Delete idea"
                      className="btn-press w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: "var(--rose-50)", color: "var(--rose-700)" }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Idea Modal */}
      {editing && (
        <Modal open onClose={() => setEditing(null)} title="Edit Idea" size="lg">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Title</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className={inputClass}
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Structured description</label>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className={`${inputClass} resize-none`}
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Original note (preserved)</label>
              <textarea
                rows={2}
                value={editing.rawNote}
                onChange={(e) => setEditing({ ...editing, rawNote: e.target.value })}
                className={`${inputClass} resize-none`}
                style={inputStyle}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as ContentCategory })}
                  className={inputClass}
                  style={inputStyle}
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Audience / Objective</label>
                <input
                  type="text"
                  value={editing.audience}
                  onChange={(e) => setEditing({ ...editing, audience: e.target.value })}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                Assigned accounts (multi-account)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((acc) => {
                  const active = editing.accountIds.includes(acc.id);
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          accountIds: active
                            ? editing.accountIds.filter((x) => x !== acc.id)
                            : [...editing.accountIds, acc.id],
                        })
                      }
                      className="btn-press text-xs px-3 py-1 rounded-full font-medium inline-flex items-center gap-1"
                      style={{
                        background: active ? "var(--forest-900)" : "var(--bg-subtle)",
                        color: active ? "white" : "var(--text-secondary)",
                      }}
                    >
                      {active && <Check size={11} />}
                      {acc.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn-press px-4 py-2 rounded-full text-xs font-medium border"
                style={{ border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="btn-press px-5 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-2"
                style={{ background: "var(--forest-900)" }}
              >
                {savingEdit && <Spinner size={13} />}
                Save Changes
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
