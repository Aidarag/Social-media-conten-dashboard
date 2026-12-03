"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Search, SlidersHorizontal } from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";

const TOP_NAV = [
  { href: "/overview", label: "Overview" },
  { href: "/ideas", label: "Ideas" },
  { href: "/planner", label: "Schedule" },
  { href: "/analytics", label: "Analytics" },
  { href: "/strategy", label: "Strategy" },
  { href: "/goals", label: "Goals" },
];

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { settings, activeStories } = useWorkspace();
  const [query, setQuery] = useState("");

  const ownerName = settings?.ownerName || "Im";
  const initial = ownerName.slice(0, 1).toUpperCase();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/ideas");
      return;
    }
    router.push(`/ideas?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="sticky top-0 z-20 px-4 sm:px-7 pt-4 pb-2">
      <div className="max-w-[1340px] mx-auto flex items-center justify-between gap-3">
        {/* Left: Brand 4-quadrant emblem + Avatar (Tessera top-left) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/overview"
            aria-label="Imflow home"
            className="btn-press w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
            style={{ background: "#111317" }}
          >
            <div className="grid grid-cols-2 gap-0.5 w-4 h-4">
              <span className="rounded-[2px] bg-white/95" />
              <span className="rounded-[2px]" style={{ background: "#34d399" }} />
              <span className="rounded-[2px] bg-white/75" />
              <span className="rounded-[2px] bg-white/95" />
            </div>
          </Link>

          <Link
            href="/settings"
            aria-label="Profile & settings"
            className="btn-press w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-sm"
            style={{
              background: "linear-gradient(135deg, #f9a8d4 0%, #c084fc 100%)",
              color: "#ffffff",
            }}
          >
            {initial}
          </Link>
        </div>

        {/* Center: Floating Pill Navigation (Tessera top-center) */}
        <nav
          aria-label="Top navigation"
          className="hidden lg:flex items-center gap-1.5"
        >
          {TOP_NAV.map(({ href, label }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="btn-press px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors"
                style={{
                  background: active ? "#111317" : "rgba(255, 255, 255, 0.85)",
                  color: active ? "#ffffff" : "#374151",
                  border: active ? "1px solid #111317" : "1px solid rgba(255,255,255,0.95)",
                  boxShadow: active
                    ? "0 4px 12px rgba(17, 19, 23, 0.16)"
                    : "0 2px 8px rgba(15, 23, 42, 0.04)",
                }}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Frosted Search Pill + Bell + Settings (Tessera top-right) */}
        <div className="flex items-center gap-2 shrink-0">
          <form onSubmit={handleSearch} className="hidden sm:block">
            <div
              className="flex items-center gap-2 rounded-full px-3.5 py-1.5 w-48 lg:w-56"
              style={{
                background: "rgba(255, 255, 255, 0.82)",
                border: "1px solid rgba(255, 255, 255, 0.95)",
                boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
              }}
            >
              <Search size={13} style={{ color: "#6b7280" }} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search or ask"
                aria-label="Search or ask"
                className="flex-1 text-xs outline-none bg-transparent min-w-0"
                style={{ color: "#111317" }}
              />
              <span
                className="text-[10px] font-mono-num px-1.5 py-0.5 rounded-md"
                style={{ background: "#f3f4f6", color: "#6b7280" }}
              >
                ⌘K
              </span>
            </div>
          </form>

          <Link
            href="/planner?view=calendar"
            aria-label="Reminders"
            className="btn-press relative w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(255, 255, 255, 0.85)",
              border: "1px solid rgba(255,255,255,0.95)",
              color: "#374151",
              boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
            }}
          >
            <Bell size={14} />
            {activeStories.length > 0 && (
              <span
                className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                style={{ background: "#ec4899" }}
              />
            )}
          </Link>

          <Link
            href="/settings"
            aria-label="Settings"
            className="btn-press w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(255, 255, 255, 0.85)",
              border: "1px solid rgba(255,255,255,0.95)",
              color: "#374151",
              boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
            }}
          >
            <SlidersHorizontal size={14} />
          </Link>
        </div>
      </div>
    </header>
  );
}
