import { getCatalog } from "@/lib/db";
import { shelfStats } from "@/lib/search";
import { CONTACT_EMAIL, HOUSE_FINGERPRINT, KEEPER_LINE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function TrustPage() {
  const catalog = await getCatalog();
  const stats = shelfStats(catalog);
  return (
    <article className="prose" style={{ padding: "36px 0" }}>
      <p className="kicker">The record</p>
      <h1>Trust — every question, answered</h1>
      <p className="lede">{KEEPER_LINE}</p>
      <section className="panel">
        <h2>The shelf right now</h2>
        <p>
          {stats.total} listings. {stats.verified} verified, {stats.eye} verified by eye, {stats.lapsed} lapsed,{" "}
          {stats.unverified} unverified.
        </p>
        <p className="muted">Freshest stamp: {stats.freshest_stamp_at || "none recorded"}.</p>
      </section>
      <section className="panel gold">
        <h2>The guarantee, exactly</h2>
        <p>
          Every listing was checked against its home store at the dated stamp printed beside it. The
          stamp is earned and re-earned. A stamp older than 168 hours presents as lapsed. No member or
          visitor data is sold.
        </p>
      </section>
      <section className="panel">
        <h2>How verification works</h2>
        <p>
          The home store’s own page is the source of truth. The watchman reads that page; name and
          price must match what the store prints. Transport failures do not count against a listing.
        </p>
      </section>
      <section className="panel">
        <h2>House signature</h2>
        <p>
          Public key fingerprint {HOUSE_FINGERPRINT}. The public key, signed manifest, and catalog DNA
          stand under <code>/.well-known/</code>.
        </p>
      </section>
      <p>Contact: {CONTACT_EMAIL}</p>
    </article>
  );
}
