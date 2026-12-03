import { NextResponse } from "next/server";
import { listIdeas, createIdea } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listIdeas());
}

export async function POST(req: Request) {
  const body = await req.json();
  const hasText = Boolean(body.title?.trim() || body.rawNote?.trim() || body.description?.trim());
  if (!hasText) {
    return NextResponse.json({ error: "Enter a note or title to save an idea" }, { status: 400 });
  }
  const idea = createIdea(body);
  return NextResponse.json(idea, { status: 201 });
}
