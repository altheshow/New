import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/db";
import { publicListing, shelfStats } from "@/lib/search";
import { listCategories } from "@/lib/stores";
import { HOUSE_NAME, KEEPER_LINE, PUBLIC_NOTE, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getCatalog();
  const base = siteUrl();
  return NextResponse.json({
    catalog: HOUSE_NAME,
    slogan: KEEPER_LINE,
    site: base,
    generated_at: new Date().toISOString(),
    note: PUBLIC_NOTE,
    listing_count: catalog.listings.length,
    trust: shelfStats(catalog),
    categories: listCategories(catalog),
    listings: catalog.listings.map((listing) => publicListing(listing, catalog)),
    corrections: catalog.corrections,
    agent_doors: {
      mcp_endpoint: `${base}/api/mcp`,
      feed: `${base}/feed.json`,
      llms_txt: `${base}/llms.txt`,
      ucp_profile: `${base}/.well-known/ucp`,
    },
  });
}
