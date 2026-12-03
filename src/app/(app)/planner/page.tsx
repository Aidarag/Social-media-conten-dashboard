"use client";

import { Suspense, useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import type { Account, ContentCategory, HashtagGroup, Idea, IdeaStatus, Publication } from "@/lib/types";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PlatformBadge } from "@/components/ui/PlatformBadge";
import { Spinner } from "@/components/ui/Spinner";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Hash,
  Plus,
  Send,
  Sparkles,
  Wand2,
} from "lucide-react";

type PlannerTab = "prepare" | "publish" | "calendar";
type CalendarMode = "month" | "week";

const PIPELINE_STAGES: Array<{ value: IdeaStatus; label: string }> = [
  { value: "idea", label: "Idea" },
  { value: "in_preparation", label: "In preparation" },
  { value: "ready", label: "Ready" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" },
];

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

interface HashtagRec {
  tag: string;
  source: string;
  evidence: string;
}

interface ScheduleProposal {
  ideaId: string;
  ideaTitle: string;
  accountId: string;
  accountName: string;
  proposedDate: string;
  proposedTime: string;
  reason: string;
}

function PlannerContent() {
  const searchParams = useSearchParams();
  const { selectedAccountId, refreshShell } = useWorkspace();

  const urlIdeaId = searchParams.get("idea");
  const urlView = searchParams.get("view");
  const urlStatus = searchParams.get("status");

  const [tab, setTab] = useState<PlannerTab>(urlView === "calendar" ? "calendar" : "prepare");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  // Creative AI chat state
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Publication Prep state (per-account)
  const [pubAccountId, setPubAccountId] = useState<string>("");
  const [pubCaption, setPubCaption] = useState("");
  const [pubHashtags, setPubHashtags] = useState<string[]>([]);
  const [pubDate, setPubDate] = useState("");
  const [pubTime, setPubTime] = useState("18:30");
  const [captionTone, setCaptionTone] = useState("authentic");
  const [captionLength, setCaptionLength] = useState("medium");
  const [captionLang, setCaptionLang] = useState("auto");
  const [captionLoading, setCaptionLoading] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);

  // 3-tier Hashtags
  const [hashtagGroups, setHashtagGroups] = useState<HashtagGroup[]>([]);
  const [hashtagRecs, setHashtagRecs] = useState<{
    branded: HashtagRec[];
    nicheAudience: HashtagRec[];
    contentSpecific: HashtagRec[];
  }>({ branded: [], nicheAudience: [], contentSpecific: [] });
  const [newGroupName, setNewGroupName] = useState("");

  // Calendar + AI scheduling
  const [calendarMode, setCalendarMode] = useState<CalendarMode>("month");
  const [calDate, setCalDate] = useState(() => new Date());
  const [proposals, setProposals] = useState<ScheduleProposal[]>([]);
  const [proposingSchedule, setProposingSchedule] = useState(false);

  useEffect(() => {
    if (urlView === "calendar") setTab("calendar");
  }, [urlView]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2600);
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ideasRes, ovRes, pubsRes] = await Promise.all([
        fetch("/api/ideas"),
        fetch("/api/overview"),
        fetch("/api/publications"),
      ]);
      const [ideasJson, ovJson, pubsJson] = await Promise.all([
        ideasRes.json(),
        ovRes.json(),
        pubsRes.json(),
      ]);
      const loadedIdeas: Idea[] = Array.isArray(ideasJson) ? ideasJson : [];
      const loadedAccounts: Account[] = ovJson.accounts ?? [];
      setIdeas(loadedIdeas);
      setAccounts(loadedAccounts);
      setPublications(Array.isArray(pubsJson) ? pubsJson : []);

      setSelectedIdeaId((prev) => {
        if (urlIdeaId && loadedIdeas.some((i) => i.id === urlIdeaId)) return urlIdeaId;
        if (prev && loadedIdeas.some((i) => i.id === prev)) return prev;
        if (urlStatus) {
          const match = loadedIdeas.find((i) => i.status === urlStatus);
          if (match) return match.id;
        }
        return loadedIdeas[0]?.id ?? "";
      });
    } finally {
      setLoading(false);
    }
  }, [urlIdeaId, urlStatus]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const activeIdea = useMemo(
    () => ideas.find((i) => i.id === selectedIdeaId) ?? null,
    [ideas, selectedIdeaId]
  );

  // Sync Publication Prep form when activeIdea or pubAccountId changes
  useEffect(() => {
    if (!activeIdea || accounts.length === 0) return;
    const defaultAccId =
      activeIdea.accountIds[0] ?? accounts[0]?.id ?? "";
    const targetAccId =
      pubAccountId && accounts.some((a) => a.id === pubAccountId)
        ? pubAccountId
        : defaultAccId;
    if (targetAccId !== pubAccountId) {
      setPubAccountId(targetAccId);
    }
    const existing = publications.find(
      (p) => p.ideaId === activeIdea.id && p.accountId === targetAccId
    );
    setPubCaption(existing?.caption ?? activeIdea.caption ?? "");
    setPubHashtags(existing?.hashtags ?? activeIdea.hashtags ?? []);
    setPubDate(existing?.scheduledDate ?? activeIdea.scheduledDate ?? "");
    setPubTime(existing?.scheduledTime ?? activeIdea.scheduledTime ?? "18:30");
  }, [activeIdea, pubAccountId, publications, accounts]);

  // Load 3-tier hashtag recommendations for active idea + account
  useEffect(() => {
    if (!activeIdea || !pubAccountId) return;
    const topic = `${activeIdea.title} ${activeIdea.category} ${activeIdea.description}`;
    fetch(`/api/hashtags?accountId=${encodeURIComponent(pubAccountId)}&topic=${encodeURIComponent(topic)}`)
      .then((r) => r.json())
      .then((d) => {
        setHashtagGroups(d.groups ?? []);
        if (d.recommendations) setHashtagRecs(d.recommendations);
      })
      .catch(() => {});
  }, [activeIdea, pubAccountId]);

  async function saveActiveIdea(patch: Partial<Idea>) {
    if (!activeIdea) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/ideas/${activeIdea.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const updated = await res.json();
        setIdeas((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        refreshShell();
        flash("Project saved");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateProject() {
    const res = await fetch("/api/ideas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "New content project",
        status: "in_preparation",
        accountIds: selectedAccountId !== "all" ? [selectedAccountId] : accounts[0] ? [accounts[0].id] : [],
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setIdeas((prev) => [created, ...prev]);
      setSelectedIdeaId(created.id);
      setTab("prepare");
      refreshShell();
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!activeIdea || !chatInput.trim()) return;
    setChatLoading(true);
    try {
      const res = await fetch("/api/planner/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "chat", ideaId: activeIdea.id, message: chatInput.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.idea) {
          setIdeas((prev) => prev.map((i) => (i.id === data.idea.id ? data.idea : i)));
        }
        setChatInput("");
      }
    } finally {
      setChatLoading(false);
    }
  }

  async function handleGenerateCaption(instruction = "") {
    if (!activeIdea || !pubAccountId) return;
    setCaptionLoading(true);
    try {
      const res = await fetch("/api/planner/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "caption",
          ideaId: activeIdea.id,
          accountId: pubAccountId,
          tone: captionTone,
          length: captionLength,
          language: captionLang,
          currentCaption: pubCaption,
          instruction,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.caption) setPubCaption(data.caption);
      }
    } finally {
      setCaptionLoading(false);
    }
  }

  async function handleSavePublication() {
    if (!activeIdea || !pubAccountId) return;
    setSaving(true);
    try {
      const res = await fetch("/api/publications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideaId: activeIdea.id,
          accountId: pubAccountId,
          caption: pubCaption,
          hashtags: pubHashtags,
          scheduledDate: pubDate || null,
          scheduledTime: pubTime || null,
          status: pubDate ? "scheduled" : "ready",
        }),
      });
      if (res.ok) {
        const saved: Publication = await res.json();
        setPublications((prev) => {
          const exists = prev.some((p) => p.id === saved.id);
          return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
        });
        if (!activeIdea.accountIds.includes(pubAccountId)) {
          await saveActiveIdea({ accountIds: [...activeIdea.accountIds, pubAccountId] });
        }
        if (pubDate && activeIdea.status !== "published") {
          await saveActiveIdea({ status: "scheduled", scheduledDate: pubDate, scheduledTime: pubTime });
        }
        flash("Publication saved");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveHashtagGroup() {
    if (!newGroupName.trim() || pubHashtags.length === 0) return;
    const acc = accounts.find((a) => a.id === pubAccountId);
    const res = await fetch("/api/hashtags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newGroupName.trim(),
        tier: "niche_audience",
        platform: acc?.platform ?? "all",
        tags: pubHashtags,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setHashtagGroups((prev) => [...prev, created]);
      setNewGroupName("");
      flash("Hashtag group saved");
    }
  }

  async function handleProposeSchedule() {
    setProposingSchedule(true);
    try {
      const res = await fetch("/api/planner/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "schedule" }),
      });
      if (res.ok) {
        const data = await res.json();
        setProposals(data.proposals ?? []);
      }
    } finally {
      setProposingSchedule(false);
    }
  }

  async function handleApproveProposals() {
    for (const p of proposals) {
      await fetch("/api/publications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideaId: p.ideaId,
          accountId: p.accountId,
          scheduledDate: p.proposedDate,
          scheduledTime: p.proposedTime,
          status: "scheduled",
        }),
      });
      await fetch(`/api/ideas/${p.ideaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "scheduled", scheduledDate: p.proposedDate, scheduledTime: p.proposedTime }),
      });
    }
    setProposals([]);
    await fetchAll();
    refreshShell();
    flash("Proposed schedule added to calendar");
  }

  function toggleTag(tag: string) {
    setPubHashtags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  // Calendar grid helpers
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthLabel = calDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const calendarDays = useMemo(() => {
    if (calendarMode === "week") {
      const dayOfWeek = (calDate.getDay() + 6) % 7; // Monday = 0
      const monday = new Date(calDate.getTime() - dayOfWeek * 86400000);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday.getTime() + i * 86400000);
        return d.toISOString().slice(0, 10);
      });
    }
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<string | null> = Array(offset).fill(null);
    for (let day = 1; day <= totalDays; day++) {
      cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
    }
    return cells;
  }, [calendarMode, calDate, year, month]);

  const pubsByDate = useMemo(() => {
    const map: Record<string, Array<Publication & { ideaTitle: string; account?: Account }>> = {};
    for (const p of publications) {
      if (!p.scheduledDate) continue;
      if (selectedAccountId !== "all" && p.accountId !== selectedAccountId) continue;
      const idea = ideas.find((i) => i.id === p.ideaId);
      const account = accounts.find((a) => a.id === p.accountId);
      const arr = map[p.scheduledDate] ?? [];
      arr.push({ ...p, ideaTitle: idea?.title ?? "Untitled", account });
      map[p.scheduledDate] = arr;
    }
    return map;
  }, [publications, ideas, accounts, selectedAccountId]);

  const inputClass = "w-full rounded-xl px-3 py-2 text-sm outline-none";
  const inputStyle = {
    background: "var(--bg-canvas)",
    border: "1px solid var(--border-subtle)",
    color: "var(--text-primary)",
  };

  const PLATFORM_DOT: Record<string, string> = {
    tiktok: "#283625",
    instagram: "#d1648a",
    linkedin: "#2563eb",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="px-5 sm:px-8 pb-12 max-w-6xl mx-auto space-y-5">
      {/* Header + 3 Core Tabs */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Content Planner
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            One idea, one creative workspace, multiple publications — skip any step you don&apos;t need.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notice && (
            <span className="text-xs font-semibold px-3 py-1.5 rounded-full" style={{ background: "var(--forest-50)", color: "var(--forest-900)" }}>
              {notice}
            </span>
          )}
          <div
            className="inline-flex items-center gap-0.5 p-1 rounded-full"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
          >
            {([
              { id: "prepare", label: "1. Preparation", icon: FileText },
              { id: "publish", label: "2. Publication Prep", icon: Hash },
              { id: "calendar", label: "3. Calendar", icon: Calendar },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="btn-press px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5"
                style={{
                  background: tab === id ? "var(--forest-900)" : "transparent",
                  color: tab === id ? "white" : "var(--text-muted)",
                }}
              >
                <Icon size={13} />
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleCreateProject}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
          >
            <Plus size={13} />
            New Project
          </button>
        </div>
      </div>

      {/* Project Picker Strip (for Preparation & Publication Prep) */}
      {tab !== "calendar" && (
        <div
          className="rounded-[20px] p-3.5 flex flex-wrap items-center gap-3"
          style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
        >
          <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>Project:</span>
          <select
            value={selectedIdeaId}
            onChange={(e) => setSelectedIdeaId(e.target.value)}
            aria-label="Select content project"
            className="flex-1 min-w-52 rounded-full px-3.5 py-1.5 text-sm font-medium outline-none"
            style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
          >
            {ideas.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title}
              </option>
            ))}
          </select>

          {activeIdea && (
            <select
              value={activeIdea.status}
              onChange={(e) => saveActiveIdea({ status: e.target.value as IdeaStatus })}
              aria-label="Project stage"
              className="rounded-full px-3 py-1.5 text-xs font-semibold outline-none"
              style={{ background: "var(--blush-50)", border: "1px solid var(--blush-200)", color: "var(--forest-950)" }}
            >
              {PIPELINE_STAGES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* TAB A: CONTENT PREPARATION WORKSPACE */}
      {tab === "prepare" && activeIdea && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Adaptive Creative Fields (optional) */}
          <div
            className="lg:col-span-7 rounded-[22px] p-5 space-y-4"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                  Creative Workspace
                </h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  All fields are optional — skip straight to Publication Prep for spontaneous or dance clips.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab("publish")}
                className="btn-press text-xs font-semibold px-3 py-1.5 rounded-full"
                style={{ background: "var(--blush-100)", color: "var(--forest-950)" }}
              >
                Skip to Publication Prep →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Format / Category</label>
                <select
                  value={activeIdea.category}
                  onChange={(e) =>
                    setIdeas((prev) =>
                      prev.map((i) =>
                        i.id === activeIdea.id ? { ...i, category: e.target.value as ContentCategory } : i
                      )
                    )
                  }
                  className={inputClass}
                  style={inputStyle}
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Hook (first 3 seconds)</label>
                <input
                  type="text"
                  value={activeIdea.hook}
                  onChange={(e) =>
                    setIdeas((prev) =>
                      prev.map((i) => (i.id === activeIdea.id ? { ...i, hook: e.target.value } : i))
                    )
                  }
                  placeholder="Opening tension or visual hook…"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                Brainstorming & Creative Direction
              </label>
              <textarea
                rows={2}
                value={activeIdea.creativeWorkspace.creativeDirection}
                onChange={(e) =>
                  setIdeas((prev) =>
                    prev.map((i) =>
                      i.id === activeIdea.id
                        ? { ...i, creativeWorkspace: { ...i.creativeWorkspace, creativeDirection: e.target.value } }
                        : i
                    )
                  )
                }
                placeholder="Vibe, lighting, pacing, reference mood…"
                className={`${inputClass} resize-none`}
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                Script / Outline
              </label>
              <textarea
                rows={4}
                value={activeIdea.scriptOutline}
                onChange={(e) =>
                  setIdeas((prev) =>
                    prev.map((i) => (i.id === activeIdea.id ? { ...i, scriptOutline: e.target.value } : i))
                  )
                }
                placeholder="Key beats, spoken lines, or bullet points…"
                className={`${inputClass} resize-none`}
                style={inputStyle}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Recording Plan</label>
                <textarea
                  rows={2}
                  value={activeIdea.creativeWorkspace.recordingPlan}
                  onChange={(e) =>
                    setIdeas((prev) =>
                      prev.map((i) =>
                        i.id === activeIdea.id
                          ? { ...i, creativeWorkspace: { ...i.creativeWorkspace, recordingPlan: e.target.value } }
                          : i
                      )
                    )
                  }
                  placeholder="Location, angles, time of day…"
                  className={`${inputClass} resize-none`}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Voice-over & Personal Notes</label>
                <textarea
                  rows={2}
                  value={activeIdea.creativeWorkspace.voiceOverNotes}
                  onChange={(e) =>
                    setIdeas((prev) =>
                      prev.map((i) =>
                        i.id === activeIdea.id
                          ? { ...i, creativeWorkspace: { ...i.creativeWorkspace, voiceOverNotes: e.target.value } }
                          : i
                      )
                    )
                  }
                  placeholder="Tone of voice, subtitles, personal reminder…"
                  className={`${inputClass} resize-none`}
                  style={inputStyle}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  saveActiveIdea({
                    category: activeIdea.category,
                    hook: activeIdea.hook,
                    scriptOutline: activeIdea.scriptOutline,
                    creativeWorkspace: activeIdea.creativeWorkspace,
                  })
                }
                className="btn-press px-5 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center gap-2"
                style={{ background: "var(--forest-900)" }}
              >
                {saving && <Spinner size={13} />}
                Save Workspace
              </button>
            </div>
          </div>

          {/* Right: Ongoing AI Creative Partner Chat */}
          <div
            className="lg:col-span-5 rounded-[22px] p-5 flex flex-col"
            style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", minHeight: 460 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={15} style={{ color: "var(--forest-800)" }} />
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                AI Creative Partner
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1 max-h-[340px]">
              {activeIdea.creativeWorkspace.chatHistory.length === 0 ? (
                <div className="rounded-2xl p-4 text-xs space-y-2" style={{ background: "var(--bg-canvas)", color: "var(--text-secondary)" }}>
                  <p className="font-medium" style={{ color: "var(--text-primary)" }}>
                    I already have the full context of &ldquo;{activeIdea.title}&rdquo;.
                  </p>
                  <p>Ask me to brainstorm angles, sharpen your 3-second hook, outline scenes, or refine your French/English script.</p>
                </div>
              ) : (
                activeIdea.creativeWorkspace.chatHistory.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                      m.role === "user" ? "ml-6" : "mr-4"
                    }`}
                    style={{
                      background: m.role === "user" ? "var(--forest-900)" : "var(--bg-canvas)",
                      color: m.role === "user" ? "white" : "var(--text-primary)",
                    }}
                  >
                    {m.content}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask for a hook, scene breakdown, tone shift…"
                className="flex-1 rounded-full px-3.5 py-2 text-xs outline-none"
                style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                aria-label="Send message"
                className="btn-press w-9 h-9 rounded-full flex items-center justify-center text-white disabled:opacity-50"
                style={{ background: "var(--forest-900)" }}
              >
                {chatLoading ? <Spinner size={13} /> : <Send size={13} />}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB B: PUBLICATION PREPARATION (PER-ACCOUNT CAPTIONS + 3-TIER HASHTAGS) */}
      {tab === "publish" && activeIdea && (
        <div className="space-y-5">
          {/* Account selector tabs for this single project */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>Prepare for account:</span>
            {accounts.map((acc) => {
              const active = pubAccountId === acc.id;
              const hasPub = publications.some((p) => p.ideaId === activeIdea.id && p.accountId === acc.id);
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setPubAccountId(acc.id)}
                  className="btn-press px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5"
                  style={{
                    background: active ? "var(--forest-900)" : "var(--bg-surface)",
                    color: active ? "white" : "var(--text-secondary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {acc.name}
                  {hasPub && <Check size={11} />}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Captions & Schedule */}
            <div
              className="lg:col-span-6 rounded-[22px] p-5 space-y-4"
              style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Caption</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${pubCaption}${pubHashtags.length ? `\n\n${pubHashtags.join(" ")}` : ""}`
                      );
                      setCopiedCaption(true);
                      setTimeout(() => setCopiedCaption(false), 1800);
                    }}
                    className="btn-press inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium"
                    style={{ background: "var(--bg-subtle)", color: "var(--text-primary)" }}
                  >
                    {copiedCaption ? <Check size={12} /> : <Copy size={12} />}
                    {copiedCaption ? "Copied" : "Copy Caption + Tags"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <select value={captionTone} onChange={(e) => setCaptionTone(e.target.value)} className="rounded-full px-3 py-1 text-xs outline-none" style={inputStyle}>
                  <option value="authentic">Authentic</option>
                  <option value="playful">Playful</option>
                  <option value="reflective">Reflective</option>
                  <option value="professional">Professional</option>
                </select>
                <select value={captionLength} onChange={(e) => setCaptionLength(e.target.value)} className="rounded-full px-3 py-1 text-xs outline-none" style={inputStyle}>
                  <option value="short">Short</option>
                  <option value="medium">Medium</option>
                  <option value="long">Detailed</option>
                </select>
                <select value={captionLang} onChange={(e) => setCaptionLang(e.target.value)} className="rounded-full px-3 py-1 text-xs outline-none" style={inputStyle}>
                  <option value="auto">Auto (FR/EN)</option>
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
                <button
                  type="button"
                  disabled={captionLoading}
                  onClick={() => handleGenerateCaption()}
                  className="btn-press inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold text-white"
                  style={{ background: "var(--forest-800)" }}
                >
                  {captionLoading ? <Spinner size={11} /> : <Wand2 size={11} />}
                  Generate / Refine
                </button>
              </div>

              <textarea
                rows={5}
                value={pubCaption}
                onChange={(e) => setPubCaption(e.target.value)}
                placeholder="Write your caption or generate one with AI…"
                className={`${inputClass} resize-none`}
                style={inputStyle}
              />

              {/* Selected Hashtags */}
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  Selected hashtags ({pubHashtags.length})
                </label>
                <input
                  type="text"
                  value={pubHashtags.join(" ")}
                  onChange={(e) => setPubHashtags(e.target.value.split(/\s+/).filter(Boolean))}
                  placeholder="#LesAventuresDeIm #InternationalStudent"
                  className={inputClass}
                  style={inputStyle}
                />
              </div>

              {/* Manual Schedule Date & Time */}
              <div className="grid grid-cols-2 gap-3 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Scheduled Date</label>
                  <input type="date" value={pubDate} onChange={(e) => setPubDate(e.target.value)} className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Time</label>
                  <input type="time" value={pubTime} onChange={(e) => setPubTime(e.target.value)} className={inputClass} style={inputStyle} />
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleSavePublication}
                className="btn-press w-full py-2.5 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-2"
                style={{ background: "var(--forest-900)" }}
              >
                {saving && <Spinner size={13} />}
                Save Publication for {accounts.find((a) => a.id === pubAccountId)?.name ?? "Account"}
              </button>
            </div>

            {/* Right: 3-Tier Personalized Hashtag Recommendations & Saved Groups */}
            <div
              className="lg:col-span-6 rounded-[22px] p-5 space-y-4"
              style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
            >
              <div>
                <h2 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                  Personalized Hashtags (3 Tiers)
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  Click any tag to add/remove. Data-supported tags are clearly labeled vs. relevance suggestions.
                </p>
              </div>

              {(
                [
                  { title: "Branded hashtags", items: hashtagRecs.branded },
                  { title: "Niche & audience hashtags", items: hashtagRecs.nicheAudience },
                  { title: "Content-specific hashtags", items: hashtagRecs.contentSpecific },
                ] as const
              ).map(({ title, items }) => (
                <div key={title}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
                    {title}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((item) => {
                      const active = pubHashtags.includes(item.tag);
                      const isData = item.source === "data_supported";
                      return (
                        <button
                          key={item.tag}
                          type="button"
                          onClick={() => toggleTag(item.tag)}
                          title={item.evidence}
                          className="btn-press text-xs px-2.5 py-1 rounded-full font-medium inline-flex items-center gap-1"
                          style={{
                            background: active ? "var(--forest-900)" : isData ? "var(--forest-50)" : "var(--bg-subtle)",
                            color: active ? "white" : isData ? "var(--forest-900)" : "var(--text-secondary)",
                          }}
                        >
                          {item.tag}
                          {isData && !active && (
                            <span className="text-[9px] uppercase font-bold opacity-75">data</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Reusable Saved Groups */}
              <div className="pt-3 space-y-2.5" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Saved reusable groups
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {hashtagGroups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setPubHashtags((prev) => Array.from(new Set([...prev, ...g.tags])))}
                      className="btn-press text-xs px-3 py-1 rounded-full font-medium border"
                      style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
                    >
                      + {g.name}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="Save current tags as a group…"
                    className="flex-1 rounded-full px-3 py-1.5 text-xs outline-none"
                    style={inputStyle}
                  />
                  <button
                    type="button"
                    onClick={handleSaveHashtagGroup}
                    disabled={!newGroupName.trim() || pubHashtags.length === 0}
                    className="btn-press px-3.5 py-1.5 rounded-full text-xs font-semibold text-white disabled:opacity-40"
                    style={{ background: "var(--forest-800)" }}
                  >
                    Save Group
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB C: SMART SCHEDULING CALENDAR (MONTHLY + WEEKLY + AI BULK SCHEDULE) */}
      {tab === "calendar" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCalDate(
                    calendarMode === "week"
                      ? new Date(calDate.getTime() - 7 * 86400000)
                      : new Date(year, month - 1, 1)
                  )
                }
                aria-label="Previous period"
                className="btn-press w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
              >
                <ChevronLeft size={15} />
              </button>
              <span className="text-sm font-semibold min-w-36 text-center" style={{ color: "var(--text-primary)" }}>
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCalDate(
                    calendarMode === "week"
                      ? new Date(calDate.getTime() + 7 * 86400000)
                      : new Date(year, month + 1, 1)
                  )
                }
                aria-label="Next period"
                className="btn-press w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}
              >
                <ChevronRight size={15} />
              </button>

              <div className="inline-flex p-0.5 rounded-full ml-2" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                {(["month", "week"] as CalendarMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCalendarMode(m)}
                    className="btn-press px-3 py-1 rounded-full text-xs font-medium capitalize"
                    style={{
                      background: calendarMode === m ? "var(--bg-subtle)" : "transparent",
                      color: calendarMode === m ? "var(--text-primary)" : "var(--text-muted)",
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="/api/export/ics"
                download="imflow-schedule.ics"
                className="btn-press px-3.5 py-1.5 rounded-full text-xs font-medium border"
                style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" }}
              >
                Export Apple Calendar (.ics)
              </a>
              <button
                type="button"
                disabled={proposingSchedule}
                onClick={handleProposeSchedule}
                className="btn-press inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold text-white"
                style={{ background: "var(--forest-900)" }}
              >
                {proposingSchedule ? <Spinner size={12} /> : <Sparkles size={12} />}
                AI Propose Schedule
              </button>
            </div>
          </div>

          {/* AI Schedule Proposal Drawer */}
          {proposals.length > 0 && (
            <div className="panel-enter rounded-[20px] p-4 space-y-3" style={{ background: "var(--blush-50)", border: "1px solid var(--blush-200)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold" style={{ color: "var(--forest-950)" }}>
                  AI Proposed Schedule ({proposals.length} ready publication{proposals.length !== 1 ? "s" : ""})
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setProposals([])} className="text-xs px-3 py-1 rounded-full" style={{ color: "var(--text-muted)" }}>
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveProposals}
                    className="btn-press px-4 py-1.5 rounded-full text-xs font-semibold text-white"
                    style={{ background: "var(--forest-900)" }}
                  >
                    Approve & Add to Calendar
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {proposals.map((p, idx) => (
                  <div key={`${p.ideaId}-${p.accountId}-${idx}`} className="rounded-xl p-3 flex flex-wrap items-center justify-between gap-2" style={{ background: "white" }}>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                        {p.ideaTitle} · <span style={{ color: "var(--forest-700)" }}>{p.accountName}</span>
                      </p>
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{p.reason}</p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "var(--forest-50)", color: "var(--forest-900)" }}>
                      {p.proposedDate} · {p.proposedTime}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Redesigned Schedule Surface: Warm Cream Container + Dark Obsidian Calendar + Pastel Event Cards */}
          <div
            className="rounded-[28px] p-4 sm:p-6 space-y-5 relative"
            style={{
              background: "#f6f2ea",
              border: "1px solid #eae3d6",
            }}
          >
            {/* Dark Obsidian Calendar Section */}
            <div
              className="rounded-[24px] p-4 sm:p-5 text-white shadow-lg"
              style={{ background: "#16171a" }}
            >
              <div className="grid grid-cols-7 mb-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <div key={d} className="text-center py-1 text-[11px] font-medium" style={{ color: "#8e929b" }}>
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {calendarDays.map((iso, idx) => {
                  if (!iso) {
                    return <div key={`empty-${idx}`} className="h-12 sm:h-16" />;
                  }
                  const dayPubs = pubsByDate[iso] ?? [];
                  const dayNum = Number(iso.slice(-2));
                  const isToday = iso === new Date().toISOString().slice(0, 10);
                  const hasEvents = dayPubs.length > 0;
                  return (
                    <div
                      key={iso}
                      className={`${calendarMode === "week" ? "min-h-24" : "min-h-14 sm:min-h-16"} rounded-2xl p-1.5 flex flex-col items-center justify-between transition-colors`}
                      style={{
                        background: isToday
                          ? "#ffffff"
                          : hasEvents
                          ? "rgba(255, 255, 255, 0.08)"
                          : "transparent",
                        color: isToday ? "#111317" : "#f3f4f6",
                      }}
                    >
                      <span className="text-xs font-mono-num font-semibold">{dayNum}</span>
                      {hasEvents && (
                        <div className="flex items-center gap-1 pb-0.5">
                          {dayPubs.slice(0, 3).map((pub) => (
                            <span
                              key={pub.id}
                              className="w-1.5 h-1.5 rounded-full"
                              style={{
                                background:
                                  pub.account?.platform === "instagram"
                                    ? "#86efac"
                                    : pub.account?.platform === "tiktok"
                                    ? "#f0abfc"
                                    : "#93c5fd",
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pastel Event Cards on Warm Cream Surface */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-tight" style={{ color: "#16171a" }}>
                  Scheduled Publications
                </h2>
                <button
                  type="button"
                  onClick={handleCreateProject}
                  aria-label="Add scheduled post"
                  className="btn-press w-10 h-10 rounded-full flex items-center justify-center text-white shadow-md"
                  style={{ background: "#16171a" }}
                >
                  <Plus size={18} />
                </button>
              </div>

              {Object.keys(pubsByDate).length === 0 ? (
                <div className="rounded-2xl p-8 text-center" style={{ background: "rgba(255,255,255,0.6)" }}>
                  <p className="text-sm font-medium" style={{ color: "#4b525e" }}>
                    No publications scheduled yet. Use AI Propose Schedule or click + to add one.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(pubsByDate)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .flatMap(([date, list]) => list.map((pub, i) => ({ date, pub, i })))
                    .map(({ date, pub }, idx) => {
                      const pastelBgs = ["#fce7f3", "#dcfce7", "#ede9fe", "#fef3c7"];
                      const bg = pastelBgs[idx % pastelBgs.length];
                      return (
                        <button
                          key={pub.id}
                          type="button"
                          onClick={() => {
                            setSelectedIdeaId(pub.ideaId);
                            setPubAccountId(pub.accountId);
                            setTab("publish");
                          }}
                          className="btn-press text-left rounded-[22px] p-4 flex flex-col justify-between gap-3"
                          style={{ background: bg }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/75" style={{ color: "#16171a" }}>
                              {pub.account?.name ?? pub.accountId}
                            </span>
                            <span className="font-mono-num text-[11px] font-semibold" style={{ color: "#374151" }}>
                              {new Date(date + "T00:00:00").toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                              {pub.scheduledTime ? ` · ${pub.scheduledTime}` : ""}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-bold leading-snug" style={{ color: "#111317" }}>
                              {pub.ideaTitle}
                            </p>
                            {pub.caption && (
                              <p className="text-xs mt-1 line-clamp-1" style={{ color: "#4b525e" }}>
                                {pub.caption}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PlannerPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-24"><Spinner size={28} /></div>}>
      <PlannerContent />
    </Suspense>
  );
}
