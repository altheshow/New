import { NextResponse } from "next/server";
import { recordEvent } from "@/lib/db";
import { listingById } from "@/lib/wall";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The view beacon's receiving door. Accepts exactly one shape — a wall
 * view — and records exactly one count. Anything else is refused.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad body" }, { status: 400 });
  }
  const { kind, id } = (body ?? {}) as { kind?: string; id?: string };
  if (kind === "view" && id === "WALL") {
    await recordEvent("view", "WALL");
    return new NextResponse(null, { status: 204 });
  }
  if (kind === "view" && typeof id === "string" && listingById(id)) {
    await recordEvent("view", id);
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json({ error: "not countable" }, { status: 400 });
}
