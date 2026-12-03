"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import type { PeriodDays } from "@/lib/types";

interface Props {
  period?: PeriodDays;
  accountId?: string;
  label?: string;
}

function fmt(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString();
}

function fmtPct(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `${n.toFixed(2)}%`;
}

export function PdfExportButton({ period = 30, accountId = "all", label = "Download PDF Report" }: Props) {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch(`/api/export/pdf-data?period=${period}&accountId=${encodeURIComponent(accountId)}`);
      if (!res.ok) throw new Error("Failed to fetch report data");
      const data = await res.json();

      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });

      // Header
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(28, 27, 24);
      doc.text("imflow. Social Media Report", 40, 50);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(120, 115, 106);
      doc.text(
        `Period: Last ${data.period} days (as of ${data.refDate})  |  Generated: ${new Date(data.generatedAt).toLocaleDateString()}`,
        40,
        68
      );

      // Account Summaries Table
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(28, 27, 24);
      doc.text("Account Performance", 40, 100);

      const summaryRows = (data.accounts ?? []).map((acc: any) => {
        const s = (data.summaries ?? []).find((x: any) => x.accountId === acc.id);
        const primaryVol = acc.platform === "instagram" ? s?.totalReach : s?.totalViews;
        return [
          `${acc.name} (${acc.handle})`,
          acc.platform,
          fmt(s?.latestFollowers),
          s?.followerGrowth?.label ?? "—",
          fmt(primaryVol),
          fmtPct(s?.engagementRate),
          s?.postsPublished !== null && s?.postsPublished !== undefined ? String(s.postsPublished) : "—",
        ];
      });

      autoTable(doc, {
        startY: 110,
        head: [["Account", "Platform", "Followers", "Growth", "Views / Reach", "Eng. Rate", "Posts"]],
        body: summaryRows,
        styles: { fontSize: 9, cellPadding: 6 },
        headStyles: { fillColor: [124, 110, 230], textColor: 255 },
        alternateRowStyles: { fillColor: [250, 248, 244] },
      });

      let y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 28 : 260;

      // Top Posts
      if (data.topPosts?.length) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(28, 27, 24);
        doc.text("Top Posts", 40, y);

        const postRows = data.topPosts.map((p: any) => {
          const acc = (data.accounts ?? []).find((a: any) => a.id === p.accountId);
          return [
            p.title,
            acc?.name ?? p.accountId,
            p.publishedDate,
            fmt(p.views ?? p.reach),
            fmt(p.likes),
            fmt(p.saves),
          ];
        });

        autoTable(doc, {
          startY: y + 10,
          head: [["Title", "Account", "Date", "Views / Reach", "Likes", "Saves"]],
          body: postRows,
          styles: { fontSize: 9, cellPadding: 6 },
          headStyles: { fillColor: [53, 128, 97], textColor: 255 },
          alternateRowStyles: { fillColor: [250, 248, 244] },
        });
        y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 28 : y + 120;
      }

      // Goals
      if (data.goals?.length) {
        if (y > 680) {
          doc.addPage();
          y = 50;
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(28, 27, 24);
        doc.text("Goal Progress", 40, y);

        const goalRows = data.goals.map((g: any) => {
          const acc = (data.accounts ?? []).find((a: any) => a.id === g.accountId);
          return [
            g.title,
            acc?.name ?? g.accountId,
            fmt(g.currentValue ?? g.baselineValue),
            fmt(g.targetValue),
            g.deadline,
          ];
        });

        autoTable(doc, {
          startY: y + 10,
          head: [["Goal", "Account", "Current", "Target", "Deadline"]],
          body: goalRows,
          styles: { fontSize: 9, cellPadding: 6 },
          headStyles: { fillColor: [209, 100, 138], textColor: 255 },
          alternateRowStyles: { fillColor: [250, 248, 244] },
        });
        y = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 24 : y + 120;
      }

      // Data limitations footer
      if (y > 740) {
        doc.addPage();
        y = 50;
      }
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8.5);
      doc.setTextColor(120, 115, 106);
      const splitNote = doc.splitTextToSize(`Data Note: ${data.dataLimitationsNote}`, 515);
      doc.text(splitNote, 40, y);

      doc.save(`imflow-report-${data.period}d-${data.refDate}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      className="btn-press inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold text-white disabled:opacity-60"
      style={{ background: "var(--forest-800)" }}
    >
      {exporting ? <Spinner size={13} /> : <FileDown size={13} />}
      {exporting ? "Generating PDF…" : label}
    </button>
  );
}
