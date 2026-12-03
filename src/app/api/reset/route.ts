import { NextResponse } from "next/server";
import { resetWorkspace } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let mode: "seed" | "empty" = "seed";
  try {
    const body = await req.json();
    if (body?.mode === "empty" || body?.mode === "seed") {
      mode = body.mode;
    }
  } catch {
    // default to seed
  }
  resetWorkspace(mode);
  return NextResponse.json({ ok: true, mode });
}
