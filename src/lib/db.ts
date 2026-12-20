import { neon } from "@neondatabase/serverless";
import seed from "@/data/seed-catalog.json";
import type {
  Catalog,
  CatalogChange,
  Category,
  Correction,
  Listing,
  PriceObservation,
} from "./types";

const seedCatalog = seed as unknown as Catalog;

let cached: { at: number; catalog: Catalog } | null = null;
const CACHE_MS = 15_000;

function asListing(row: Record<string, unknown>): Listing {
  return {
    id: String(row.id),
    name: String(row.name),
    tagline: (row.tagline as string) || undefined,
    summary: (row.summary as string) || undefined,
    description: (row.description as string) || undefined,
    price: row.price == null ? null : Number(row.price),
    price_display: (row.price_display as string) || undefined,
    currency: String(row.currency),
    home_store: String(row.home_store),
    home_url: String(row.home_url),
    image: (row.image as string) || undefined,
    category: (row.category as string) || undefined,
    shelf: String(row.shelf),
    country: (row.country as string) || null,
    availability: (row.availability as Listing["availability"]) || undefined,
    facts: (row.facts as Listing["facts"]) || [],
    watchman_stamp: row.watchman_stamp as Listing["watchman_stamp"],
  };
}

async function loadFromDatabase(databaseUrl: string): Promise<Catalog | null> {
  const sql = neon(databaseUrl);
  const listingRows = (await sql`SELECT * FROM listings ORDER BY id`) as Record<string, unknown>[];
  if (!listingRows.length) return null;

  const categoryRows = (await sql`SELECT slug, name, title, lede FROM categories ORDER BY slug`) as Category[];
  const historyRows = (await sql`
    SELECT listing_id, price, currency, stamp_status, checked_against,
           stamp_verified_at, round_result, observed_at
    FROM price_history
    ORDER BY observed_at DESC
  `) as Record<string, unknown>[];
  const changeRows = (await sql`
    SELECT at, type, listing_ids, summary FROM catalog_changes ORDER BY at DESC
  `) as Record<string, unknown>[];
  const correctionRows = (await sql`
    SELECT date, kind, listing_ids, what, why FROM corrections ORDER BY date DESC
  `) as Record<string, unknown>[];

  return {
    rates: seedCatalog.rates,
    categories: categoryRows.length ? categoryRows : seedCatalog.categories,
    listings: listingRows.map(asListing),
    price_history: historyRows.map((row) => ({
      listing_id: String(row.listing_id),
      price: row.price == null ? null : Number(row.price),
      currency: (row.currency as string) || null,
      stamp_status: (row.stamp_status as string) || null,
      checked_against: (row.checked_against as string) || null,
      stamp_verified_at: row.stamp_verified_at ? String(row.stamp_verified_at) : null,
      round_result: (row.round_result as string) || null,
      observed_at: String(row.observed_at),
    })) as PriceObservation[],
    changes: changeRows.map((row) => ({
      at: String(row.at),
      type: String(row.type),
      listing_ids: (row.listing_ids as string[]) || [],
      summary: String(row.summary),
    })) as CatalogChange[],
    corrections: correctionRows.map((row) => ({
      date: String(row.date).slice(0, 10),
      kind: String(row.kind),
      listing_ids: (row.listing_ids as string[]) || [],
      what: String(row.what),
      why: String(row.why),
    })) as Correction[],
  };
}

export async function getCatalog(): Promise<Catalog> {
  const now = Date.now();
  if (cached && now - cached.at < CACHE_MS) return cached.catalog;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    try {
      const fromDb = await loadFromDatabase(databaseUrl);
      if (fromDb) {
        cached = { at: now, catalog: fromDb };
        return fromDb;
      }
    } catch {
      // Fall through to the seed catalog so builds and local runs stay available.
    }
  }

  cached = { at: now, catalog: seedCatalog };
  return seedCatalog;
}

export function getSeedCatalog(): Catalog {
  return seedCatalog;
}

export function catalogSource(): "database" | "seed" {
  return process.env.DATABASE_URL?.trim() ? "database" : "seed";
}
