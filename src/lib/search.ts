import { convertAmount, isFilterCurrency } from "./rates";
import { listingStanding, priceValidUntil, stampAgeHours } from "./stamp";
import type { Catalog, Listing, ListingSummary, StampStatus } from "./types";

export type SearchInput = {
  query?: string;
  min_price?: number;
  max_price?: number;
  currency?: string;
  free_only?: boolean;
  shelf?: string;
  store?: string;
  listing_currency?: string;
  standing?: string;
  availability?: string;
  brand?: string;
  limit?: number;
  offset?: number;
};

export type SearchResult = {
  query: string;
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
  currency: string;
  listings: ListingSummary[];
};

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function clampLimit(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.min(MAX_LIMIT, Math.floor(n));
}

function clampOffset(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

function tokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .map((part) => part.trim())
    .filter(Boolean);
}

function brandOf(listing: Listing): string {
  const fact = listing.facts?.find((item) => /brand|maker/i.test(item.label));
  return fact?.value || "";
}

function haystack(listing: Listing): { title: string; mid: string; rest: string } {
  return {
    title: listing.name.toLowerCase(),
    mid: [listing.home_store, listing.category, listing.shelf, brandOf(listing), listing.tagline]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
    rest: [listing.summary, listing.description, ...(listing.facts || []).map((f) => `${f.label} ${f.value}`)]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  };
}

export function relevanceScore(listing: Listing, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const parts = tokens(q);
  const fields = haystack(listing);
  let score = 0;

  if (fields.title === q) score += 200;
  else if (fields.title.startsWith(q)) score += 140;
  else if (fields.title.includes(q)) score += 110;

  for (const token of parts) {
    if (fields.title.includes(token)) score += 40;
    else if (fields.mid.includes(token)) score += 18;
    else if (fields.rest.includes(token)) score += 6;
    else return 0;
  }
  return score;
}

function matchesFacets(listing: Listing, input: SearchInput, catalog: Catalog, now: number): boolean {
  if (input.shelf && listing.shelf !== input.shelf) return false;
  if (input.store && !listing.home_store.toLowerCase().includes(input.store.toLowerCase())) return false;
  if (input.listing_currency && listing.currency.toUpperCase() !== input.listing_currency.toUpperCase()) {
    return false;
  }
  if (input.free_only && listing.price !== 0) return false;
  if (input.availability) {
    const status = listing.availability?.status || "";
    if (status.toLowerCase() !== input.availability.toLowerCase()) return false;
  }
  if (input.brand) {
    const brand = brandOf(listing).toLowerCase();
    if (!brand || !brand.includes(input.brand.toLowerCase())) return false;
  }
  if (input.standing) {
    const standing = listingStanding(listing, now);
    if (standing !== input.standing) return false;
  }

  const filterCurrency = isFilterCurrency(input.currency) ? input.currency.toUpperCase() : "USD";
  if (input.min_price != null || input.max_price != null) {
    if (listing.price == null) return false;
    const converted = convertAmount(listing.price, listing.currency, filterCurrency, catalog.rates);
    if (converted == null) return false;
    if (input.min_price != null && converted < input.min_price) return false;
    if (input.max_price != null && converted > input.max_price) return false;
  }
  return true;
}

export function toSummary(listing: Listing, now = Date.now()): ListingSummary {
  return {
    id: listing.id,
    name: listing.name,
    tagline: listing.tagline,
    price: listing.price,
    price_display: listing.price_display,
    currency: listing.currency,
    home_store: listing.home_store,
    home_url: listing.home_url,
    shelf: listing.shelf,
    category: listing.category,
    standing: listingStanding(listing, now),
    verified_at: listing.watchman_stamp?.verified_at ?? null,
    stamp_age_hours: stampAgeHours(listing.watchman_stamp?.verified_at, now),
  };
}

export function searchCatalog(catalog: Catalog, input: SearchInput = {}, now = Date.now()): SearchResult {
  const query = (input.query || "").trim();
  const limit = clampLimit(input.limit);
  const offset = clampOffset(input.offset);
  const currency = isFilterCurrency(input.currency) ? input.currency.toUpperCase() : "USD";

  const ranked = catalog.listings
    .filter((listing) => matchesFacets(listing, input, catalog, now))
    .map((listing) => ({ listing, score: relevanceScore(listing, query) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.listing.name.localeCompare(b.listing.name));

  const total = ranked.length;
  const page = ranked.slice(offset, offset + limit).map((row) => toSummary(row.listing, now));

  return {
    query,
    total,
    limit,
    offset,
    hasMore: offset + page.length < total,
    currency,
    listings: page,
  };
}

export function listingNotFound(id: string) {
  return { error: "Listing not found" as const, id };
}

export function getListingById(catalog: Catalog, id: string): Listing | null {
  return catalog.listings.find((listing) => listing.id === id) || null;
}

export function publicListing(listing: Listing, catalog: Catalog, now = Date.now()) {
  const standing = listingStanding(listing, now);
  const age = stampAgeHours(listing.watchman_stamp?.verified_at, now);
  return {
    id: listing.id,
    name: listing.name,
    tagline: listing.tagline,
    summary: listing.summary,
    description: listing.description,
    price: listing.price,
    price_display: listing.price_display,
    currency: listing.currency,
    price_converted: {
      prices: convertedOrNull(listing, catalog),
      approximate: true,
      rates_as_of: catalog.rates.as_of,
    },
    home_store: listing.home_store,
    home_url: listing.home_url,
    image: listing.image,
    category: listing.category,
    shelf: listing.shelf,
    country: listing.country ?? null,
    availability: listing.availability,
    brand: listing.brand ?? null,
    gtin: listing.gtin ?? null,
    facts: listing.facts || [],
    watchman_stamp: {
      status: standing,
      recorded_status: listing.watchman_stamp.recorded_status || listing.watchman_stamp.status,
      verified_at: listing.watchman_stamp.verified_at,
      checked_against: listing.watchman_stamp.checked_against,
      stamp_age_hours: age,
      freshness_window_hours: 168,
    },
    ...(priceValidUntil(listing, now) ? { priceValidUntil: priceValidUntil(listing, now) } : {}),
  };
}

function convertedOrNull(listing: Listing, catalog: Catalog) {
  if (listing.price == null) return { USD: null, CAD: null, EUR: null, GBP: null };
  return {
    USD: convertAmount(listing.price, listing.currency, "USD", catalog.rates),
    CAD: convertAmount(listing.price, listing.currency, "CAD", catalog.rates),
    EUR: convertAmount(listing.price, listing.currency, "EUR", catalog.rates),
    GBP: convertAmount(listing.price, listing.currency, "GBP", catalog.rates),
  };
}

export function shelfStats(catalog: Catalog, now = Date.now()) {
  const counts = { total: catalog.listings.length, verified: 0, eye: 0, lapsed: 0, unverified: 0 };
  let freshest: string | null = null;
  for (const listing of catalog.listings) {
    const standing = listingStanding(listing, now) as StampStatus;
    counts[standing] += 1;
    const at = listing.watchman_stamp?.verified_at;
    if (at && (!freshest || at > freshest)) freshest = at;
  }
  return { ...counts, freshest_stamp_at: freshest };
}
