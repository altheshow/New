import { notFound } from "next/navigation";
import ListingCard from "@/components/ListingCard";
import { getCatalog } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const category = catalog.categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const listings = catalog.listings.filter((listing) => listing.shelf === slug);

  return (
    <section style={{ padding: "36px 0" }}>
      <p className="kicker">Aisle</p>
      <h1>{category.name}</h1>
      <p className="lede">{category.lede}</p>
      <p className="muted">{listings.length} listings</p>
      <div className="grid">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>
    </section>
  );
}
