import { NextResponse } from "next/server";
import { listPublications, upsertPublication, deletePublication } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ideaId = searchParams.get("ideaId") ?? undefined;
  return NextResponse.json(listPublications(ideaId));
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.ideaId || !body.accountId) {
    return NextResponse.json({ error: "ideaId and accountId required" }, { status: 400 });
  }
  const pub = upsertPublication(body);
  return NextResponse.json(pub, { status: 201 });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const ok = deletePublication(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
