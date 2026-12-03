"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Compass,
  LayoutGrid,
  Lightbulb,
  Settings,
  Target,
} from "lucide-react";

const RAIL_ITEMS = [
  { href: "/overview", label: "Overview", icon: LayoutGrid },
  { href: "/ideas", label: "Ideas", icon: Lightbulb },
  { href: "/planner", label: "Content Planner", icon: CalendarDays },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/strategy", label: "Strategy", icon: Compass },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop Compact Floating Icon Rail (Tessera reference) */}
      <aside
        aria-label="Primary icon navigation"
        className="hidden md:flex fixed left-4 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-1.5 py-2.5 px-2 rounded-full"
        style={{
          background: "rgba(255, 255, 255, 0.88)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(255, 255, 255, 0.95)",
          boxShadow: "0 10px 28px rgba(15, 23, 42, 0.06)",
        }}
      >
        {RAIL_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-label={label}
              className="btn-press w-9 h-9 rounded-full flex items-center justify-center transition-colors"
              style={{
                background: active ? "#111317" : "transparent",
                color: active ? "#ffffff" : "#6b7280",
              }}
            >
              <Icon size={16} strokeWidth={active ? 2.1 : 1.75} />
            </Link>
          );
        })}
      </aside>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 flex items-center justify-around px-1 py-2"
        style={{
          background: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(14px)",
          borderTop: "1px solid var(--border-subtle)",
        }}
      >
        {RAIL_ITEMS.slice(0, 6).map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-medium"
              style={{
                background: active ? "#111317" : "transparent",
                color: active ? "#ffffff" : "#6b7280",
              }}
            >
              <Icon size={15} strokeWidth={active ? 2.1 : 1.75} />
              <span>{label === "Content Planner" ? "Planner" : label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
