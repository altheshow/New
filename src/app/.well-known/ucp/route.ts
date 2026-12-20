import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const endpoint = `${siteUrl()}/api/mcp`;
  return NextResponse.json({
    ucp: {
      version: "2026-08-25",
      services: {
        "dev.ucp.shopping": [
          {
            version: "2026-08-25",
            spec: "https://ucp.dev/2026-08-25/specification/overview",
            transport: "mcp",
            schema: "https://ucp.dev/2026-08-25/services/shopping/mcp.openrpc.json",
            endpoint,
          },
        ],
      },
      capabilities: {
        "dev.ucp.shopping.catalog.search": [
          {
            version: "2026-08-25",
            spec: "https://ucp.dev/2026-08-25/specification/shopping/catalog/search",
            schema: "https://ucp.dev/2026-08-25/schemas/shopping/catalog_search.json",
          },
        ],
        "dev.ucp.shopping.catalog.lookup": [
          {
            version: "2026-08-25",
            spec: "https://ucp.dev/2026-08-25/specification/shopping/catalog/lookup",
            schema: "https://ucp.dev/2026-08-25/schemas/shopping/catalog_lookup.json",
          },
        ],
      },
      payment_handlers: {},
    },
  });
}
