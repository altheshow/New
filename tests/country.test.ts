import { describe, expect, it } from "vitest";
import { countryShelf, statedCountry, worldwideFill } from "../src/lib/country";
import { getSeedCatalog } from "../src/lib/db";
import { listingStanding } from "../src/lib/stamp";
import type { Listing } from "../src/lib/types";

const catalog = getSeedCatalog();
const NOW = Date.parse("2027-01-01T00:00:00Z");

function listing(overrides: Partial<Listing> & { id: string }): Listing {
  const base = {
    name: overrides.id,
    price: 10,
    currency: "USD",
    home_store: "Store",
    home_url: "https://example.com/p",
    shelf: "electronics",
    watchman_stamp: {
      status: "verified" as const,
      verified_at: "2026-12-31T00:00:00Z",
      checked_against: "Store",
    },
  };
  return { ...base, ...overrides } as Listing;
}

describe("statedCountry — the house's country rule", () => {
  it("takes the record's own country when it carries one, before any inference", () => {
    // A Canadian store selling from a .com address, the case a domain-ending rule drops.
    const row = listing({ id: "a", country: "Canada", home_url: "https://rockymountainsoap.com/p" });
    expect(statedCountry(row).country).toBe("Canada");
    expect(statedCountry(row).signal).toBe("recorded");
  });

  it("reads the country ending of the store's own domain", () => {
    expect(statedCountry(listing({ id: "b", home_url: "https://hockeystickman.ca/p" })).country).toBe("Canada");
    expect(statedCountry(listing({ id: "c", home_url: "https://argos.co.uk/p" })).country).toBe("United Kingdom");
    expect(statedCountry(listing({ id: "d", home_url: "https://mediamarkt.de/p" })).country).toBe("Germany");
    expect(statedCountry(listing({ id: "e", home_url: "https://example.com.au/p" })).country).toBe("Australia");
  });

  it("reads a currency only one country uses", () => {
    const cad = listing({ id: "f", currency: "CAD", home_url: "https://example.com/p" });
    expect(statedCountry(cad).country).toBe("Canada");
    expect(statedCountry(cad).signal).toBe("currency");
    const gbp = listing({ id: "g", currency: "GBP", home_url: "https://example.com/p" });
    expect(statedCountry(gbp).country).toBe("United Kingdom");
  });

  it("refuses to read a currency many countries print", () => {
    expect(statedCountry(listing({ id: "h", currency: "EUR", home_url: "https://example.com/p" })).country).toBeNull();
    expect(statedCountry(listing({ id: "i", currency: "USD", home_url: "https://example.com/p" })).country).toBeNull();
  });

  it("stands a store on the sweep record's word where the sweep names its door", () => {
    const row = listing({ id: "j", home_store: "Lookfantastic", home_url: "https://lookfantastic.com/p" });
    expect(statedCountry(row).country).toBeNull();
    expect(statedCountry(row, { Lookfantastic: "United Kingdom" }).country).toBe("United Kingdom");
    expect(statedCountry(row, { Lookfantastic: "United Kingdom" }).signal).toBe("sweep");
  });

  it("states no country where the record states none — silence is not a claim", () => {
    const row = listing({ id: "k", currency: "USD", home_url: "https://example.com/p" });
    expect(statedCountry(row).country).toBeNull();
    expect(statedCountry(row).signal).toBe("none");
  });
});

describe("countryShelf", () => {
  it("gathers the local layer and counts it by standing", () => {
    const shelf = countryShelf(catalog, "Canada", NOW);
    expect(shelf.totals.listings).toBe(shelf.local.length);
    expect(shelf.totals.stores).toBe(shelf.storeNames.length);
    expect(shelf.totals.verified + shelf.totals.eye + shelf.totals.lapsed + shelf.totals.unverified).toBe(
      shelf.totals.listings,
    );
    expect(shelf.totals.listings).toBeGreaterThan(0);
  });

  it("leads with verified rows", () => {
    const shelf = countryShelf(catalog, "Canada", NOW);
    const standings = shelf.local.map((row) => listingStanding(row, NOW));
    const firstLapsed = standings.findIndex((standing) => standing !== "verified" && standing !== "eye");
    if (firstLapsed >= 0) {
      expect(standings.slice(firstLapsed).every((standing) => standing !== "verified")).toBe(true);
    }
  });

  it("counts the same country however the record states it", () => {
    // Two rows, same country, different signals: one by recorded country on a .com
    // address, one by .ca ending with no country field. Both belong to the local layer.
    const mixed = {
      ...catalog,
      listings: [
        listing({ id: "m1", country: "Canada", home_store: "Rocky Mountain Soap Company", home_url: "https://rockymountainsoap.com/p" }),
        listing({ id: "m2", home_store: "HockeyStickMan", home_url: "https://hockeystickman.ca/p" }),
        listing({ id: "m3", home_store: "Argos", home_url: "https://argos.co.uk/p" }),
      ],
    };
    const shelf = countryShelf(mixed, "Canada", NOW);
    expect(shelf.local.map((row) => row.id).sort()).toEqual(["m1", "m2"]);
    expect(shelf.totals.stores).toBe(2);
  });
});

describe("the two walls do not overlap", () => {
  it("puts every listing in exactly one layer: the country's own, or the worldwide fill", () => {
    for (const country of ["Canada", "United Kingdom", "Germany"]) {
      const local = new Set(countryShelf(catalog, country, NOW).local.map((row) => row.id));
      const fill = worldwideFill(catalog, country, NOW).map((row) => row.id);
      // No listing stands in both layers.
      expect(fill.some((id) => local.has(id))).toBe(false);
      // Every verified listing is accounted for in one of the two.
      const verified = catalog.listings
        .filter((row) => listingStanding(row, NOW) === "verified")
        .map((row) => row.id);
      const covered = new Set([...local, ...fill]);
      expect(verified.every((id) => covered.has(id))).toBe(true);
    }
  });

  it("keeps the worldwide fill verified only — nothing unstamped rides along", () => {
    const fill = worldwideFill(catalog, "Canada", NOW);
    expect(fill.every((row) => listingStanding(row, NOW) === "verified")).toBe(true);
  });
});
