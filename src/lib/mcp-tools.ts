import { getCatalog } from "./db";
import { convertAmount, isFilterCurrency } from "./rates";
import { listingStanding, stampAgeHours } from "./stamp";
import {
  getListingById,
  listingNotFound,
  publicListing,
  searchCatalog,
  toSummary,
  type SearchInput,
} from "./search";
import { listCategories, listStores } from "./stores";
import { PUBLIC_NOTE } from "./site";
import { clientIp, rateLimit, VERIFY_CAP } from "./rate-limit";
import { verifyUrl } from "./verify-url";
import type { Catalog } from "./types";

export const MCP_TOOLS = [
  {
    name: "search_catalog",
    description:
      "Search the Hunters & Watchmen catalog by free-text query, with optional facets. Results are relevance-ranked (title, then brand/category/store, then description) and paginated. Default limit 20, max 100. Returns compact listing summaries plus total and hasMore.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free-text search query." },
        min_price: { type: "number", description: "Optional price floor in `currency`." },
        max_price: { type: "number", description: "Optional budget ceiling in `currency`." },
        currency: { type: "string", description: "Currency for min_price/max_price: USD, CAD, EUR, or GBP. Default USD." },
        free_only: { type: "boolean" },
        shelf: { type: "string", description: "Optional aisle slug." },
        store: { type: "string" },
        listing_currency: { type: "string" },
        standing: { type: "string", description: "verified, eye, lapsed, or unverified." },
        availability: { type: "string" },
        brand: { type: "string" },
        limit: { type: "number", description: "Page size. Default 20, max 100." },
        offset: { type: "number", description: "Results to skip. Default 0." },
      },
    },
  },
  {
    name: "get_listing",
    description: "Get one catalog listing by id. Unknown ids return { error: \"Listing not found\", id }.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "get_product",
    description: "UCP catalog.lookup alias for get_listing. Same compact not-found error.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "lookup_catalog",
    description: "Look up several listings by id. Missing ids are reported as not found.",
    inputSchema: {
      type: "object",
      properties: { ids: { type: "array", items: { type: "string" } } },
      required: ["ids"],
    },
  },
  {
    name: "list_shelf",
    description: "List compact summaries of the shelf, paginated. Default limit 20, max 100.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "number" },
        offset: { type: "number" },
        shelf: { type: "string" },
      },
    },
  },
  {
    name: "list_categories",
    description: "List the catalog aisles with counts and listing ids.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_stores",
    description:
      "Store directory: every store, its aisles, listing counts, and newest verification time. totals.countriesNamed is the count of distinct named countries.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "compare_listings",
    description: "Compare listings side by side in one common currency and name the lowest converted price.",
    inputSchema: {
      type: "object",
      properties: {
        ids: { type: "array", items: { type: "string" } },
        currency: { type: "string" },
      },
      required: ["ids"],
    },
  },
  {
    name: "get_price_history",
    description: "Verified price history for one listing, newest first, with a context verdict.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        limit: { type: "number" },
        offset: { type: "number" },
      },
      required: ["id"],
    },
  },
  {
    name: "recent_changes",
    description: "Recorded catalog changes, newest first. Optional ISO `since` filter.",
    inputSchema: {
      type: "object",
      properties: { since: { type: "string" } },
    },
  },
  {
    name: "verify_url",
    description:
      "One-time reading of a public https product page. Extracts title, price, currency, and availability from JSON-LD Product or ProductGroup, then Open Graph and meta tags.",
    inputSchema: {
      type: "object",
      properties: { url: { type: "string" } },
      required: ["url"],
    },
  },
] as const;

function asNumber(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

async function oneListing(id: string) {
  const catalog = await getCatalog();
  const listing = getListingById(catalog, id);
  if (!listing) return listingNotFound(id);
  return { listing: publicListing(listing, catalog), note: PUBLIC_NOTE };
}

function compareListings(catalog: Catalog, ids: string[], currencyRaw?: string) {
  const currency = isFilterCurrency(currencyRaw) ? currencyRaw.toUpperCase() : "USD";
  const rows = ids.map((id) => {
    const listing = getListingById(catalog, id);
    if (!listing) return { id, error: "Listing not found" };
    const converted =
      listing.price == null ? null : convertAmount(listing.price, listing.currency, currency, catalog.rates);
    return {
      ...toSummary(listing),
      converted_price: converted,
      converted_currency: currency,
    };
  });
  const priced = rows.filter(
    (row): row is typeof row & { converted_price: number } =>
      "converted_price" in row && typeof row.converted_price === "number",
  );
  const cheapest = priced.slice().sort((a, b) => a.converted_price - b.converted_price)[0] || null;
  return {
    currency,
    approximate: true,
    rates_as_of: catalog.rates.as_of,
    listings: rows,
    cheapest_id: cheapest && "id" in cheapest ? cheapest.id : null,
  };
}

function priceHistory(catalog: Catalog, id: string, limit = 100, offset = 0) {
  const listing = getListingById(catalog, id);
  if (!listing) return listingNotFound(id);
  const observations = catalog.price_history
    .filter((row) => row.listing_id === id)
    .sort((a, b) => b.observed_at.localeCompare(a.observed_at));
  const prices = observations.map((row) => row.price).filter((price): price is number => price != null);
  const current = listing.price;
  let verdict = "only_price_recorded";
  if (prices.length > 1) {
    const low = Math.min(...prices);
    const high = Math.max(...prices);
    if (current != null && current === low && current === high) verdict = "only_price_recorded";
    else if (current != null && current <= low) verdict = "lowest_verified";
    else if (current != null && current >= high) verdict = "highest_verified";
    else verdict = "within_recorded_range";
  }
  const page = observations.slice(offset, offset + Math.min(500, Math.max(1, limit)));
  return {
    listing_id: id,
    name: listing.name,
    total_observations: observations.length,
    offset,
    context: {
      current_price: listing.price,
      currency: listing.currency,
      lowest_verified: prices.length ? Math.min(...prices) : listing.price,
      highest_verified: prices.length ? Math.max(...prices) : listing.price,
      verdict,
      standing: listingStanding(listing),
      stamp_age_hours: stampAgeHours(listing.watchman_stamp.verified_at),
    },
    observations: page,
  };
}

export async function callTool(
  name: string,
  args: Record<string, unknown> = {},
  request?: Request,
): Promise<unknown> {
  const catalog = await getCatalog();

  switch (name) {
    case "search_catalog": {
      const input: SearchInput = {
        query: asString(args.query),
        min_price: asNumber(args.min_price),
        max_price: asNumber(args.max_price),
        currency: asString(args.currency),
        free_only: Boolean(args.free_only),
        shelf: asString(args.shelf),
        store: asString(args.store),
        listing_currency: asString(args.listing_currency),
        standing: asString(args.standing),
        availability: asString(args.availability),
        brand: asString(args.brand),
        limit: asNumber(args.limit),
        offset: asNumber(args.offset),
      };
      return { note: PUBLIC_NOTE, ...searchCatalog(catalog, input) };
    }
    case "get_listing":
    case "get_product":
      return oneListing(String(args.id || ""));
    case "lookup_catalog": {
      const ids = Array.isArray(args.ids) ? args.ids.map(String) : [];
      return {
        found: ids
          .map((id) => getListingById(catalog, id))
          .filter(Boolean)
          .map((listing) => publicListing(listing!, catalog)),
        not_found: ids.filter((id) => !getListingById(catalog, id)),
      };
    }
    case "list_shelf":
      return searchCatalog(catalog, {
        shelf: asString(args.shelf),
        limit: asNumber(args.limit) ?? 20,
        offset: asNumber(args.offset) ?? 0,
      });
    case "list_categories":
      return { count: catalog.categories.length, categories: listCategories(catalog) };
    case "list_stores":
      return listStores(catalog);
    case "compare_listings": {
      const ids = Array.isArray(args.ids) ? args.ids.map(String) : [];
      return compareListings(catalog, ids, asString(args.currency));
    }
    case "get_price_history":
      return priceHistory(
        catalog,
        String(args.id || ""),
        asNumber(args.limit) ?? 100,
        asNumber(args.offset) ?? 0,
      );
    case "recent_changes": {
      const since = asString(args.since);
      const changes = catalog.changes.filter((change) => !since || change.at >= since);
      return { count: changes.length, changes };
    }
    case "verify_url": {
      if (request) {
        const cap = rateLimit(`${VERIFY_CAP.bucket}:${clientIp(request)}`, VERIFY_CAP.limit, VERIFY_CAP.windowMs);
        if (!cap.ok) return { error: "Verify limit reached. Try again later." };
      }
      const url = asString(args.url);
      if (!url) return { error: "url is required" };
      return verifyUrl(url);
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}
