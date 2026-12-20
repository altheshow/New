import type { Listing, StampStatus, WatchmanStamp } from "./types";

export const FRESHNESS_HOURS = 168;

export function stampAgeHours(verifiedAt: string | null | undefined, now = Date.now()): number | null {
  if (!verifiedAt) return null;
  const then = Date.parse(verifiedAt);
  if (Number.isNaN(then)) return null;
  return Math.max(0, Math.round(((now - then) / 3_600_000) * 10) / 10);
}

export function effectiveStanding(stamp: WatchmanStamp | undefined, now = Date.now()): StampStatus {
  if (!stamp) return "unverified";
  const recorded = (stamp.recorded_status || stamp.status || "unverified") as StampStatus;
  if (recorded === "unverified") return "unverified";
  const age = stampAgeHours(stamp.verified_at, now);
  if (age == null) return recorded === "lapsed" ? "lapsed" : recorded;
  if (age > FRESHNESS_HOURS) return "lapsed";
  if (recorded === "lapsed") return "lapsed";
  return recorded === "eye" ? "eye" : "verified";
}

export function listingStanding(listing: Listing, now = Date.now()): StampStatus {
  return effectiveStanding(listing.watchman_stamp, now);
}

export function priceValidUntil(listing: Listing, now = Date.now()): string | null {
  const standing = listingStanding(listing, now);
  if (standing === "lapsed" || standing === "unverified") return null;
  const verifiedAt = listing.watchman_stamp?.verified_at;
  if (!verifiedAt) return null;
  const then = Date.parse(verifiedAt);
  if (Number.isNaN(then)) return null;
  return new Date(then + FRESHNESS_HOURS * 3_600_000).toISOString();
}

export function freshnessLabel(listing: Listing, now = Date.now()): string {
  const standing = listingStanding(listing, now);
  const age = stampAgeHours(listing.watchman_stamp?.verified_at, now);
  if (standing === "verified") {
    return age == null ? "Verified" : `Verified · ${Math.floor(age)}h`;
  }
  if (standing === "eye") {
    return age == null ? "Verified by eye" : `Verified by eye · ${Math.floor(age)}h`;
  }
  if (standing === "lapsed") return "Lapsed · stamp older than 7 days";
  return "Unverified";
}
