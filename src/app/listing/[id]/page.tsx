import Link from "next/link";
import { notFound } from "next/navigation";
import StampBadge from "@/components/StampBadge";
import { getCatalog } from "@/lib/db";
import { getListingById } from "@/lib/search";

export const dynamic = "force-dynamic";

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await getCatalog();
  const listing = getListingById(catalog, id);
  if (!listing) notFound();

  return (
    <article className="prose" style={{ padding: "36px 0" }}>
      <p className="kicker">{listing.shelf}</p>
      <h1>{listing.name}</h1>
      <StampBadge listing={listing} />
      <p className="price">{listing.price_display || `${listing.currency} ${listing.price ?? "—"}`}</p>
      <p>{listing.description || listing.summary}</p>
      <p>
        Home store: <a href={listing.home_url}>{listing.home_store}</a>
      </p>
      <p className="muted">
        Last checked {listing.watchman_stamp.verified_at || "unrecorded"} against{" "}
        {listing.watchman_stamp.checked_against || listing.home_store}.
      </p>
      {listing.facts?.length ? (
        <ul>
          {listing.facts.map((fact) => (
            <li key={fact.label}><strong>{fact.label}:</strong> {fact.value}</li>
          ))}
        </ul>
      ) : null}
      <p><Link href="/">Back to the shelf</Link></p>
    </article>
  );
}
