import { getCatalog } from "@/lib/db";
import { listingStanding } from "@/lib/stamp";
import { HOUSE_NAME, PUBLIC_NOTE, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getCatalog();
  const base = siteUrl();
  const lines = [
    `# ${HOUSE_NAME} — full shelf`,
    "",
    PUBLIC_NOTE,
    "",
    `Human catalog: ${base}/`,
    "",
  ];
  for (const listing of catalog.listings) {
    lines.push(`## ${listing.name} (${listing.id})`);
    lines.push(`${listing.price_display || `${listing.currency} ${listing.price ?? "—"}`} · ${listing.home_store}`);
    lines.push(`Standing: ${listingStanding(listing)} · verified at ${listing.watchman_stamp.verified_at || "unrecorded"}`);
    lines.push(`Home: ${listing.home_url}`);
    if (listing.summary) lines.push(listing.summary);
    lines.push("");
  }
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
