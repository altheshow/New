import { listingStanding } from "./stamp";
import type { Catalog, Listing, StampStatus } from "./types";

/**
 * The house's stated-country rule, in one place.
 *
 * The country shelves state the rule in these words: "A store stands on this page
 * only where the record itself states its country — in the country ending of the
 * store's own domain, or in a currency only one country uses, printed in the
 * store's own prices — the same rule the Store Directory runs on. Where the house's
 * sweep record names a store's door under this country, the store stands on that
 * statement too. Nothing here is placed by guess."
 *
 * Four signals, checked in that order, first hit wins. Every signal is a statement
 * the record actually carries; none is a guess. A listing that carries no signal
 * states no country, and is therefore in no country's local layer — it stands in
 * the worldwide fill instead, where it is welcome and honest.
 */
export type CountrySignal = "recorded" | "domain" | "currency" | "sweep" | "none";

export type StatedCountry = {
  country: string | null;
  signal: CountrySignal;
  evidence: string | null;
};

/**
 * Country-code endings we are willing to read as a country statement.
 * `.co` and `.fm` are left out deliberately: they are widely used as generics,
 * so a `.co` domain states nothing about Colombia on its own.
 */
const MULTI_LABEL_TLDS: Record<string, string> = {
  "co.uk": "United Kingdom",
  "com.au": "Australia",
  "co.nz": "New Zealand",
  "co.za": "South Africa",
  "com.br": "Brazil",
  "co.in": "India",
  "com.mx": "Mexico",
  "co.jp": "Japan",
  "com.sg": "Singapore",
  "com.my": "Malaysia",
  "com.ar": "Argentina",
  "com.pe": "Peru",
  "com.ng": "Nigeria",
};

const CCTLD_COUNTRY: Record<string, string> = {
  ca: "Canada",
  uk: "United Kingdom",
  de: "Germany",
  ie: "Ireland",
  ru: "Russia",
  pe: "Peru",
  sg: "Singapore",
  kr: "South Korea",
  nl: "Netherlands",
  au: "Australia",
  in: "India",
  za: "South Africa",
  ng: "Nigeria",
  fi: "Finland",
  lt: "Lithuania",
  ar: "Argentina",
  us: "United States",
  nz: "New Zealand",
  jp: "Japan",
  fr: "France",
  it: "Italy",
  es: "Spain",
  se: "Sweden",
  no: "Norway",
  dk: "Denmark",
  pl: "Poland",
  br: "Brazil",
  mx: "Mexico",
  cn: "China",
  hk: "Hong Kong",
  tw: "Taiwan",
};

/**
 * Currencies only one country uses. EUR and USD are absent on purpose: both are
 * printed by stores in many countries, so neither states a country by itself.
 */
const SINGLE_COUNTRY_CURRENCIES: Record<string, string> = {
  CAD: "Canada",
  GBP: "United Kingdom",
};

/**
 * The house's sweep record: store name -> the country the sweep named for its door.
 * Filled from the sweep; empty here means no store leans on that signal yet.
 * A store listed here stands on the sweep's statement, and the page says so.
 */
export const SWEEP_COUNTRIES: Record<string, string> = {};

function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

function countryFromDomain(url: string | null | undefined): string | null {
  const host = hostOf(url);
  if (!host) return null;
  for (const [suffix, country] of Object.entries(MULTI_LABEL_TLDS)) {
    if (host === suffix || host.endsWith(`.${suffix}`)) return country;
  }
  const last = host.split(".").pop();
  if (!last) return null;
  return CCTLD_COUNTRY[last] || null;
}

export function statedCountry(
  listing: Pick<Listing, "country" | "currency" | "home_url" | "home_store">,
  sweep: Record<string, string> = SWEEP_COUNTRIES,
): StatedCountry {
  // 1. The record's own country field, where it carries one.
  const recorded = (listing.country || "").trim();
  if (recorded) return { country: recorded, signal: "recorded", evidence: "stated on the record" };

  // 2. The country ending of the store's own domain.
  const fromDomain = countryFromDomain(listing.home_url);
  if (fromDomain) {
    return { country: fromDomain, signal: "domain", evidence: hostOf(listing.home_url) };
  }

  // 3. A currency only one country uses.
  const currency = (listing.currency || "").toUpperCase();
  const fromCurrency = SINGLE_COUNTRY_CURRENCIES[currency];
  if (fromCurrency) return { country: fromCurrency, signal: "currency", evidence: currency };

  // 4. The sweep record, where it names this store's door under a country.
  const swept = sweep[listing.home_store];
  if (swept) return { country: swept, signal: "sweep", evidence: "named by the sweep record" };

  return { country: null, signal: "none", evidence: null };
}

export function countryOf(listing: Listing, sweep?: Record<string, string>): string | null {
  return statedCountry(listing, sweep).country;
}

export type CountryShelfTotals = {
  country: string;
  stores: number;
  listings: number;
  verified: number;
  eye: number;
  lapsed: number;
  unverified: number;
  freshest_stamp_at: string | null;
};

export type CountryShelf = {
  totals: CountryShelfTotals;
  local: Listing[];
  storeNames: string[];
};

/**
 * The country's local layer: every listing the record places in that country,
 * newest standing first so verified rows lead. Works off statedCountry, which is
 * the same rule the shelves run on — one implementation, so the two cannot disagree.
 */
export function countryShelf(catalog: Catalog, country: string, now = Date.now()): CountryShelf {
  const wanted = country.trim().toLowerCase();
  const local: Listing[] = [];
  const stores = new Set<string>();
  const totals: CountryShelfTotals = {
    country,
    stores: 0,
    listings: 0,
    verified: 0,
    eye: 0,
    lapsed: 0,
    unverified: 0,
    freshest_stamp_at: null,
  };

  for (const listing of catalog.listings) {
    const stated = statedCountry(listing);
    if (!stated.country || stated.country.trim().toLowerCase() !== wanted) continue;
    local.push(listing);
    stores.add(listing.home_store);
    totals.listings += 1;
    const standing = listingStanding(listing, now) as StampStatus;
    totals[standing] += 1;
    const at = listing.watchman_stamp?.verified_at;
    if (at && (!totals.freshest_stamp_at || at > totals.freshest_stamp_at)) {
      totals.freshest_stamp_at = at;
    }
  }

  totals.stores = stores.size;
  local.sort((a, b) => standingRank(a, now) - standingRank(b, now) || a.name.localeCompare(b.name));
  return { totals, local, storeNames: [...stores].sort() };
}

/**
 * The worldwide layer: verified listings from stores the record places anywhere
 * but this country. Every row carries its own store and currency; nothing here
 * pretends to be local.
 */
export function worldwideFill(catalog: Catalog, country: string, now = Date.now()): Listing[] {
  const wanted = country.trim().toLowerCase();
  return catalog.listings
    .filter((listing) => {
      const stated = statedCountry(listing);
      const elsewhere = !stated.country || stated.country.trim().toLowerCase() !== wanted;
      return elsewhere && listingStanding(listing, now) === "verified";
    })
    .sort((a, b) => {
      const at = (l: Listing) => l.watchman_stamp?.verified_at || "";
      return at(b).localeCompare(at(a)) || a.name.localeCompare(b.name);
    });
}

function standingRank(listing: Listing, now: number): number {
  const standing = listingStanding(listing, now);
  if (standing === "verified") return 0;
  if (standing === "eye") return 1;
  if (standing === "lapsed") return 2;
  return 3;
}
