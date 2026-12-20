import { listingStanding } from "./stamp";
import type { Catalog, Listing } from "./types";

export type StoreRecord = {
  name: string;
  hosts: string[];
  country: string | null;
  listing_count: number;
  watchman_verified_count: number;
  verified_by_eye_count: number;
  lapsed_stamp_count: number;
  aisles: { slug: string; name: string; count: number }[];
  last_verified_at: string | null;
};

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function listStores(catalog: Catalog, now = Date.now()) {
  const categoryName = new Map(catalog.categories.map((category) => [category.slug, category.name]));
  const grouped = new Map<string, Listing[]>();
  for (const listing of catalog.listings) {
    const bucket = grouped.get(listing.home_store) || [];
    bucket.push(listing);
    grouped.set(listing.home_store, bucket);
  }

  const stores: StoreRecord[] = [...grouped.entries()].map(([name, listings]) => {
    const hosts = [...new Set(listings.map((listing) => hostOf(listing.home_url)).filter(Boolean))] as string[];
    const countries = [...new Set(listings.map((listing) => listing.country).filter(Boolean))] as string[];
    const aisleCounts = new Map<string, number>();
    let verified = 0;
    let eye = 0;
    let lapsed = 0;
    let last: string | null = null;
    for (const listing of listings) {
      aisleCounts.set(listing.shelf, (aisleCounts.get(listing.shelf) || 0) + 1);
      const standing = listingStanding(listing, now);
      if (standing === "verified") verified += 1;
      else if (standing === "eye") eye += 1;
      else if (standing === "lapsed") lapsed += 1;
      const at = listing.watchman_stamp?.verified_at;
      if (at && (!last || at > last)) last = at;
    }
    return {
      name,
      hosts,
      country: countries.length === 1 ? countries[0] : countries[0] || null,
      listing_count: listings.length,
      watchman_verified_count: verified,
      verified_by_eye_count: eye,
      lapsed_stamp_count: lapsed,
      aisles: [...aisleCounts.entries()]
        .map(([slug, count]) => ({ slug, name: categoryName.get(slug) || slug, count }))
        .sort((a, b) => b.count - a.count),
      last_verified_at: last,
    };
  });

  stores.sort((a, b) => b.listing_count - a.listing_count || a.name.localeCompare(b.name));

  const namedCountries = new Set(stores.map((store) => store.country).filter(Boolean));
  return {
    count: stores.length,
    totals: {
      stores: stores.length,
      listings: catalog.listings.length,
      countriesNamed: namedCountries.size,
      countriesListings: stores
        .filter((store) => store.country)
        .reduce((sum, store) => sum + store.listing_count, 0),
    },
    stores,
  };
}

export function listCategories(catalog: Catalog, now = Date.now()) {
  return catalog.categories.map((category) => {
    const listings = catalog.listings.filter((listing) => listing.shelf === category.slug);
    const verified = listings.filter((listing) => listingStanding(listing, now) === "verified").length;
    const lapsed = listings.filter((listing) => listingStanding(listing, now) === "lapsed").length;
    const eye = listings.filter((listing) => listingStanding(listing, now) === "eye").length;
    return {
      slug: category.slug,
      name: category.name,
      title: category.title,
      lede: category.lede,
      description: `${listings.length} listings on this aisle: ${verified} verified, ${eye} verified by eye, ${lapsed} lapsed.`,
      listing_count: listings.length,
      verified_count: verified,
      lapsed_count: lapsed,
      listing_ids: listings.map((listing) => listing.id),
    };
  });
}
