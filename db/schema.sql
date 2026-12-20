-- Hunters & Watchmen catalog schema for Neon Postgres.
-- Apply with: psql "$DATABASE_URL" -f db/schema.sql
-- The app falls back to src/data/seed-catalog.json when DATABASE_URL is unset
-- or when these tables are empty.

CREATE TABLE IF NOT EXISTS categories (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  lede TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT,
  summary TEXT,
  description TEXT,
  price NUMERIC,
  price_display TEXT,
  currency TEXT NOT NULL,
  home_store TEXT NOT NULL,
  home_url TEXT NOT NULL,
  image TEXT,
  category TEXT,
  shelf TEXT NOT NULL REFERENCES categories (slug),
  country TEXT,
  availability JSONB,
  brand TEXT,
  gtin TEXT,
  facts JSONB NOT NULL DEFAULT '[]'::jsonb,
  watchman_stamp JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE listings ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS gtin TEXT;

CREATE INDEX IF NOT EXISTS listings_shelf_idx ON listings (shelf);
CREATE INDEX IF NOT EXISTS listings_store_idx ON listings (home_store);
CREATE INDEX IF NOT EXISTS listings_currency_idx ON listings (currency);

CREATE TABLE IF NOT EXISTS price_history (
  id BIGSERIAL PRIMARY KEY,
  listing_id TEXT NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
  price NUMERIC,
  currency TEXT,
  stamp_status TEXT,
  checked_against TEXT,
  stamp_verified_at TIMESTAMPTZ,
  round_result TEXT,
  observed_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS price_history_listing_idx
  ON price_history (listing_id, observed_at DESC);

CREATE TABLE IF NOT EXISTS catalog_changes (
  id BIGSERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL,
  type TEXT NOT NULL,
  listing_ids TEXT[] NOT NULL DEFAULT '{}',
  summary TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS corrections (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,
  kind TEXT NOT NULL,
  listing_ids TEXT[] NOT NULL DEFAULT '{}',
  what TEXT NOT NULL,
  why TEXT NOT NULL
);
