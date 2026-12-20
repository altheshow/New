# Hunters & Watchmen

Production Next.js App Router application for [Hunters & Watchmen](https://huntersandwatchmen.com) — The Honest Catalog — with a Streamable HTTP MCP door at `/api/mcp`.

This repository is ready to link to Vercel. It is not a Grok Build publish target.

## What lives here

- `/` catalog storefront with aisle browsing, search, currency/budget filters, and 7-day watchman freshness badges
- `/connect`, `/trust`, `/corrections`, `/measurements`
- `/api/mcp` read-only MCP tools
- `/feed.json`, `/llms.txt`, `/llms-full.txt`, `/.well-known/ucp`
- Public `.well-known` files preserved from the December 20, 2026 recovery
- Neon Postgres support via `DATABASE_URL`, with automatic fallback to `src/data/seed-catalog.json`

This repository is dedicated to huntersandwatchmen.com only. The recovered `.com` Vercel backup is in `backups/2026-12-20/huntersandwatchmen/`.

## Local setup

```bash
cp .env.example .env.local
npm install
npm test
npm run build
npm run dev
```

`DATABASE_URL` is optional. When it is unset, the app uses the seed catalog so builds and tests run without secrets.

To use Neon:

1. Create a Neon database.
2. Apply `db/schema.sql`.
3. Set `DATABASE_URL` in Vercel or `.env.local`.
4. Load listing rows into `listings` (and related tables). Empty tables fall back to the seed catalog.

Never commit `.env` files, tokens, or private keys.

## MCP

Endpoint: `/api/mcp` (Streamable HTTP JSON-RPC).

Tools: `search_catalog`, `get_listing`, `get_product`, `lookup_catalog`, `list_shelf`, `list_categories`, `list_stores`, `compare_listings`, `get_price_history`, `recent_changes`, `verify_url`.

## Vercel

Import this repository in Vercel after merge. Framework: Next.js. Root directory: repository root. Add `DATABASE_URL` only if you want Postgres; the seed fallback is enough for a first deploy.
