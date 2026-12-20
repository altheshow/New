import { persistListingRefresh } from "./db";
import { fetchPublicHtml } from "./fetch-public";
import { listingStanding } from "./stamp";
import type { Listing } from "./types";
import { extractProductFromHtml } from "./verify-url";

export const REFRESH_BATCH_SIZE = 6;

export function authorizeCron(request: Request, secret = process.env.CRON_SECRET): boolean {
  if (!secret) return false;
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

export function selectRefreshBatch(listings: Listing[], now = Date.now(), limit = REFRESH_BATCH_SIZE): Listing[] {
  return [...listings]
    .sort((a, b) => {
      const aLapsed = listingStanding(a, now) === "lapsed" ? 0 : 1;
      const bLapsed = listingStanding(b, now) === "lapsed" ? 0 : 1;
      if (aLapsed !== bLapsed) return aLapsed - bLapsed;
      const aTime = Date.parse(a.watchman_stamp?.verified_at || "") || 0;
      const bTime = Date.parse(b.watchman_stamp?.verified_at || "") || 0;
      return aTime - bTime;
    })
    .slice(0, limit);
}

export type RefreshResult = {
  id: string;
  ok: boolean;
  error?: string;
  price?: number | null;
  currency?: string | null;
};

export async function refreshListing(listing: Listing, now = new Date()): Promise<{ listing: Listing; result: RefreshResult }> {
  try {
    const page = await fetchPublicHtml(listing.home_url);
    const extracted = extractProductFromHtml(page.html, page.url);
    if (extracted.price == null && !extracted.title) {
      return { listing, result: { id: listing.id, ok: false, error: extracted.error || "No price or title found" } };
    }
    const stamped: Listing = {
      ...listing,
      price: extracted.price ?? listing.price,
      currency: extracted.currency || listing.currency,
      availability: extracted.availability
        ? { status: extracted.availability, read_at: now.toISOString() }
        : listing.availability,
      brand: extracted.brand || listing.brand || null,
      gtin: extracted.gtin || listing.gtin || null,
      watchman_stamp: {
        status: "verified",
        recorded_status: "verified",
        verified_at: now.toISOString(),
        checked_against: listing.home_store,
      },
    };
    await persistListingRefresh(stamped);
    return {
      listing: stamped,
      result: { id: listing.id, ok: true, price: stamped.price, currency: stamped.currency },
    };
  } catch (error) {
    return {
      listing,
      result: { id: listing.id, ok: false, error: error instanceof Error ? error.message : "Refresh failed" },
    };
  }
}

export async function runWatchmanRefresh(listings: Listing[], now = new Date()) {
  const batch = selectRefreshBatch(listings, now.getTime());
  const results: RefreshResult[] = [];
  for (const listing of batch) {
    const refreshed = await refreshListing(listing, now);
    results.push(refreshed.result);
  }
  return {
    batch_size: batch.length,
    refreshed: results.filter((item) => item.ok).length,
    failed: results.filter((item) => !item.ok).length,
    results,
  };
}
