"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import type { Account, Platform } from "@/lib/types";
import type { AccountPeriodSummary } from "@/lib/analytics";

function OfficialInstagramLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="igGrad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#igGrad)" />
      <rect x="5.5" y="5.5" width="13" height="13" rx="3.8" stroke="#ffffff" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.1" stroke="#ffffff" strokeWidth="1.8" />
      <circle cx="15.8" cy="8.2" r="0.95" fill="#ffffff" />
    </svg>
  );
}

function OfficialTikTokLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#010101" />
      <path
        d="M15.8 6.4a3.6 3.6 0 002.6 1.1v2.2a5.8 5.8 0 01-2.6-.7v4.7a4.3 4.3 0 11-3.7-4.2v2.3a2 2 0 101.4 1.9V4.8h2.3v1.6z"
        fill="#25F4EE"
        transform="translate(-0.7, -0.5)"
      />
      <path
        d="M15.8 6.4a3.6 3.6 0 002.6 1.1v2.2a5.8 5.8 0 01-2.6-.7v4.7a4.3 4.3 0 11-3.7-4.2v2.3a2 2 0 101.4 1.9V4.8h2.3v1.6z"
        fill="#FE2C55"
        transform="translate(0.7, 0.5)"
      />
      <path
        d="M15.8 6.4a3.6 3.6 0 002.6 1.1v2.2a5.8 5.8 0 01-2.6-.7v4.7a4.3 4.3 0 11-3.7-4.2v2.3a2 2 0 101.4 1.9V4.8h2.3v1.6z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function OfficialLinkedInLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#0A66C2" />
      <path
        d="M7.8 9.7v7.5H5.4V9.7h2.4zm.15-2.2a1.35 1.35 0 11-2.7 0 1.35 1.35 0 012.7 0zM18.6 12.9v4.3h-2.4v-3.9c0-.95-.35-1.6-1.2-1.6-.65 0-1.05.44-1.22.86-.06.15-.08.36-.08.58v4.06h-2.4s.03-6.58 0-7.5h2.4v1.06c.32-.5.9-1.2 2.18-1.2 1.6 0 2.72 1.04 2.72 3.34z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function fmtNum(n: number | null): string {
  if (n === null) return "—";
  return n.toLocaleString();
}

interface Props {
  accounts: Account[];
  summaries: AccountPeriodSummary[];
  activeDaysByAccount: Record<string, { activeCount: number; days: boolean[] }>;
  onAccountAdded: (account: Account) => void;
}

const PLATFORM_CONFIG: Array<{
  platform: Platform;
  label: string;
  gradient: string;
  shadow: string;
}> = [
  {
    platform: "instagram",
    label: "Instagram",
    gradient: "linear-gradient(160deg, #39c96b 0%, #198c44 52%, #0c5528 100%)",
    shadow: "0 14px 32px rgba(22, 138, 68, 0.24)",
  },
  {
    platform: "tiktok",
    label: "TikTok",
    gradient: "linear-gradient(160deg, #e046cf 0%, #8c17a8 55%, #3a0868 100%)",
    shadow: "0 14px 32px rgba(140, 23, 168, 0.24)",
  },
  {
    platform: "linkedin",
    label: "LinkedIn",
    gradient: "linear-gradient(160deg, #5d8eff 0%, #2a52e8 55%, #111f78 100%)",
    shadow: "0 14px 32px rgba(42, 82, 232, 0.24)",
  },
];

export function PlatformCards({ accounts, summaries, activeDaysByAccount, onAccountAdded }: Props) {
  const [selectedByPlatform, setSelectedByPlatform] = useState<Record<Platform, string>>({
    instagram: "",
    tiktok: "",
    linkedin: "",
  });
  const [openDropdown, setOpenDropdown] = useState<Platform | null>(null);

  // Add account modal state
  const [addModalPlatform, setAddModalPlatform] = useState<Platform | null>(null);
  const [newName, setNewName] = useState("");
  const [newHandle, setNewHandle] = useState("");
  const [savingAcc, setSavingAcc] = useState(false);

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!addModalPlatform || !newName.trim() || !newHandle.trim()) return;
    setSavingAcc(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: addModalPlatform,
          name: newName.trim(),
          handle: newHandle.trim(),
        }),
      });
      if (res.ok) {
        const created: Account = await res.json();
        setSelectedByPlatform((prev) => ({ ...prev, [addModalPlatform]: created.id }));
        onAccountAdded(created);
        setNewName("");
        setNewHandle("");
        setAddModalPlatform(null);
      }
    } finally {
      setSavingAcc(false);
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {PLATFORM_CONFIG.map(({ platform, label, gradient, shadow }) => {
          const platformAccounts = accounts.filter((a) => a.platform === platform);
          const activeId =
            selectedByPlatform[platform] &&
            platformAccounts.some((a) => a.id === selectedByPlatform[platform])
              ? selectedByPlatform[platform]
              : platformAccounts[0]?.id ?? "";
          const activeAccount = platformAccounts.find((a) => a.id === activeId) ?? null;
          const summary = activeAccount
            ? summaries.find((s) => s.accountId === activeAccount.id) ?? null
            : null;
          const activity = activeAccount
            ? activeDaysByAccount[activeAccount.id] ?? { activeCount: 0, days: Array(30).fill(false) }
            : { activeCount: 0, days: Array(30).fill(false) };

          const growthLabel =
            summary && summary.followerGrowth.direction !== "unavailable"
              ? summary.followerGrowth.deltaPct !== null
                ? `${summary.followerGrowth.deltaPct >= 0 ? "↗ +" : "↘ "}${summary.followerGrowth.deltaPct.toFixed(1)}%`
                : summary.followerGrowth.label
              : "—";

          const isMenuOpen = openDropdown === platform;

          return (
            <div
              key={platform}
              className="relative rounded-[24px] p-4 sm:p-5 text-white flex flex-col justify-between min-h-[214px]"
              style={{ background: gradient, boxShadow: shadow }}
            >
              {/* Top Row: Official Full-Color Logo + Platform Name + Account Dropdown */}
              <div>
                <div className="flex items-center justify-between gap-1.5 mb-3">
                  <div className="inline-flex items-center gap-1.5 min-w-0">
                    <span className="shrink-0 shadow-sm rounded-[6px] overflow-hidden">
                      {platform === "instagram" ? (
                        <OfficialInstagramLogo />
                      ) : platform === "tiktok" ? (
                        <OfficialTikTokLogo />
                      ) : (
                        <OfficialLinkedInLogo />
                      )}
                    </span>
                    <span className="text-xs font-semibold tracking-tight text-white/95 truncate">
                      {label}
                    </span>
                  </div>

                  {/* Account Dropdown Trigger */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(isMenuOpen ? null : platform)}
                      className="btn-press inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium bg-white/18 hover:bg-white/25 text-white max-w-[108px]"
                      aria-label={`Select ${label} account`}
                    >
                      <span className="truncate">{activeAccount?.handle ?? "Account"}</span>
                      <ChevronDown size={10} className="shrink-0" />
                    </button>

                    {isMenuOpen && (
                      <div
                        className="panel-enter absolute right-0 top-full mt-1.5 w-44 rounded-2xl p-1.5 z-40 shadow-xl text-left"
                        style={{ background: "#16181d", border: "1px solid rgba(255,255,255,0.12)" }}
                      >
                        {platformAccounts.map((acc) => {
                          const selected = acc.id === activeAccount?.id;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => {
                                setSelectedByPlatform((prev) => ({ ...prev, [platform]: acc.id }));
                                setOpenDropdown(null);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] transition-colors"
                              style={{
                                background: selected ? "rgba(255,255,255,0.14)" : "transparent",
                                color: "#ffffff",
                              }}
                            >
                              <p className="font-semibold truncate">{acc.handle}</p>
                              <p className="text-[9.5px] text-white/60 truncate">{acc.name}</p>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            setOpenDropdown(null);
                            setAddModalPlatform(platform);
                          }}
                          className="w-full flex items-center gap-1.5 px-2.5 py-1.5 mt-1 rounded-xl text-[11px] font-semibold text-emerald-300 hover:bg-white/10"
                        >
                          <Plus size={11} />
                          Add account
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Follower Count + Instagram-style Growth Percentage Pill */}
                <p className="font-mono-num text-[28px] sm:text-[30px] font-bold leading-none tracking-tight">
                  {fmtNum(summary?.latestFollowers ?? null)}
                </p>
                <div className="mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium bg-white/18 backdrop-blur-sm text-white/95">
                  <span>{growthLabel}</span>
                </div>
              </div>

              {/* Bottom: Dynamic "X/30 days active" + LinkedIn-style 30-dot Consistency Matrix */}
              <div className="mt-3.5">
                <p className="font-mono-num text-[10.5px] font-medium text-white/85 mb-1.5">
                  {activity.activeCount}/30 days active
                </p>
                <div className="grid grid-cols-10 gap-1.5 items-center">
                  {activity.days.slice(0, 30).map((isActive, idx) => (
                    <span
                      key={idx}
                      className="w-1.5 h-1.5 rounded-[2px]"
                      style={{
                        background: isActive
                          ? "rgba(255, 255, 255, 0.96)"
                          : "rgba(255, 255, 255, 0.22)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Persistent "+ Add account" Modal */}
      <Modal
        open={addModalPlatform !== null}
        onClose={() => setAddModalPlatform(null)}
        title={`Add ${addModalPlatform ? addModalPlatform.charAt(0).toUpperCase() + addModalPlatform.slice(1) : ""} Account`}
        size="sm"
      >
        <form onSubmit={handleCreateAccount} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
              Account Name
            </label>
            <input
              autoFocus
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Instagram — Second Account"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)" }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
              Handle
            </label>
            <input
              type="text"
              required
              value={newHandle}
              onChange={(e) => setNewHandle(e.target.value)}
              placeholder="@handle"
              className="w-full rounded-xl px-3 py-2 text-sm outline-none"
              style={{ background: "var(--bg-canvas)", border: "1px solid var(--border-subtle)" }}
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAddModalPlatform(null)}
              className="btn-press flex-1 py-2 rounded-full text-xs font-medium border"
              style={{ border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAcc || !newName.trim() || !newHandle.trim()}
              className="btn-press flex-1 py-2 rounded-full text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              style={{ background: "#111317" }}
            >
              {savingAcc && <Spinner size={12} />}
              Add Account
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
