import { getCatalog } from "@/lib/db";
import { shelfStats } from "@/lib/search";
import { HOUSE_MOTTO, HOUSE_NAME, HOUSE_TAGLINE, KEEPER_LINE, PUBLIC_NOTE, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getCatalog();
  const stats = shelfStats(catalog);
  const base = siteUrl();
  const aisles = catalog.categories
    .map((category) => {
      const count = catalog.listings.filter((listing) => listing.shelf === category.slug).length;
      return `- ${category.name} (${category.slug}): ${count} listings`;
    })
    .join("\n");

  const body = `# ${HOUSE_NAME} — ${HOUSE_TAGLINE}

${HOUSE_MOTTO}

> ${KEEPER_LINE}

${PUBLIC_NOTE}

Shelf now: ${stats.total} listings · ${stats.verified} verified · ${stats.eye} verified by eye · ${stats.lapsed} lapsed · ${stats.unverified} unverified.

## Doors
- MCP: ${base}/api/mcp
- Feed: ${base}/feed.json
- Full text: ${base}/llms-full.txt
- UCP: ${base}/.well-known/ucp
- Connect: ${base}/connect
- Trust: ${base}/trust
- Corrections: ${base}/corrections
- Measurements: ${base}/measurements

## Aisles
${aisles}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
