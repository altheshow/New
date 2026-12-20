import Link from "next/link";
import ListingCard from "@/components/ListingCard";
import { getCatalog } from "@/lib/db";
import { getListingById, searchCatalog, shelfStats } from "@/lib/search";
import { HOUSE_MOTTO, KEEPER_LINE } from "@/lib/site";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const catalog = await getCatalog();
  const stats = shelfStats(catalog);
  const query = first(params.q);
  const shelf = first(params.shelf);
  const currency = first(params.currency) || "USD";
  const maxPrice = first(params.max_price);
  const minPrice = first(params.min_price);
  const offset = Number(first(params.offset) || 0);
  const result = searchCatalog(catalog, {
    query,
    shelf: shelf || undefined,
    currency,
    max_price: maxPrice ? Number(maxPrice) : undefined,
    min_price: minPrice ? Number(minPrice) : undefined,
    limit: 24,
    offset,
  });
  const listings = result.listings
    .map((summary) => getListingById(catalog, summary.id))
    .filter((listing): listing is NonNullable<typeof listing> => Boolean(listing));

  const nextOffset = result.offset + result.limit;
  const prevOffset = Math.max(0, result.offset - result.limit);
  const qs = (next: Record<string, string | number>) => {
    const merged = new URLSearchParams();
    if (query) merged.set("q", query);
    if (shelf) merged.set("shelf", shelf);
    if (currency) merged.set("currency", currency);
    if (maxPrice) merged.set("max_price", maxPrice);
    if (minPrice) merged.set("min_price", minPrice);
    for (const [key, value] of Object.entries(next)) merged.set(key, String(value));
    return `/?${merged.toString()}`;
  };

  return (
    <>
      <section className="hero">
        <div className="kicker">Discovery only · nothing sold here</div>
        <h1>The Honest Catalog</h1>
        <p className="lede">
          {HOUSE_MOTTO} {KEEPER_LINE} Every listing points home to the store that sells it, and every
          price carries a watchman stamp. A stamp stands fresh for 7 days (168 hours).
        </p>
      </section>

      <section className="stats">
        <div className="stat"><b>{stats.total}</b><span>listings on this shelf</span></div>
        <div className="stat"><b>{stats.verified}</b><span>verified within 7 days</span></div>
        <div className="stat"><b>{stats.lapsed}</b><span>lapsed stamps</span></div>
        <div className="stat"><b>{catalog.categories.length}</b><span>aisles</span></div>
      </section>

      <div className="aisles">
        <Link className={`aisle ${!shelf ? "active" : ""}`} href="/">All aisles</Link>
        {catalog.categories.map((category) => (
          <Link
            key={category.slug}
            className={`aisle ${shelf === category.slug ? "active" : ""}`}
            href={`/category/${category.slug}`}
          >
            {category.name}
          </Link>
        ))}
      </div>

      <section className="filters">
        <form className="filter-grid" method="get">
          <input name="q" aria-label="Search the shelf" placeholder="Search the shelf" defaultValue={query} />
          <select name="shelf" aria-label="Aisle" defaultValue={shelf}>
            <option value="">All aisles</option>
            {catalog.categories.map((category) => (
              <option key={category.slug} value={category.slug}>{category.name}</option>
            ))}
          </select>
          <select name="currency" aria-label="Budget currency" defaultValue={currency}>
            <option value="USD">USD</option>
            <option value="CAD">CAD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>
          <input name="min_price" aria-label="Minimum budget" type="number" step="0.01" placeholder="Min budget" defaultValue={minPrice} />
          <input name="max_price" aria-label="Maximum budget" type="number" step="0.01" placeholder="Max budget" defaultValue={maxPrice} />
          <button type="submit">Search</button>
        </form>
      </section>

      <p className="muted">
        {result.total} match{result.total === 1 ? "" : "es"}
        {query ? ` for “${query}”` : ""}. Showing {listings.length} starting at {result.offset + 1}.
      </p>

      <section className="grid">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </section>

      <div className="pager">
        {result.offset > 0 ? <Link className="button" href={qs({ offset: prevOffset })}>Previous</Link> : null}
        {result.hasMore ? <Link className="button" href={qs({ offset: nextOffset })}>Next</Link> : null}
      </div>
    </>
  );
}
