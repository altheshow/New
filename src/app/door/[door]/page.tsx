import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ListingCard from "@/components/ListingCard";
import TwoWallPanel from "@/components/TwoWallPanel";
import { getCatalog } from "@/lib/db";
import { countryShelf, worldwideFill } from "@/lib/country";
import { DOORS, DOOR_KEYS, type Door } from "@/lib/doors";
import { listingStanding } from "@/lib/stamp";
import { shelfStats } from "@/lib/search";
import type { Listing } from "@/lib/types";

export const dynamic = "force-dynamic";

const LAYER_LIMIT = 12;

const HREFLANG: Record<string, string> = {
  canada: "en-CA",
  "united-kingdom": "en-GB",
  germany: "de-DE",
  world: "en",
};

function alternatesFor(): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const key of DOOR_KEYS) {
    languages[HREFLANG[key] || key] = `https://${DOORS[key].host}/`;
  }
  languages["x-default"] = "https://huntersandwatchmen.com/";
  return languages;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ door: string }>;
}): Promise<Metadata> {
  const { door: key } = await params;
  const door = DOORS[key];
  if (!door) return {};
  return {
    title: door.country
      ? `${door.label} — The Honest Catalog, ${door.country} front door`
      : `${door.label} — The Honest Catalog, no national front`,
    description: door.lede,
    alternates: {
      canonical: `https://${door.host}/`,
      languages: alternatesFor(),
    },
  };
}

function localNote(door: Door): string {
  return `The local layer — stores the record itself names ${door.country}, priced in ${
    door.currency || "their own currency"
  } as printed. A store stands here only where the record states its country: in the country ending of its own domain, in a currency only one country uses, printed in the store's own prices, or on the sweep record's word. Nothing here is placed by guess.`;
}

function worldwideNote(door: Door): string {
  return `Global fill — verified listings from stores outside ${door.country}. The store and currency on each row are the product's own; prices stand exactly as the home store prints them, and nothing here pretends to be ${door.localNoun} that is not.`;
}

export default async function DoorPage({ params }: { params: Promise<{ door: string }> }) {
  const { door: key } = await params;
  const door = DOORS[key];
  if (!door) notFound();

  const catalog = await getCatalog();
  const now = Date.now();
  const stats = shelfStats(catalog, now);
  const shelf = door.country ? countryShelf(catalog, door.country, now) : null;
  const local: Listing[] = shelf ? shelf.local : [];
  const localVerified = local.filter((listing) => listingStanding(listing, now) === "verified").length;
  const worldwide: Listing[] = door.country
    ? worldwideFill(catalog, door.country, now)
    : catalog.listings.filter((listing) => listingStanding(listing, now) === "verified");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${door.label} — Hunters & Watchmen`,
    url: `https://${door.host}/`,
    isPartOf: { "@id": "https://huntersandwatchmen.com/#site" },
    description: door.lede,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: door.country ? local.length : worldwide.length,
      itemListElement: (door.country ? local : worldwide).slice(0, LAYER_LIMIT).map((listing, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: listing.name,
        url: `https://huntersandwatchmen.com/listing/${listing.id}`,
      })),
    },
  };

  const localSection = shelf ? (
    <section style={{ padding: "8px 0 24px" }}>
      <h2>From {door.localNoun} stores</h2>
      <p className="lede">{localNote(door)}</p>
      {local.length > 0 && localVerified === 0 ? (
        <p className="muted">
          <strong>No {door.localNoun} listing is verified right now.</strong> Every price below
          stands unverified until a watchman round passes again — the rows are kept so the record is
          visible, not to imply a stamp they do not carry.
        </p>
      ) : null}
      {local.length === 0 ? (
        <p className="muted">
          No {door.localNoun} store stands on this shelf yet. The country is on the road, not
          standing, and this page says so plainly rather than dressing the gap: the world shelf
          stands one tap away, and nothing here wears a stamp it has not earned.
        </p>
      ) : (
        <>
          <p className="muted">
            {local.length} listing{local.length === 1 ? "" : "s"} from {shelf.totals.stores} store
            {shelf.totals.stores === 1 ? "" : "s"} — {localVerified} verified now
            {localVerified < local.length
              ? `, ${local.length - localVerified} presenting as lapsed`
              : ""}
            .
          </p>
          <div className="grid">
            {local.slice(0, LAYER_LIMIT).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </>
      )}
    </section>
  ) : null;

  const worldwideSection = (
    <section style={{ padding: "8px 0 24px" }}>
      <h2>{door.country ? "From the global shelf" : "The world shelf"}</h2>
      <p className="lede">
        {door.country
          ? worldwideNote(door)
          : "Every verified listing on the shelf, whichever country sells it — no national front, and nothing borrowed from a country it is not."}
      </p>
      {worldwide.length === 0 ? (
        <p className="muted">
          No verified listing stands here right now. Each price returns as a watchman round passes.
        </p>
      ) : (
        <>
          <p className="muted">
            {worldwide.length} verified pick{worldwide.length === 1 ? "" : "s"}, newest stamps first.
          </p>
          <div className="grid">
            {worldwide.slice(0, LAYER_LIMIT).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </>
      )}
      <p className="muted">
        Every price here points home to the store that prints it. Discovery only — nothing is sold
        on this site. <Link href="/trust">How a price earns its stamp →</Link>
      </p>
    </section>
  );

  // The house rule for a cold local layer: lead with the world shelf, and never let a
  // wall of lapsed local rows read as though it were the local layer.
  const coldLocalLayer = Boolean(shelf) && local.length > 0 && localVerified === 0;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="hero">
        <div className="kicker">{door.label}</div>
        <h1>{door.label}</h1>
        <p className="lede">{door.lede}</p>
      </section>

      <TwoWallPanel
        door={door}
        localCount={local.length}
        worldwideCount={worldwide.length}
        shelfVerified={stats.verified}
        shelfLapsed={stats.lapsed + stats.unverified}
        shelfTotal={stats.total}
      />

      {coldLocalLayer ? (
        <>
          {worldwideSection}
          {localSection}
        </>
      ) : (
        <>
          {localSection}
          {worldwideSection}
        </>
      )}
    </>
  );
}
