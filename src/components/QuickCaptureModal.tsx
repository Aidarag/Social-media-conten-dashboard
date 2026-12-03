"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { Plus, Sparkles } from "lucide-react";
import type { Account, Idea } from "@/lib/types";

interface Props {
  accounts: Account[];
  onCreated: (idea: Idea) => void;
  triggerVariant?: "fab" | "button" | "none";
  triggerLabel?: string;
  externalOpen?: boolean;
  onExternalClose?: () => void;
}

export function QuickCaptureModal({
  accounts,
  onCreated,
  triggerVariant = "fab",
  triggerLabel = "Quick Add Idea",
  externalOpen,
  onExternalClose,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (externalOpen !== undefined) {
      if (!next) onExternalClose?.();
    } else {
      setInternalOpen(next);
    }
  };

  const [rawNote, setRawNote] = useState("");
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [useAi, setUseAi] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleAccount(id: string) {
    setSelectedAccounts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rawNote.trim()) return;
    setLoading(true);
    setError("");
    try {
      let payload: Record<string, unknown> = {
        rawNote: rawNote.trim(),
        accountIds: selectedAccounts,
      };

      if (useAi) {
        try {
          const aiRes = await fetch("/api/ideas/organize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rawNote: rawNote.trim() }),
          });
          if (aiRes.ok) {
            const org = await aiRes.json();
            payload = {
              ...payload,
              title: org.suggestedTitle,
              description: org.suggestedDescription,
              category: org.suggestedCategory,
              audience: org.suggestedAudience,
              format: org.suggestedFormat,
              accountIds:
                selectedAccounts.length > 0 ? selectedAccounts : org.suggestedAccountIds ?? [],
            };
          }
        } catch {
          // Save raw note cleanly even if AI fails
        }
      }

      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to save");
      const idea = await res.json();
      onCreated(idea);
      setRawNote("");
      setSelectedAccounts([]);
      setOpen(false);
    } catch {
      setError("Could not save idea. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {triggerVariant === "button" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-press inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold text-white"
          style={{ background: "#111317" }}
        >
          <Plus size={15} />
          {triggerLabel}
        </button>
      ) : triggerVariant === "fab" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-press fixed bottom-20 md:bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full shadow-lg font-semibold text-sm text-white"
          style={{ background: "#111317" }}
          aria-label={triggerLabel}
        >
          <Plus size={16} />
          {triggerLabel}
        </button>
      ) : null}

      <Modal open={open} onClose={() => setOpen(false)} title="Quick Add Idea" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Write freely in French or English — no required fields. Saved directly to your Ideas page.
          </p>

          <textarea
            autoFocus
            rows={5}
            value={rawNote}
            onChange={(e) => setRawNote(e.target.value)}
            placeholder="Ex: Idée pour Les Aventures de Im — filmer ma routine du mardi soir…"
            className="w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
            style={{
              background: "var(--bg-canvas)",
              border: "1px solid var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />

          {accounts.length > 0 && (
            <div>
              <p className="text-[11px] font-medium mb-2" style={{ color: "var(--text-muted)" }}>
                Assign accounts (optional — supports multiple accounts)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {accounts.map((acc) => {
                  const active = selectedAccounts.includes(acc.id);
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => toggleAccount(acc.id)}
                      className="btn-press text-xs px-3 py-1 rounded-full font-medium"
                      style={{
                        background: active ? "#111317" : "var(--bg-subtle)",
                        color: active ? "#ffffff" : "var(--text-secondary)",
                      }}
                    >
                      {acc.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: "var(--text-secondary)" }}>
            <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} />
            <Sparkles size={12} style={{ color: "#16a34a" }} />
            Auto-organize title, category & accounts with AI (preserves my original note)
          </label>

          {error && <p className="text-xs" style={{ color: "var(--rose-700)" }}>{error}</p>}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-press flex-1 py-2 rounded-full text-sm font-medium border"
              style={{
                border: "1px solid var(--border-subtle)",
                color: "var(--text-secondary)",
                background: "var(--bg-canvas)",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !rawNote.trim()}
              className="btn-press flex-1 py-2 rounded-full text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: "#111317" }}
            >
              {loading && <Spinner size={14} />}
              Save to Ideas
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
