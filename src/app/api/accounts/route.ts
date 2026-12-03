import { NextResponse } from "next/server";
import { createAccount, listAccounts } from "@/lib/db";
import type { Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listAccounts());
}

export async function POST(req: Request) {
  const body = await req.json();
  const platform = body.platform as Platform;
  if (!body.name?.trim() || !body.handle?.trim() || !["instagram", "tiktok", "linkedin"].includes(platform)) {
    return NextResponse.json({ error: "name, handle, and valid platform are required" }, { status: 400 });
  }
  const account = createAccount({
    name: body.name,
    platform,
    handle: body.handle,
    purpose: body.purpose,
  });
  return NextResponse.json(account, { status: 201 });
}
