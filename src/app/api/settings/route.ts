import { NextResponse } from "next/server";
import { listAccounts, updateAccount, getSettings, updateSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ accounts: listAccounts(), settings: getSettings() });
}

export async function PATCH(req: Request) {
  const { searchParams } = new URL(req.url);
  const target = searchParams.get("target") ?? "settings";
  const body = await req.json();

  if (target === "account") {
    const { id, ...patch } = body;
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    const updated = updateAccount(id, patch);
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(updated);
  }

  const updated = updateSettings(body);
  return NextResponse.json(updated);
}
