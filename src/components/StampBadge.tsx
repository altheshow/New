import { freshnessLabel, listingStanding } from "@/lib/stamp";
import type { Listing } from "@/lib/types";

export default function StampBadge({ listing }: { listing: Listing }) {
  const standing = listingStanding(listing);
  return <span className={`badge ${standing}`}>{freshnessLabel(listing)}</span>;
}
