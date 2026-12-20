import { describe, expect, it } from "vitest";
import { getSeedCatalog } from "../src/lib/db";
import { callTool } from "../src/lib/mcp-tools";
import { listingNotFound, searchCatalog } from "../src/lib/search";
import { listStores } from "../src/lib/stores";
import { extractProductFromHtml } from "../src/lib/verify-url";
import { readFileSync } from "node:fs";
import path from "node:path";

const catalog = getSeedCatalog();

describe("search_catalog", () => {
  it("ranks title matches above description-only matches", () => {
    const result = searchCatalog(catalog, { query: "coffee", limit: 20, offset: 0 });
    expect(result.total).toBeGreaterThan(1);
    const names = result.listings.map((listing) => listing.name.toLowerCase());
    const firstTitle = names.findIndex((name) => name.includes("coffee"));
    const firstDescOnly = result.listings.findIndex(
      (listing) => !listing.name.toLowerCase().includes("coffee"),
    );
    expect(firstTitle).toBeGreaterThanOrEqual(0);
    if (firstDescOnly >= 0) expect(firstTitle).toBeLessThan(firstDescOnly);
  });

  it("paginates with limit/offset and reports total plus hasMore", () => {
    const first = searchCatalog(catalog, { query: "", limit: 5, offset: 0 });
    const second = searchCatalog(catalog, { query: "", limit: 5, offset: 5 });
    expect(first.listings).toHaveLength(5);
    expect(first.total).toBe(catalog.listings.length);
    expect(first.hasMore).toBe(true);
    expect(second.offset).toBe(5);
    expect(second.listings[0]?.id).not.toBe(first.listings[0]?.id);
    const ids = new Set([...first.listings, ...second.listings].map((listing) => listing.id));
    expect(ids.size).toBe(10);
  });

  it("caps limit at 100 and defaults to 20", () => {
    const defaults = searchCatalog(catalog, { query: "" });
    const capped = searchCatalog(catalog, { query: "", limit: 500 });
    expect(defaults.limit).toBe(20);
    expect(defaults.listings.length).toBeLessThanOrEqual(20);
    expect(capped.limit).toBe(100);
  });
});

describe("get_listing unknown id", () => {
  it("returns a compact structured error under 500 bytes", async () => {
    const payload = listingNotFound("does-not-exist");
    const encoded = JSON.stringify(payload);
    expect(payload).toEqual({ error: "Listing not found", id: "does-not-exist" });
    expect(encoded.length).toBeLessThan(500);
    expect(encoded).not.toMatch(/hw-\d{4}/);

    const toolPayload = await callTool("get_listing", { id: "does-not-exist" });
    const toolEncoded = JSON.stringify(toolPayload);
    expect(toolPayload).toEqual({ error: "Listing not found", id: "does-not-exist" });
    expect(toolEncoded.length).toBeLessThan(500);
  });
});

describe("verify_url ProductGroup fixture", () => {
  it("extracts price and currency from JSON-LD ProductGroup hasVariant offers", () => {
    const html = readFileSync(path.join(__dirname, "fixtures/product-group.html"), "utf8");
    const result = extractProductFromHtml(html, "https://www.myprotein.com/p/impact-whey");
    expect(result.price).toBe(24.99);
    expect(result.currency).toBe("GBP");
    expect(result.availability).toBe("InStock");
    expect(result.title).toMatch(/Impact Whey Protein/);
  });
});

describe("list_stores", () => {
  it("counts distinct named countries, not total stores", () => {
    const directory = listStores(catalog);
    const distinct = new Set(directory.stores.map((store) => store.country).filter(Boolean));
    expect(directory.totals.stores).toBe(directory.stores.length);
    expect(directory.totals.stores).toBeGreaterThan(directory.totals.countriesNamed);
    expect(directory.totals.countriesNamed).toBe(distinct.size);
  });
});
