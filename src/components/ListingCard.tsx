import Link from "next/link";
import StampBadge from "./StampBadge";
import type { Listing } from "@/lib/types";

export default function ListingCard({ listing }: { listing: Listing }) {
  return (
    <article className="card">
      <div className="store-row">
        <div className="avatar" aria-hidden="true">
          {listing.home_store.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <div>{listing.home_store}</div>
          <StampBadge listing={listing} />
        </div>
      </div>
      <h3>
        <Link href={`/listing/${listing.id}`}>{listing.name}</Link>
      </h3>
      <p>{listing.tagline || listing.summary}</p>
      <div className="listing-meta">
        <span className="price">{listing.price_display || `${listing.currency} ${listing.price ?? "—"}`}</span>
        <Link href={`/listing/${listing.id}`}>View listing</Link>
      </div>
    </article>
  );
}
