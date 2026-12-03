import { NextResponse } from "next/server";
import { listPostMetrics, createPostMetric } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const accountId = searchParams.get("accountId");
  const all = listPostMetrics();
  return NextResponse.json(accountId ? all.filter((p) => p.accountId === accountId) : all);
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.accountId || !body.title?.trim() || !body.publishedDate) {
    return NextResponse.json({ error: "accountId, title, publishedDate required" }, { status: 400 });
  }
  return NextResponse.json(createPostMetric(body), { status: 201 });
}
