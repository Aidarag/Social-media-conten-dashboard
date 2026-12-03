import { NextResponse } from "next/server";
import { listSnapshots, createSnapshot } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listSnapshots());
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.accountId || !body.snapshotDate) {
    return NextResponse.json({ error: "accountId and snapshotDate required" }, { status: 400 });
  }
  return NextResponse.json(createSnapshot(body), { status: 201 });
}
