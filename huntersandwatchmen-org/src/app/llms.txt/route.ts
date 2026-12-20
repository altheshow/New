import { after } from "next/server";
import { llmsText } from "@/lib/feed";
import { recordEvent } from "@/lib/db";
import { cachedTrendScores, doorResponse, vancouverDay } from "@/lib/door-cache";
import { liveFullCatalogCount } from "@/lib/wall";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The plain-text index of the wall — one read, facts stated once and
 * dated. Served from the ready shelf (lib/door-cache.ts); the read
 * is counted after the answer is on its way. */
export async function GET(req: Request) {
  after(() => recordEvent("agent", "LLMS"));
  const base = new URL(req.url).origin;
  return doorResponse(
    req,
    `llms:${base}:${vancouverDay()}`,
    async () =>
      llmsText(base, await cachedTrendScores(), await liveFullCatalogCount()),
    "text/plain; charset=utf-8",
  );
}
