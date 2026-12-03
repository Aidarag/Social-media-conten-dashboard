"use client";

interface CountryStat {
  country: string;
  pct: number | null; // null when unavailable from platform API / studio logs
  dotColor: string;
  spark: string;
  posClass: string;
}

interface Props {
  countryStats?: Record<string, number | null>;
}

// Compact 36x14 dot-matrix world map mask (1 = land dot, 0 = ocean)
const WORLD_DOT_ROWS = [
  "000111110000000000111110000000000000",
  "001111111100000001111111111110000000",
  "011111111110000011111111111111100000",
  "001111111100000011111111111111110000",
  "000111111000000001111111111111100000",
  "000011110000000001111110111111000000",
  "000001100000000011111110011110000000",
  "000000111000000011111110001100000000",
  "000000111100000001111100000010000000",
  "000000011110000000111100000000111000",
  "000000011100000000111000000001111100",
  "000000001100000000010000000000111000",
  "000000001000000000000000000000000000",
];

export function AudienceMapCard({ countryStats }: Props) {
  const regions: CountryStat[] = [
    {
      country: "Canada",
      pct: countryStats?.Canada ?? null,
      dotColor: "#ef4444",
      spark: "M2 12 L10 9 L18 11 L26 6",
      posClass: "top-4 left-3 sm:left-6",
    },
    {
      country: "France",
      pct: countryStats?.France ?? null,
      dotColor: "#22c55e",
      spark: "M2 12 L10 10 L18 7 L26 4",
      posClass: "top-1 right-6 sm:right-10",
    },
    {
      country: "Benin",
      pct: countryStats?.Benin ?? null,
      dotColor: "#16a34a",
      spark: "M2 11 L10 8 L18 6 L26 3",
      posClass: "bottom-9 right-3 sm:right-6",
    },
    {
      country: "United States",
      pct: countryStats?.["United States"] ?? null,
      dotColor: "#3b82f6",
      spark: "M2 12 L10 11 L18 8 L26 6",
      posClass: "bottom-1 left-12 sm:left-20",
    },
  ];

  return (
    <div className="relative mt-2 pt-1 pb-1 min-h-[158px]">
      <div className="mb-1.5">
        <span className="text-xs font-bold tracking-tight" style={{ color: "#111317" }}>
          Where My Audience Is
        </span>
      </div>

      {/* Dotted Black World Map */}
      <div className="relative h-[138px] w-full overflow-hidden rounded-2xl">
        <svg
          viewBox="0 0 360 134"
          className="w-full h-full"
          fill="none"
          aria-hidden="true"
        >
          {WORLD_DOT_ROWS.map((row, rIdx) =>
            row.split("").map((cell, cIdx) =>
              cell === "1" ? (
                <circle
                  key={`${rIdx}-${cIdx}`}
                  cx={cIdx * 10 + 5}
                  cy={rIdx * 10 + 7}
                  r={1.7}
                  fill="#111317"
                  fillOpacity={0.78}
                />
              ) : null
            )
          )}
        </svg>

        {/* Floating Country Pills (display actual percentages when available, "—" when unavailable) */}
        {regions.map((r) => (
          <div
            key={r.country}
            className={`absolute ${r.posClass} flex items-center gap-2 rounded-2xl px-2.5 py-1.5 shadow-sm`}
            style={{
              background: "rgba(255, 255, 255, 0.93)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.98)",
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                background: r.dotColor,
                boxShadow: `0 0 0 3px ${r.dotColor}25`,
              }}
            />
            <div className="leading-tight">
              <p className="text-[11px] font-semibold" style={{ color: "#111317" }}>
                {r.country}
              </p>
              <p className="font-mono-num text-[10px] font-semibold" style={{ color: "#4b525e" }}>
                {r.pct !== null ? `${r.pct}%` : "—"}
              </p>
            </div>
            <svg width="26" height="14" viewBox="0 0 28 14" fill="none" className="hidden sm:block">
              <path d={r.spark} stroke={r.dotColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}
