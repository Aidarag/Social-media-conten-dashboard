"use client";

import { useState } from "react";
import { Instagram, Linkedin } from "lucide-react";
import type { Account, Platform } from "@/lib/types";
import type { AccountPeriodSummary } from "@/lib/analytics";

function TikTokSvg({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.14 8.14 0 004.78 1.52V6.76a4.84 4.84 0 01-1.01-.07z" />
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
}

const PLATFORM_CONFIG: Array<{
  platform: Platform;
  label: string;
  gradient: string;
  shadow: string;
  texture: "bars" | "arc" | "matrix";
}> = [
  {
    platform: "instagram",
    label: "Instagram",
    gradient: "linear-gradient(160deg, #39c96b 0%, #198c44 52%, #0c5528 100%)",
    shadow: "0 14px 32px rgba(22, 138, 68, 0.24)",
    texture: "bars",
  },
  {
    platform: "tiktok",
    label: "TikTok",
    gradient: "linear-gradient(160deg, #e046cf 0%, #8c17a8 55%, #3a0868 100%)",
    shadow: "0 14px 32px rgba(140, 23, 168, 0.24)",
    texture: "arc",
  },
  {
    platform: "linkedin",
    label: "LinkedIn",
    gradient: "linear-gradient(160deg, #5d8eff 0%, #2a52e8 55%, #111f78 100%)",
    shadow: "0 14px 32px rgba(42, 82, 232, 0.24)",
    texture: "matrix",
  },
];

export function PlatformCards({ accounts, summaries }: Props) {
  const [selectedByPlatform, setSelectedByPlatform] = useState<Record<Platform, string>>({
    instagram: "",
    tiktok: "",
    linkedin: "",
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
      {PLATFORM_CONFIG.map(({ platform, label, gradient, shadow, texture }) => {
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

        const growthLabel =
          summary && summary.followerGrowth.direction !== "unavailable"
            ? summary.followerGrowth.deltaPct !== null
              ? `${summary.followerGrowth.deltaPct > 0 ? "↗ +" : "↘ "}${summary.followerGrowth.deltaPct.toFixed(1)}%`
              : summary.followerGrowth.label
            : "No delta yet";

        return (
          <div
            key={platform}
            className="relative overflow-hidden rounded-[24px] p-4 sm:p-5 text-white flex flex-col justify-between min-h-[214px]"
            style={{ background: gradient, boxShadow: shadow }}
          >
            {/* Top header: Platform icon + name + multi-handle switcher */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-lg flex items-center justify-center bg-white/20 backdrop-blur-sm">
                    {platform === "instagram" ? (
                      <Instagram size={13} />
                    ) : platform === "tiktok" ? (
                      <TikTokSvg size={13} />
                    ) : (
                      <Linkedin size={13} />
                    )}
                  </span>
                  <span className="text-xs font-semibold tracking-tight text-white/95">
                    {label}
                  </span>
                </div>
              </div>

              {/* Multi-handle pills (supports switching between accounts on same platform) */}
              {platformAccounts.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2.5">
                  {platformAccounts.map((acc) => {
                    const isSelected = acc.id === activeAccount?.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          setSelectedByPlatform((prev) => ({ ...prev, [platform]: acc.id }))
                        }
                        className="btn-press text-[10px] font-medium px-2 py-0.5 rounded-full truncate max-w-full"
                        style={{
                          background: isSelected ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.16)",
                          color: isSelected ? "#111317" : "rgba(255,255,255,0.9)",
                        }}
                        title={acc.name}
                      >
                        {acc.handle}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Big metric + frosted growth badge */}
              <p className="font-mono-num text-[28px] sm:text-[30px] font-bold leading-none tracking-tight">
                {fmtNum(summary?.latestFollowers ?? null)}
              </p>
              <div className="mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium bg-white/18 backdrop-blur-sm text-white/95">
                <span>{growthLabel}</span>
                <span className="opacity-75">followers</span>
              </div>
            </div>

            {/* Bottom Signature Visual Texture (matching Tessera's 3 cards) */}
            <div className="mt-4 pt-1">
              {texture === "bars" && (
                <div className="grid grid-cols-10 gap-1 items-end h-12 opacity-90">
                  {[3, 4, 4, 5, 6, 5, 7, 6, 8, 9].map((dots, col) => (
                    <div key={col} className="flex flex-col-reverse gap-[2.5px] items-center">
                      {Array.from({ length: 9 }).map((_, row) => (
                        <span
                          key={row}
                          className="w-1.5 h-1.5 rounded-[2px]"
                          style={{
                            background:
                              row < dots
                                ? `rgba(255,255,255,${0.45 + (row / 9) * 0.55})`
                                : "rgba(255,255,255,0.12)",
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {texture === "arc" && (
                <div className="flex flex-col items-center justify-end h-12 relative">
                  <svg viewBox="0 0 140 62" className="w-32 h-14 overflow-visible">
                    {Array.from({ length: 21 }).map((_, i) => {
                      const angle = 180 - (i / 20) * 180;
                      const rad = (angle * Math.PI) / 180;
                      const x1 = 70 + 38 * Math.cos(rad);
                      const y1 = 56 - 38 * Math.sin(rad);
                      const x2 = 70 + 52 * Math.cos(rad);
                      const y2 = 56 - 52 * Math.sin(rad);
                      const engPct = summary?.engagementRate ?? 0;
                      const filled = i <= Math.min(20, Math.round((engPct / 15) * 20));
                      return (
                        <line
                          key={i}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={filled ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.22)"}
                          strokeWidth={2.2}
                          strokeLinecap="round"
                        />
                      );
                    })}
                    <text x="70" y="45" textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="8">
                      engagement
                    </text>
                    <text x="70" y="57" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700" className="font-mono-num">
                      {summary?.engagementRate !== null && summary?.engagementRate !== undefined
                        ? `${summary.engagementRate.toFixed(1)}%`
                        : "—"}
                    </text>
                  </svg>
                </div>
              )}

              {texture === "matrix" && (
                <div className="grid grid-cols-11 gap-1 h-12 items-center">
                  {Array.from({ length: 44 }).map((_, idx) => {
                    const lit = idx % 11 < 8;
                    return (
                      <span
                        key={idx}
                        className="w-1.5 h-1.5 rounded-[2px]"
                        style={{
                          background: lit ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.2)",
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
