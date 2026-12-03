import { NextResponse } from "next/server";
import {
  listStrategyExperiments,
  createStrategyExperiment,
  updateStrategyExperiment,
  deleteStrategyExperiment,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listStrategyExperiments());
}

export async function POST(req: Request) {
  const body = await req.json();
  if (!body.title?.trim() || !body.accountId) {
    return NextResponse.json({ error: "title and accountId required" }, { status: 400 });
  }
  return NextResponse.json(createStrategyExperiment(body), { status: 201 });
}

export async function PATCH(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const body = await req.json();
  const updated = updateStrategyExperiment(id, body);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const ok = deleteStrategyExperiment(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
