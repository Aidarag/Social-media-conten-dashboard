"use client";

import { useState } from "react";

interface DataPoint {
  date: string;
  views: number | null;
  reach: number | null;
}

interface Props {
  data: DataPoint[];
  height?: number;
}

function fmtShort(n: number | null): string {
  if (n === null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function PerformanceLineChart({ data, height = 170 }: Props) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const validPoints = data.filter((d) => d.views !== null || d.reach !== null);
  if (validPoints.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-xl text-xs"
        style={{ height, background: "var(--bg-canvas)", color: "var(--text-muted)" }}
      >
        Log at least two snapshots in Settings to display a trend line.
      </div>
    );
  }

  const width = 520;
  const padX = 16;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const allVals = validPoints.flatMap((d) => [d.views ?? 0, d.reach ?? 0]);
  const maxVal = Math.max(...allVals, 1);

  const hasViews = validPoints.some((d) => d.views !== null);
  const hasReach = validPoints.some((d) => d.reach !== null);

  function getCoords(selector: (d: DataPoint) => number | null) {
    return validPoints
      .map((d, i) => {
        const v = selector(d);
        if (v === null) return null;
        const x = padX + (i / (validPoints.length - 1)) * plotW;
        const y = padTop + (1 - v / maxVal) * plotH;
        return { x, y, i, v, date: d.date };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }

  const viewsPts = getCoords((d) => d.views);
  const reachPts = getCoords((d) => d.reach);

  const buildPath = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  const buildArea = (pts: Array<{ x: number; y: number }>) => {
    if (pts.length < 2) return "";
    const base = padTop + plotH;
    return `${buildPath(pts)} L ${pts[pts.length - 1].x.toFixed(1)} ${base} L ${pts[0].x.toFixed(1)} ${base} Z`;
  };

  const activePoint = hoverIdx !== null ? validPoints[hoverIdx] : null;
  const activeX = hoverIdx !== null ? padX + (hoverIdx / (validPoints.length - 1)) * plotW : 0;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="imflowForestFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#31432e" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#31432e" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle horizontal guide lines */}
        {[0, 0.5, 1].map((t) => {
          const y = padTop + t * plotH;
          return (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#ece7dd"
              strokeWidth={1}
              strokeDasharray={t === 1 ? undefined : "3 3"}
            />
          );
        })}

        {/* Area + Line: Views (Forest Green) */}
        {hasViews && viewsPts.length >= 2 && (
          <>
            <path d={buildArea(viewsPts)} fill="url(#imflowForestFill)" />
            <path
              d={buildPath(viewsPts)}
              fill="none"
              stroke="#2f452c"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Line: Reach (Blush Pink) */}
        {hasReach && reachPts.length >= 2 && (
          <path
            d={buildPath(reachPts)}
            fill="none"
            stroke="#d1648a"
            strokeWidth={2}
            strokeDasharray="4 3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Hover guide + interactive hit columns */}
        {hoverIdx !== null && (
          <line
            x1={activeX}
            x2={activeX}
            y1={padTop}
            y2={padTop + plotH}
            stroke="#c7bfb1"
            strokeWidth={1}
          />
        )}

        {viewsPts.map((p) => (
          <circle
            key={`v-${p.i}`}
            cx={p.x}
            cy={p.y}
            r={hoverIdx === p.i ? 4.5 : 2.5}
            fill="#2f452c"
            stroke="#ffffff"
            strokeWidth={hoverIdx === p.i ? 2 : 1}
          />
        ))}

        {reachPts.map((p) => (
          <circle
            key={`r-${p.i}`}
            cx={p.x}
            cy={p.y}
            r={hoverIdx === p.i ? 4.5 : 2.5}
            fill="#d1648a"
            stroke="#ffffff"
            strokeWidth={hoverIdx === p.i ? 2 : 1}
          />
        ))}

        {/* X-axis date ticks (start, mid, end) */}
        {[0, Math.floor((validPoints.length - 1) / 2), validPoints.length - 1]
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .map((idx) => {
            const x = padX + (idx / (validPoints.length - 1)) * plotW;
            const label = new Date(validPoints[idx].date + "T00:00:00").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });
            return (
              <text
                key={idx}
                x={x}
                y={height - 6}
                textAnchor={idx === 0 ? "start" : idx === validPoints.length - 1 ? "end" : "middle"}
                fontSize={10}
                fill="#8a8f85"
              >
                {label}
              </text>
            );
          })}

        {/* Invisible hit targets */}
        {validPoints.map((d, i) => {
          const x = padX + (i / (validPoints.length - 1)) * plotW;
          const colW = plotW / Math.max(validPoints.length - 1, 1);
          return (
            <rect
              key={`hit-${d.date}`}
              x={Math.max(0, x - colW / 2)}
              y={0}
              width={colW}
              height={height}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {activePoint && (
        <div
          className="pointer-events-none absolute top-1 right-2 rounded-xl px-3 py-2 text-xs shadow-md"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <p className="font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
            {new Date(activePoint.date + "T00:00:00").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </p>
          {activePoint.views !== null && (
            <div className="flex items-center gap-2 font-mono-num" style={{ color: "var(--text-secondary)" }}>
              <span className="w-2 h-2 rounded-full" style={{ background: "#2f452c" }} />
              <span>{fmtShort(activePoint.views)} views</span>
            </div>
          )}
          {activePoint.reach !== null && (
            <div className="flex items-center gap-2 font-mono-num" style={{ color: "var(--text-secondary)" }}>
              <span className="w-2 h-2 rounded-full" style={{ background: "#d1648a" }} />
              <span>{fmtShort(activePoint.reach)} reach</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
