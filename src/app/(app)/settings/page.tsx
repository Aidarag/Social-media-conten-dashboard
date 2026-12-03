"use client";

import { useEffect, useState, useCallback } from "react";
import type { Account, DenominatorType, PeriodDays, WorkspaceSettings } from "@/lib/types";
import { PlatformBadge } from "@/components/ui/PlatformBadge";
import { Spinner } from "@/components/ui/Spinner";
import { PdfExportButton } from "@/components/PdfExport";
import { Calendar, Check, Database, RotateCcw, Plus, Sparkles } from "lucide-react";

export default function SettingsPage() {
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [resetting, setResetting] = useState(false);

  // Snapshot form
  const [snapForm, setSnapForm] = useState({
    accountId: "",
    snapshotDate: new Date().toISOString().slice(0, 10),
    followers: "",
    views: "",
    reach: "",
    interactions: "",
    postsPublished: "",
    denominatorType: "views" as DenominatorType,
    notes: "",
  });
  const [savingSnap, setSavingSnap] = useState(false);

  // Post metric form
  const [postForm, setPostForm] = useState({
    accountId: "",
    title: "",
    publishedDate: new Date().toISOString().slice(0, 10),
    format: "Short Video",
    views: "",
    reach: "",
    likes: "",
    comments: "",
    shares: "",
    saves: "",
    hashtags: "",
  });
  const [savingPost, setSavingPost] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data.settings);
      setAccounts(data.accounts ?? []);
      if (data.accounts?.length) {
        setSnapForm((f) => (f.accountId ? f : { ...f, accountId: data.accounts[0].id }));
        setPostForm((f) => (f.accountId ? f : { ...f, accountId: data.accounts[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  function flash(msg: string) {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(""), 3000);
  }

  async function saveWorkspaceSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings?target=settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        const updated = await res.json();
        setSettings(updated);
        flash("Workspace settings saved.");
      }
    } finally {
      setSavingSettings(false);
    }
  }

  async function saveAccount(acc: Account) {
    const res = await fetch("/api/settings?target=account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(acc),
    });
    if (res.ok) {
      const updated = await res.json();
      setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      flash(`Saved ${updated.name}.`);
    }
  }

  async function handleAddSnapshot(e: React.FormEvent) {
    e.preventDefault();
    if (!snapForm.accountId) return;
    setSavingSnap(true);
    try {
      const acc = accounts.find((a) => a.id === snapForm.accountId);
      const denom: DenominatorType = acc?.platform === "instagram" ? "reach" : acc?.platform === "linkedin" ? "impressions" : "views";
      const res = await fetch("/api/snapshots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: snapForm.accountId,
          snapshotDate: snapForm.snapshotDate,
          followers: snapForm.followers !== "" ? Number(snapForm.followers) : null,
          views: snapForm.views !== "" ? Number(snapForm.views) : null,
          reach: snapForm.reach !== "" ? Number(snapForm.reach) : null,
          interactions: snapForm.interactions !== "" ? Number(snapForm.interactions) : null,
          postsPublished: snapForm.postsPublished !== "" ? Number(snapForm.postsPublished) : null,
          denominatorType: denom,
          source: "manual_entry",
          notes: snapForm.notes,
        }),
      });
      if (res.ok) {
        setSnapForm((f) => ({ ...f, followers: "", views: "", reach: "", interactions: "", postsPublished: "", notes: "" }));
        flash("Account snapshot logged.");
      }
    } finally {
      setSavingSnap(false);
    }
  }

  async function handleAddPostMetric(e: React.FormEvent) {
    e.preventDefault();
    if (!postForm.accountId || !postForm.title.trim()) return;
    setSavingPost(true);
    try {
      const acc = accounts.find((a) => a.id === postForm.accountId);
      const denom: DenominatorType = acc?.platform === "instagram" ? "reach" : acc?.platform === "linkedin" ? "impressions" : "views";
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: postForm.accountId,
          ideaId: null,
          title: postForm.title.trim(),
          publishedDate: postForm.publishedDate,
          postUrl: "",
          format: postForm.format,
          views: postForm.views !== "" ? Number(postForm.views) : null,
          reach: postForm.reach !== "" ? Number(postForm.reach) : null,
          likes: postForm.likes !== "" ? Number(postForm.likes) : null,
          comments: postForm.comments !== "" ? Number(postForm.comments) : null,
          shares: postForm.shares !== "" ? Number(postForm.shares) : null,
          saves: postForm.saves !== "" ? Number(postForm.saves) : null,
          denominatorType: denom,
          avgWatchTimeSec: null,
          durationSec: null,
          hashtags: postForm.hashtags.split(/\s+/).filter(Boolean),
          source: "manual_entry",
          notes: "",
        }),
      });
      if (res.ok) {
        setPostForm((f) => ({ ...f, title: "", views: "", reach: "", likes: "", comments: "", shares: "", saves: "", hashtags: "" }));
        flash("Post metric logged.");
      }
    } finally {
      setSavingPost(false);
    }
  }

  async function handleReset(mode: "seed" | "empty") {
    setResetting(true);
    try {
      const res = await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      if (res.ok) {
        await fetchAll();
        flash(mode === "seed" ? "Workspace restored to sample data." : "Workspace cleared.");
      }
    } finally {
      setResetting(false);
    }
  }

  const inputClass = "w-full rounded-xl px-3 py-2 text-sm outline-none";
  const inputStyle = { background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)" };

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="px-5 sm:px-8 pb-10 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>Settings</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Configure your accounts, manual analytics logs, and exports.
          </p>
        </div>
        {savedNotice && (
          <div
            className="panel-enter inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
            style={{ background: "var(--sage-50)", color: "var(--sage-700)", border: "1px solid var(--sage-100)" }}
          >
            <Check size={13} />
            {savedNotice}
          </div>
        )}
      </div>

      {/* Exports & Reports */}
      <section className="rounded-2xl p-6" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
        <h2 className="font-semibold text-base mb-1" style={{ color: "var(--text-primary)" }}>Exports & Calendar Sync</h2>
        <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
          Export your scheduled content to Apple Calendar / Google Calendar (.ics) or download a clean PDF analytics summary.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/export/ics"
            download="imflow-schedule.ics"
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border"
            style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-strong)", color: "var(--text-primary)" }}
          >
            <Calendar size={15} />
            Download ICS Calendar
          </a>
          <PdfExportButton period={settings.defaultPeriodDays} label="Download PDF Report" />
        </div>
      </section>

      {/* Workspace Preferences */}
      <section className="rounded-2xl p-6" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>Workspace Preferences</h2>
          <span
            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium"
            style={{ background: "var(--lavender-50)", color: "var(--lavender-600)" }}
          >
            <Sparkles size={12} />
            AI Mode: {settings.aiModeLabel}
          </span>
        </div>
        <form onSubmit={saveWorkspaceSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>Creator Name</label>
              <input
                type="text"
                value={settings.ownerName}
                onChange={(e) => setSettings({ ...settings, ownerName: e.target.value })}
                className={inputClass}
                style={inputStyle}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>Week Starts On</label>
              <select
                value={settings.weekStartsOn}
                onChange={(e) => setSettings({ ...settings, weekStartsOn: e.target.value as "monday" | "sunday" })}
                className={inputClass}
                style={inputStyle}
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--text-secondary)" }}>Default Period</label>
              <select
                value={settings.defaultPeriodDays}
                onChange={(e) => setSettings({ ...settings, defaultPeriodDays: Number(e.target.value) as PeriodDays })}
                className={inputClass}
                style={inputStyle}
              >
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm cursor-pointer" style={{ color: "var(--text-secondary)" }}>
            <input
              type="checkbox"
              checked={settings.storyRemindersEnabled}
              onChange={(e) => setSettings({ ...settings, storyRemindersEnabled: e.target.checked })}
              className="rounded"
            />
            Show gentle story reminders on Overview
          </label>

          <button
            type="submit"
            disabled={savingSettings}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
            style={{ background: "var(--lavender-500)" }}
          >
            {savingSettings && <Spinner size={14} />}
            Save Preferences
          </button>
        </form>
      </section>

      {/* Accounts Configuration */}
      <section className="rounded-2xl p-6" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
        <h2 className="font-semibold text-base mb-1" style={{ color: "var(--text-primary)" }}>Your 5 Accounts</h2>
        <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
          Update account handles, purpose, and creative guardrails (like original storytelling priority or trends opt-in).
        </p>
        <div className="space-y-4">
          {accounts.map((acc) => (
            <div key={acc.id} className="rounded-xl p-4 space-y-3" style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>{acc.name}</span>
                  <PlatformBadge platform={acc.platform} />
                </div>
                <button
                  type="button"
                  onClick={() => saveAccount(acc)}
                  className="btn-press text-xs font-semibold px-3 py-1.5 rounded-lg text-white"
                  style={{ background: "var(--lavender-500)" }}
                >
                  Save Account
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={acc.handle}
                  onChange={(e) => setAccounts((prev) => prev.map((a) => (a.id === acc.id ? { ...a, handle: e.target.value } : a)))}
                  placeholder="@handle"
                  className={inputClass}
                  style={{ ...inputStyle, background: "white" }}
                />
                <input
                  type="text"
                  value={acc.purpose}
                  onChange={(e) => setAccounts((prev) => prev.map((a) => (a.id === acc.id ? { ...a, purpose: e.target.value } : a)))}
                  placeholder="Account purpose"
                  className={inputClass}
                  style={{ ...inputStyle, background: "white" }}
                />
              </div>
              <div className="flex flex-wrap gap-5 text-xs" style={{ color: "var(--text-secondary)" }}>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acc.trendsOptIn}
                    onChange={(e) => setAccounts((prev) => prev.map((a) => (a.id === acc.id ? { ...a, trendsOptIn: e.target.checked } : a)))}
                  />
                  Trends opt-in
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acc.prioritizeOriginalStorytelling}
                    onChange={(e) => setAccounts((prev) => prev.map((a) => (a.id === acc.id ? { ...a, prioritizeOriginalStorytelling: e.target.checked } : a)))}
                  />
                  Prioritize original storytelling
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Manual Data Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Snapshot */}
        <section className="rounded-2xl p-6" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Database size={16} style={{ color: "var(--lavender-500)" }} />
            <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>Log Account Snapshot</h2>
          </div>
          <form onSubmit={handleAddSnapshot} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Account</label>
                <select value={snapForm.accountId} onChange={(e) => setSnapForm({ ...snapForm, accountId: e.target.value })} className={inputClass} style={inputStyle}>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Date</label>
                <input type="date" value={snapForm.snapshotDate} onChange={(e) => setSnapForm({ ...snapForm, snapshotDate: e.target.value })} className={inputClass} style={inputStyle} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" placeholder="Followers" value={snapForm.followers} onChange={(e) => setSnapForm({ ...snapForm, followers: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Views" value={snapForm.views} onChange={(e) => setSnapForm({ ...snapForm, views: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Reach" value={snapForm.reach} onChange={(e) => setSnapForm({ ...snapForm, reach: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Interactions" value={snapForm.interactions} onChange={(e) => setSnapForm({ ...snapForm, interactions: e.target.value })} className={inputClass} style={inputStyle} />
            </div>
            <input type="number" placeholder="Posts published in period" value={snapForm.postsPublished} onChange={(e) => setSnapForm({ ...snapForm, postsPublished: e.target.value })} className={inputClass} style={inputStyle} />
            <button type="submit" disabled={savingSnap} className="btn-press w-full py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2" style={{ background: "var(--sage-500)" }}>
              {savingSnap ? <Spinner size={14} /> : <Plus size={14} />}
              Add Snapshot
            </button>
          </form>
        </section>

        {/* Add Post Metric */}
        <section className="rounded-2xl p-6" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Plus size={16} style={{ color: "var(--pink-500)" }} />
            <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>Log Post Performance</h2>
          </div>
          <form onSubmit={handleAddPostMetric} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Account</label>
                <select value={postForm.accountId} onChange={(e) => setPostForm({ ...postForm, accountId: e.target.value })} className={inputClass} style={inputStyle}>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Published Date</label>
                <input type="date" value={postForm.publishedDate} onChange={(e) => setPostForm({ ...postForm, publishedDate: e.target.value })} className={inputClass} style={inputStyle} required />
              </div>
            </div>
            <input type="text" placeholder="Post title *" value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} className={inputClass} style={inputStyle} required />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" placeholder="Views" value={postForm.views} onChange={(e) => setPostForm({ ...postForm, views: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Reach" value={postForm.reach} onChange={(e) => setPostForm({ ...postForm, reach: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Likes" value={postForm.likes} onChange={(e) => setPostForm({ ...postForm, likes: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Comments" value={postForm.comments} onChange={(e) => setPostForm({ ...postForm, comments: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Shares" value={postForm.shares} onChange={(e) => setPostForm({ ...postForm, shares: e.target.value })} className={inputClass} style={inputStyle} />
              <input type="number" placeholder="Saves" value={postForm.saves} onChange={(e) => setPostForm({ ...postForm, saves: e.target.value })} className={inputClass} style={inputStyle} />
            </div>
            <input type="text" placeholder="Hashtags (space-separated, e.g. #storytime #dance)" value={postForm.hashtags} onChange={(e) => setPostForm({ ...postForm, hashtags: e.target.value })} className={inputClass} style={inputStyle} />
            <button type="submit" disabled={savingPost} className="btn-press w-full py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2" style={{ background: "var(--pink-500)" }}>
              {savingPost ? <Spinner size={14} /> : <Plus size={14} />}
              Add Post Metric
            </button>
          </form>
        </section>
      </div>

      {/* Reset Workspace */}
      <section className="rounded-2xl p-6" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
        <h2 className="font-semibold text-base mb-1" style={{ color: "var(--text-primary)" }}>Workspace Data</h2>
        <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
          Re-seed with realistic sample data or clear all content to start fresh with your 5 accounts.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleReset("seed")}
            disabled={resetting}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border"
            style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-strong)", color: "var(--text-primary)" }}
          >
            <RotateCcw size={14} />
            Re-seed Sample Data
          </button>
          <button
            type="button"
            onClick={() => handleReset("empty")}
            disabled={resetting}
            className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
            style={{ background: "var(--rose-50)", color: "var(--rose-700)" }}
          >
            Clear All Content
          </button>
        </div>
      </section>
    </div>
  );
}
