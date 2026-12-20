import { NextResponse } from "next/server";
import { wallStats } from "@/lib/db";
import { listingById, LISTINGS } from "@/lib/wall";
import { trendScores } from "@/lib/score";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The count book, printed for machines: wall views, total store-bound
 * clicks, the per-listing click counts with names, and the trend
 * scores with their day movement — exactly as counted and computed.
 * Counts only; there is nothing else in the book to print.
 */
export async function GET() {
  const stats = await wallStats();
  const scores = await trendScores();
  return NextResponse.json({
    ...stats,
    per_listing: stats.per_listing.map((r) => ({
      ...r,
      name: listingById(r.listing_id)?.name ?? r.listing_id,
      home_store: listingById(r.listing_id)?.home_store ?? null,
    })),
    trend_scores: LISTINGS.map((l) => {
      const t = scores.get(l.id);
      return {
        listing_id: l.id,
        name: l.name,
        score: t?.score ?? null,
        day: t?.day ?? null,
        day_open: t?.day_open ?? null,
        day_change: t?.day_change ?? null,
        direction: t?.direction ?? null,
        signal_points: t?.signal_points ?? null,
        click_points: t?.click_points ?? null,
        counted_clicks: t?.clicks ?? null,
        counts_unavailable: t?.counts_unavailable ?? true,
      };
    }).sort((a, b) => (b.score ?? 0) - (a.score ?? 0)),
  });
}
