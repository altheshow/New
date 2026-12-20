export type CurrencyCode = "USD" | "CAD" | "EUR" | "GBP" | string;

export type StampStatus = "verified" | "eye" | "lapsed" | "unverified";

export type WatchmanStamp = {
  status: StampStatus;
  recorded_status?: StampStatus;
  verified_at: string | null;
  checked_against: string | null;
};

export type ListingFact = {
  label: string;
  value: string;
};

export type ListingAvailability = {
  status?: string;
  read_at?: string;
};

export type Listing = {
  id: string;
  name: string;
  tagline?: string;
  summary?: string;
  description?: string;
  price: number | null;
  price_display?: string;
  currency: CurrencyCode;
  home_store: string;
  home_url: string;
  image?: string;
  category?: string;
  shelf: string;
  country?: string | null;
  availability?: ListingAvailability;
  brand?: string | null;
  gtin?: string | null;
  facts?: ListingFact[];
  watchman_stamp: WatchmanStamp;
};

export type Category = {
  slug: string;
  name: string;
  title: string;
  lede: string;
};

export type PriceObservation = {
  listing_id: string;
  price: number | null;
  currency: string | null;
  stamp_status: string | null;
  checked_against: string | null;
  stamp_verified_at: string | null;
  round_result: string | null;
  observed_at: string;
};

export type CatalogChange = {
  at: string;
  type: string;
  listing_ids: string[];
  summary: string;
};

export type Correction = {
  date: string;
  kind: string;
  listing_ids: string[];
  what: string;
  why: string;
};

export type Catalog = {
  rates: Record<string, number> & { as_of: string };
  categories: Category[];
  listings: Listing[];
  price_history: PriceObservation[];
  corrections: Correction[];
  changes: CatalogChange[];
};

export type ListingSummary = {
  id: string;
  name: string;
  tagline?: string;
  price: number | null;
  price_display?: string;
  currency: string;
  home_store: string;
  home_url: string;
  shelf: string;
  category?: string;
  standing: StampStatus;
  verified_at: string | null;
  stamp_age_hours: number | null;
};
