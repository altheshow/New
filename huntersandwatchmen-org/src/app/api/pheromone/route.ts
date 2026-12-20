import { NextResponse } from "next/server";
import { after } from "next/server";
import { recordEvent } from "@/lib/db";
import { pheromoneRecord } from "@/lib/pheromone";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * THE PHEROMONE DOOR — the wall-side twin (Al's ruling,
 * Dec 12, 2026): the house's discovery record for agents —
 * what the house is, how fresh its shelves stand (counted
 * live from the same sources the count book prints), where
 * its doors are, and the standard it keeps. The record and
 * its law stand in lib/pheromone.ts. A read is counted in the
 * wall's count book as an agent read at the PHEROMONE door.
 */
export async function GET(req: Request) {
  const base = new URL(req.url).origin;
  after(() => recordEvent("agent", "PHEROMONE"));
  return NextResponse.json(await pheromoneRecord(base), {
    headers: { "Cache-Control": "public, max-age=60" },
  });
}
