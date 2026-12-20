import { after } from "next/server";
import { llmsFullText } from "@/lib/feed";
import { recordEvent } from "@/lib/db";
import { cachedTrendScores, doorResponse, vancouverDay } from "@/lib/door-cache";
import { liveFullCatalogCount } from "@/lib/wall";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The full text of the wall — every listing's facts, plus the plain
 * answers. Served from the ready shelf (lib/door-cache.ts); the read
 * is counted after the answer is on its way. */
export async function GET(req: Request) {
  after(() => recordEvent("agent", "LLMSFULL"));
  const base = new URL(req.url).origin;
  return doorResponse(
    req,
    `llms-full:${base}:${vancouverDay()}`,
    async () =>
      llmsFullText(base, await cachedTrendScores(), await liveFullCatalogCount()),
    "text/plain; charset=utf-8",
  );
}
