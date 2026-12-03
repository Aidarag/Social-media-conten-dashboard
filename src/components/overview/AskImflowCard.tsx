"use client";

import { useState, useMemo } from "react";
import { ArrowUp } from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import type { Account } from "@/lib/types";
import type { UpcomingPublicationItem } from "@/components/overview/SchedulePreviewCard";

interface Props {
  accounts: Account[];
  upcoming: UpcomingPublicationItem[];
  readyCount: number;
}

export function AskImflowCard({ accounts, upcoming, readyCount }: Props) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [replyText, setReplyText] = useState<string | null>(null);

  const suggestedQuestions = useMemo(() => {
    const firstAcc = accounts.find((a) => a.id === "tiktok-aventures") ?? accounts[0];
    const nextPub = upcoming[0];
    return [
      readyCount > 0
        ? `How should I schedule my ${readyCount} ready idea${readyCount !== 1 ? "s" : ""}?`
        : "Which raw ideas should I develop first this week?",
      firstAcc
        ? `What's working best on ${firstAcc.name.split("—")[1]?.trim() || firstAcc.name}?`
        : "Which account should I prioritize this week?",
      nextPub
        ? `Help me sharpen the hook for "${nextPub.ideaTitle.slice(0, 28)}${nextPub.ideaTitle.length > 28 ? "…" : ""}"`
        : "Suggest a balanced posting cadence for my accounts",
    ];
  }, [accounts, upcoming, readyCount]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading) return;
    setLoading(true);
    setReplyText(null);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: input.trim() }),
      });
      const data = await res.json();
      if (data.answer) {
        setReplyText(data.answer);
      } else if (data.message) {
        setReplyText(data.message);
      } else if (data.error) {
        setReplyText(data.error);
      }
    } catch {
      setReplyText("Could not reach Ask Imflow service.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="relative overflow-hidden rounded-[26px] p-5 flex flex-col justify-between h-full min-h-[310px]"
      style={{
        background:
          "linear-gradient(155deg, #1d5bf6 0%, #5ea8ff 36%, #99d7ff 58%, #63e6be 84%, #2fd48c 100%)",
        boxShadow: "0 16px 36px rgba(37, 99, 235, 0.18)",
      }}
    >
      {/* Subtle luminous radial glow */}
      <div
        className="pointer-events-none absolute -top-10 -right-10 w-44 h-44 rounded-full opacity-40 blur-2xl"
        style={{ background: "#ffffff" }}
      />

      {/* Top Floating 4-Cube Emblem */}
      <div className="relative flex flex-col items-center text-center pt-1">
        <div className="grid grid-cols-2 gap-1.5 p-2 mb-3 -rotate-6" aria-hidden="true">
          <span
            className="w-7 h-7 rounded-xl shadow-md"
            style={{
              background: "linear-gradient(135deg, rgba(255,255,255,0.92), rgba(255,255,255,0.45))",
              border: "1px solid rgba(255,255,255,0.8)",
            }}
          />
          <span
            className="w-7 h-7 rounded-xl shadow-md"
            style={{
              background: "linear-gradient(135deg, #34d399, #059669)",
              border: "1px solid rgba(255,255,255,0.6)",
            }}
          />
          <span
            className="w-7 h-7 rounded-xl shadow-md"
            style={{
              background: "linear-gradient(135deg, rgba(255,255,255,0.82), rgba(255,255,255,0.35))",
              border: "1px solid rgba(255,255,255,0.7)",
            }}
          />
          <span
            className="w-7 h-7 rounded-xl shadow-md"
            style={{
              background: "linear-gradient(135deg, rgba(255,255,255,0.88), rgba(255,255,255,0.42))",
              border: "1px solid rgba(255,255,255,0.75)",
            }}
          />
        </div>

        <h2 className="text-xl font-bold tracking-tight" style={{ color: "#0f172a" }}>
          Ask Imflow
        </h2>
        <p className="text-xs mt-1 max-w-[230px] leading-relaxed" style={{ color: "rgba(15, 23, 42, 0.72)" }}>
          Ask about your ideas, content performance, or schedule.
        </p>
      </div>

      {/* Personalized Suggested Question Pills */}
      <div className="relative space-y-1.5 my-3">
        {suggestedQuestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => {
              setInput(q);
              setReplyText(null);
            }}
            className="btn-press w-full text-center rounded-full px-3.5 py-2 text-[11px] font-medium shadow-sm transition-transform truncate"
            style={{
              background: "rgba(255, 255, 255, 0.88)",
              color: "#111317",
            }}
            title={q}
          >
            {q}
          </button>
        ))}

        {replyText && (
          <p
            className="panel-enter text-left text-[11px] leading-relaxed px-3 py-2 rounded-2xl max-h-24 overflow-y-auto"
            style={{ background: "rgba(15, 23, 42, 0.84)", color: "#ffffff" }}
          >
            {replyText}
          </p>
        )}
      </div>

      {/* Bottom Message Input */}
      <form onSubmit={handleSubmit} className="relative">
        <div
          className="flex items-center gap-2 rounded-full pl-3.5 pr-1.5 py-1.5"
          style={{
            background: "rgba(255, 255, 255, 0.86)",
            border: "1px solid rgba(255, 255, 255, 0.95)",
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setReplyText(null);
            }}
            placeholder="Ask Imflow anything…"
            aria-label="Ask Imflow"
            className="flex-1 text-xs outline-none bg-transparent min-w-0"
            style={{ color: "#111317" }}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send question"
            className="btn-press w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0 disabled:opacity-50"
            style={{ background: "#111317" }}
          >
            {loading ? <Spinner size={12} /> : <ArrowUp size={13} />}
          </button>
        </div>
      </form>
    </div>
  );
}
