import { NextResponse } from "next/server";
import { listIdeas, listStories, listAccounts } from "@/lib/db";
import { generateICSExport } from "@/lib/ics";

export const dynamic = "force-dynamic";

export async function GET() {
  const ideas = listIdeas();
  const stories = listStories();
  const accounts = listAccounts();
  const refDate = new Date().toISOString().slice(0, 10);

  const icsContent = generateICSExport({ ideas, stories, accounts, referenceDate: refDate });

  return new Response(icsContent, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"imflow-calendar.ics\"",
      "Cache-Control": "no-store",
    },
  });
}
