import type { Platform } from "@/lib/types";
import { Instagram, Linkedin } from "lucide-react";

function TikTokIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.14 8.14 0 004.78 1.52V6.76a4.84 4.84 0 01-1.01-.07z" />
    </svg>
  );
}

const PLATFORM_COLORS: Record<Platform, string> = {
  tiktok: "#000000",
  instagram: "#e1306c",
  linkedin: "#0a66c2",
};

const PLATFORM_BG: Record<Platform, string> = {
  tiktok: "#f3f3f3",
  instagram: "#fdf0f5",
  linkedin: "#eef3fa",
};

interface Props {
  platform: Platform;
  size?: "sm" | "md";
}

export function PlatformBadge({ platform, size = "sm" }: Props) {
  const iconSize = size === "sm" ? 12 : 15;
  const color = PLATFORM_COLORS[platform];
  const bg = PLATFORM_BG[platform];
  const pad = size === "sm" ? "px-2 py-0.5" : "px-2.5 py-1";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  const Icon =
    platform === "tiktok"
      ? () => <TikTokIcon size={iconSize} />
      : platform === "instagram"
      ? () => <Instagram size={iconSize} />
      : () => <Linkedin size={iconSize} />;

  const label =
    platform === "tiktok" ? "TikTok" : platform === "instagram" ? "Instagram" : "LinkedIn";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${pad} ${textSize}`}
      style={{ background: bg, color }}
    >
      <Icon />
      {label}
    </span>
  );
}
