"use client";

export function AudienceMapCard() {
  // Honest geographic indicators: no fabricated percentages; ready for connected API / studio country data
  const regions = [
    {
      country: "Canada",
      status: "Studio data",
      dotColor: "#ef4444",
      spark: "M2 12 L10 9 L18 11 L26 6",
      posClass: "top-6 left-4 sm:left-8",
    },
    {
      country: "France",
      status: "Studio data",
      dotColor: "#22c55e",
      spark: "M2 12 L10 10 L18 7 L26 4",
      posClass: "top-2 right-6 sm:right-12",
    },
    {
      country: "Benin",
      status: "Studio data",
      dotColor: "#16a34a",
      spark: "M2 11 L10 8 L18 6 L26 3",
      posClass: "bottom-9 right-4 sm:right-8",
    },
    {
      country: "United States",
      status: "Studio data",
      dotColor: "#3b82f6",
      spark: "M2 12 L10 11 L18 8 L26 6",
      posClass: "bottom-1 right-16 sm:right-24",
    },
  ];

  return (
    <div className="relative mt-2 pt-1 pb-2 min-h-[158px]">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold" style={{ color: "#111317" }}>
          Where My Audience Is
        </span>
        <span className="text-[10.5px]" style={{ color: "#7c8492" }}>
          Connect API or log country stats
        </span>
      </div>

      {/* Stylized Soft-Gray Geographic Silhouette Map */}
      <div className="relative h-[136px] w-full overflow-hidden rounded-2xl">
        <svg
          viewBox="0 0 560 190"
          className="w-full h-full opacity-65"
          fill="none"
          aria-hidden="true"
        >
          {/* Americas silhouette */}
          <path
            d="M42 42 C68 24, 130 22, 165 44 C180 54, 174 78, 152 92 C142 100, 156 124, 142 154 C128 176, 108 172, 98 148 C90 128, 72 114, 58 94 C40 72, 30 52, 42 42 Z"
            fill="#dfe3ea"
          />
          {/* Europe & Africa silhouette */}
          <path
            d="M255 34 C290 22, 344 26, 362 48 C372 62, 358 80, 346 92 C362 110, 354 148, 330 168 C312 180, 290 166, 282 140 C276 118, 256 106, 250 86 C244 64, 238 44, 255 34 Z"
            fill="#dfe3ea"
          />
          {/* Asia silhouette */}
          <path
            d="M378 38 C422 24, 492 32, 520 62 C536 80, 518 112, 488 122 C462 130, 426 118, 402 104 C380 90, 362 56, 378 38 Z"
            fill="#dfe3ea"
          />
        </svg>

        {/* Floating Region Pills (matching Tessera West/North/East/South pills) */}
        {regions.map((r) => (
          <div
            key={r.country}
            className={`absolute ${r.posClass} flex items-center gap-2 rounded-2xl px-2.5 py-1.5 shadow-sm`}
            style={{
              background: "rgba(255, 255, 255, 0.92)",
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
              <p className="text-[9.5px]" style={{ color: "#7c8492" }}>
                {r.status}
              </p>
            </div>
            <svg width="28" height="14" viewBox="0 0 28 14" fill="none" className="hidden sm:block">
              <path d={r.spark} stroke={r.dotColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}
